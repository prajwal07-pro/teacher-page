import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Fingerprint } from 'lucide-react';
import FaceScanner from '@/components/auth/FaceScanner';
import { toast } from 'sonner';
import { Link, useNavigate } from 'react-router-dom';

interface LoginProps {
  onLoginSuccess: (userData: any) => void;
}

const Login = ({ onLoginSuccess }: LoginProps) => {
  const [isVerifying, setIsVerifying] = useState(false);

  const handleFaceScan = async (descriptor: number[]) => {
    setIsVerifying(true);
    try {
      const response = await fetch('http://172.20.10.2:8000/auth/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ descriptor }),
      });

      if (response.ok) {
        const data = await response.json();
        toast.success('Access Granted');
        onLoginSuccess(data);
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Authentication failed');
      }
    } catch (err) {
      console.error('Login error:', err);
      toast.error('Could not connect to security server');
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
            {isVerifying ? 'Authenticating with security protocol...' : 'Biometric authentication required'}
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
