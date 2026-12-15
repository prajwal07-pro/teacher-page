import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { getAuthError } from '@/lib/authErrors';
import { COLLECTIONS, type UserProfile } from '@/schema/index';
import { normalizeDepartment } from '@/schema/normalize';

export interface TeacherUser extends UserProfile {
  full_name: string;
  branch: string;
}

interface AuthResult {
  success: boolean;
  error?: string;
}

interface AuthContextType {
  currentUser: FirebaseUser | null;
  user: TeacherUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  authError: string | null;
  login: (email: string, password: string) => Promise<AuthResult>;
  registerTeacher: (params: {
    full_name: string;
    email: string;
    password: string;
    branch: string;
    descriptor?: number[];
  }) => Promise<AuthResult>;
  resetPassword: (email: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

function mapTeacherDoc(uid: string, raw: Record<string, any>): TeacherUser {
  const dept = normalizeDepartment(raw.department || raw.branch);
  const name = raw.name || raw.full_name || 'Faculty';
  return {
    uid,
    name,
    full_name: name,
    email: raw.email || '',
    role: raw.role || '',
    employeeId: raw.employeeId || '',
    department: dept,
    branch: dept,
    profilePhoto: raw.profilePhoto,
    hasBiometric: Boolean(raw.hasBiometric),
    accountStatus: raw.accountStatus || '',
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<TeacherUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadProfile = useCallback(async (fbUser: FirebaseUser) => {
    const snap = await getDoc(doc(db, COLLECTIONS.USERS, fbUser.uid));
    if (!snap.exists()) {
      setUser(null);
      return;
    }
    const mapped = mapTeacherDoc(snap.id, snap.data());
    if (mapped.role !== 'teacher') {
      await firebaseSignOut(auth);
      setUser(null);
      setCurrentUser(null);
      setAuthError(`Access denied: Teacher Command Center requires role "teacher" (found "${mapped.role}").`);
      return;
    }
    if (mapped.accountStatus !== 'active') {
      await firebaseSignOut(auth);
      setUser(null);
      setCurrentUser(null);
      setAuthError('Your faculty account is pending approval by an administrator.');
      return;
    }
    setAuthError(null);
    setUser(mapped);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setCurrentUser(fbUser);
      if (fbUser) {
        try {
          await loadProfile(fbUser);
        } catch (err) {
          console.error('Failed to load teacher profile:', err);
          setUser(null);
          setAuthError('Could not load your faculty profile. Check your connection and retry.');
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return unsub;
  }, [loadProfile]);

  const login = async (email: string, password: string): Promise<AuthResult> => {
    try {
      setAuthError(null);
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const snap = await getDoc(doc(db, COLLECTIONS.USERS, cred.user.uid));
      if (!snap.exists()) {
        return { success: false, error: 'Teacher profile not found. Complete registration with this email to request approval.' };
      }
      const mapped = mapTeacherDoc(snap.id, snap.data());
      if (mapped.role !== 'teacher') {
        await firebaseSignOut(auth);
        return { success: false, error: `Access denied for role "${mapped.role}".` };
      }
      if (mapped.accountStatus !== 'active') {
        await firebaseSignOut(auth);
        return { success: false, error: 'Your faculty account is pending approval.' };
      }
      setUser(mapped);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: getAuthError(err) };
    }
  };

  const registerTeacher = async ({
    full_name,
    email,
    password,
    branch,
    descriptor,
  }: {
    full_name: string;
    email: string;
    password: string;
    branch: string;
    descriptor?: number[];
  }): Promise<AuthResult> => {
    try {
      const signedIn = auth.currentUser;
      const recovering = signedIn && signedIn.email?.toLowerCase() === email.trim().toLowerCase();
      const cred = recovering ? { user: signedIn } : await createUserWithEmailAndPassword(auth, email.trim(), password);
      const existing = await getDoc(doc(db, COLLECTIONS.USERS, cred.user.uid));
      if (existing.exists()) throw new Error('A profile already exists for this account.');
      const dept = normalizeDepartment(branch);
      const hasBio = Array.isArray(descriptor) && descriptor.length === 128;

      const batch = writeBatch(db);
      batch.set(doc(db, COLLECTIONS.USERS, cred.user.uid), {
        uid: cred.user.uid,
        name: full_name.trim(),
        email: cred.user.email || email.trim(),
        role: 'teacher',
        department: dept,
        hasBiometric: hasBio,
        accountStatus: 'pending_approval',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (hasBio && descriptor) {
        batch.set(doc(db, COLLECTIONS.BIOMETRICS, cred.user.uid), {
          uid: cred.user.uid,
          faceDescriptor: descriptor,
          modelVersion: 'face-api-ssd-mobilenetv1-128',
          consentGiven: true,
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      // Sign out until an administrator approves the pending_approval account
      await firebaseSignOut(auth);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: getAuthError(err) };
    }
  };

  const resetPassword = async (email: string): Promise<AuthResult> => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { success: true };
    } catch (err: any) {
      return { success: false, error: getAuthError(err) };
    }
  };

  const logout = async () => {
    await firebaseSignOut(auth);
    setUser(null);
    setCurrentUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        user,
        loading,
        isAuthenticated: !!currentUser && !!user,
        authError,
        login,
        registerTeacher,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
