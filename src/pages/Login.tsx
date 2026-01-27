import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Fingerprint } from 'lucide-react';
import FaceScanner from '@/components/auth/FaceScanner';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { db } from '@/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';

interface LoginProps {
  onLoginSuccess: (userData: any) => void;
}

const Login = ({ onLoginSuccess }: LoginProps) => {
  const [isVerifying, setIsVerifying] = useState(false);

  // Helper function: Calculate Euclidean Distance
  const getEuclideanDistance = (descriptor1: number[], descriptor2: number[]) => {
    if (descriptor1.length !== descriptor2.length) return 1.0;
    return Math.sqrt(
      descriptor1
        .map((val, i) => val - descriptor2[i])
        .reduce((sum, diff) => sum + diff * diff, 0)
    );
  };

  const handleFaceScan = async (descriptor: number[]) => {
    setIsVerifying(true);
    try {
      // 1. Fetch all users from Firestore
      const querySnapshot = await getDocs(collection(db, "users"));
      let bestMatch = null;
      let minDistance = 1.0;
      const THRESHOLD = 0.5; // Adjust this sensitivity as needed (0.4 - 0.6 is typical)

      // 2. Client-side matching logic
      querySnapshot.forEach((doc) => {
        const userData = doc.data();
        if (userData.descriptor && Array.isArray(userData.descriptor)) {
            const distance = getEuclideanDistance(userData.descriptor, descriptor);
            if (distance < minDistance) {
                minDistance = distance;
                bestMatch = userData;
            }
        }
      });

      // 3. Verify match
      if (bestMatch && minDistance < THRESHOLD) {
        toast.success(`Welcome back, ${bestMatch.full_name}`);
        onLoginSuccess(bestMatch);
      } else {
        toast.error('Face not recognized. Access Denied.');
      }
    } catch (err) {
      console.error('Login error:', err);
      toast.error('Could not connect to database');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          transition={{ duration: 2 }}
          className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary/10 blur-3xl"
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.3 }}
          transition={{ duration: 2, delay: 0.5 }}
          className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-success/10 blur-3xl"
        />
      </div>

      {/* Login Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative glass-card p-8 md:p-12 max-w-lg w-full"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            className="inline-flex p-4 rounded-2xl bg-primary/10 border border-primary/20 mb-6"
          >
            <Shield className="w-10 h-10 text-primary" />
          </motion.div>

          <h1 className="text-3xl font-display font-bold text-foreground mb-2">
            Teacher Command Center
          </h1>
          <p className="text-muted-foreground">
            {isVerifying ? 'Verifying biometric signature...' : 'Biometric authentication required'}
          </p>
        </div>

        {/* Face Scanner */}
        {!isVerifying && <FaceScanner onScanComplete={handleFaceScan} />}

        {isVerifying && (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="relative w-24 h-24">
              <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
              <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          </div>
        )}

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-8 pt-6 border-t border-border/50 text-center space-y-4"
        >
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Fingerprint className="w-4 h-4" />
            <span>Secured by SmartCampus Biometrics</span>
          </div>

          <p className="text-sm text-muted-foreground">
            New personnel? <Link to="/register" className="text-primary hover:underline font-medium">Enroll Biometrics</Link>
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Login;