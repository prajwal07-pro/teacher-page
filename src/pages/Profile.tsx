import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import FaceScanner from '@/components/auth/FaceScanner';
import { verifyOwnFace } from '@/lib/biometrics';
import { User, Mail, Shield, Building, Clock, Fingerprint, LogOut } from 'lucide-react';
import Sidebar from '@/components/layout/Sidebar';
import { getDepartmentLabel } from '@/schema/normalize';
import type { TeacherUser } from '@/contexts/AuthContext';

interface ProfileProps {
    onLogout: () => void;
    user: TeacherUser | null;
}

const Profile = ({ onLogout, user }: ProfileProps) => {
    const [showFaceCheck, setShowFaceCheck] = useState(false);
    const checkFace = async (descriptor: number[]) => {
        try { const matched = await verifyOwnFace(descriptor); if (matched) toast.success('Face verified'); else toast.error('Face did not match'); }
        catch (error) { toast.error(error instanceof Error ? error.message : 'Face check failed'); }
        setShowFaceCheck(false);
    };
    return (
        <div className="min-h-screen flex">
            <Sidebar onLogout={onLogout} user={user} />

            <main className="flex-1 lg:ml-64 p-8 transition-all duration-300">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-8"
                >
                    <h1 className="text-3xl font-display font-bold text-foreground mb-2">
                        Security Profile
                    </h1>
                    <p className="text-muted-foreground">
                        Your campus account information
                    </p>
                </motion.div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Profile Card */}
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="lg:col-span-1 space-y-6"
                    >
                        <div className="glass-card p-8 flex flex-col items-center text-center">
                            <div className="w-32 h-32 rounded-full bg-primary/10 border-2 border-primary/20 flex items-center justify-center mb-6 relative">
                                <User className="w-16 h-16 text-primary" />
                                <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-success flex items-center justify-center border-4 border-background">
                                    <Shield className="w-4 h-4 text-white" />
                                </div>
                            </div>
                            <h2 className="text-2xl font-bold text-foreground">{user?.full_name || 'Faculty'}</h2>
                            <p className="text-primary font-medium capitalize">{user?.role || 'teacher'}</p>

                            <div className="mt-8 w-full pt-8 border-t border-white/5 space-y-4">
                                <button
                                    onClick={onLogout}
                                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-critical/10 text-critical hover:bg-critical/20 transition-colors font-medium"
                                >
                                    <LogOut className="w-4 h-4" />
                                    Terminate Session
                                </button>
                            </div>
                        </div>

                        <div className="glass-card p-6">
                            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Biometric Status</h3>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <Fingerprint className="w-5 h-5 text-success" />
                                        <span className="text-sm">Face Descriptor</span>
                                    </div>
                                    <span className="text-xs bg-success/20 text-success px-2 py-1 rounded">{user?.hasBiometric ? 'Enrolled' : 'Not enrolled'}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <Shield className="w-5 h-5 text-success" />
                                        <span className="text-sm">Security Level</span>
                                    </div>
                                    <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded">Password sign-in</span>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    {/* Details Section */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="lg:col-span-2 space-y-6"
                    >
                        <div className="glass-card p-8">
                            <h3 className="text-xl font-bold mb-6">Credential Details</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Full Name</label>
                                    <div className="flex items-center gap-3 text-foreground font-medium">
                                        <span className="p-2 rounded-lg bg-white/5 border border-white/10"><User className="w-4 h-4" /></span>
                                        {user?.full_name || '---'}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Email Address</label>
                                    <div className="flex items-center gap-3 text-foreground font-medium">
                                        <span className="p-2 rounded-lg bg-white/5 border border-white/10"><Mail className="w-4 h-4" /></span>
                                        {user?.email || '---'}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Department / Branch</label>
                                    <div className="flex items-center gap-3 text-foreground font-medium">
                                        <span className="p-2 rounded-lg bg-white/5 border border-white/10"><Building className="w-4 h-4" /></span>
                                        {getDepartmentLabel(user?.branch || user?.department)}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Officer ID</label>
                                    <div className="flex items-center gap-3 text-foreground font-mono text-sm opacity-80">
                                        <span className="p-2 rounded-lg bg-white/5 border border-white/10"><Clock className="w-4 h-4" /></span>
                                        {user?.uid || '---'}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {user?.hasBiometric && <div className="glass-card p-6 space-y-3"><button className="text-primary hover:underline" onClick={() => setShowFaceCheck(!showFaceCheck)}>{showFaceCheck ? 'Close face check' : 'Verify enrolled face'}</button>{showFaceCheck && <FaceScanner onScanComplete={checkFace} />}</div>}
                        <div className="glass-card p-8 bg-gradient-to-br from-primary/5 to-transparent">
                            <div className="flex items-center gap-4 mb-4">
                                <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20">
                                    <Shield className="w-8 h-8 text-primary" />
                                </div>
                                <div>
                                    <h4 className="text-lg font-bold">Secure Environment</h4>
                                    <p className="text-sm text-muted-foreground">Password sign-in protects your account. Face verification is optional.</p>
                                </div>
                            </div>
                            <p className="text-sm text-muted-foreground/80 leading-relaxed">
                                This profile information is read from Firestore. The face check is a client-side prototype feature, not a standalone identity provider.
                            </p>
                        </div>
                    </motion.div>
                </div>
            </main>
        </div>
    );
};

export default Profile;
