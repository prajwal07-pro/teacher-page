import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, UserPlus, Mail, Lock, Building, ArrowLeft } from 'lucide-react';
import FaceScanner from '@/components/auth/FaceScanner';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { DEPARTMENTS } from '@/schema/constants';

const Register = () => {
  const { registerTeacher } = useAuth();
  const [isCapturingFace, setIsCapturingFace] = useState(false);
  const [faceConsent, setFaceConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    branch: DEPARTMENTS[0].code,
  });
  const navigate = useNavigate();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const startFaceCapture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.full_name || !formData.email || !formData.password || !formData.branch) {
      toast.error('Please fill in all details');
      return;
    }
    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setIsCapturingFace(true);
  };

  const completeRegistration = async (descriptor?: number[]) => {
    setSubmitting(true);
    const res = await registerTeacher({
      full_name: formData.full_name,
      email: formData.email,
      password: formData.password,
      branch: formData.branch,
      descriptor,
    });
    setSubmitting(false);

    if (res.success) {
      toast.success('Registration submitted! Your faculty account is pending admin approval.');
      navigate('/');
    } else {
      toast.error(res.error || 'Registration failed');
      setIsCapturingFace(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary/10 blur-3xl"
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.3 }}
          className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-success/10 blur-3xl"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative glass-card p-8 md:p-12 max-w-xl w-full"
      >
        <button
          onClick={() => navigate('/')}
          className="absolute top-8 left-8 p-2 rounded-lg hover:bg-white/5 transition-colors text-muted-foreground"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-center mb-8">
          <div className="inline-flex p-4 rounded-2xl bg-primary/10 border border-primary/20 mb-6">
            <UserPlus className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-3xl font-display font-bold text-foreground">Faculty Registration</h1>
          <p className="text-muted-foreground mt-2">
            {isCapturingFace ? 'Optional biometric enrollment' : 'Create your faculty account'}
          </p>
        </div>

        {!isCapturingFace ? (
          <form onSubmit={startFaceCapture} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Full Name</label>
              <div className="relative">
                <Shield className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                <input
                  type="text"
                  name="full_name"
                  required
                  value={formData.full_name}
                  onChange={handleInputChange}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-1 focus:ring-primary/40"
                  placeholder="e.g. Prof. Jane Doe"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Faculty Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-1 focus:ring-primary/40"
                  placeholder="name@college.edu"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Department</label>
              <div className="relative">
                <Building className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                <select
                  name="branch"
                  value={formData.branch}
                  onChange={handleInputChange}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-1 focus:ring-primary/40"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d.code} value={d.code} className="bg-slate-900">
                      {d.label} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                <input
                  type="password"
                  name="password"
                  required
                  minLength={6}
                  value={formData.password}
                  onChange={handleInputChange}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-1 focus:ring-primary/40"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors"
            >
              Continue
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <label className="flex items-start gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={faceConsent} onChange={event => setFaceConsent(event.target.checked)} />I consent to storing my face descriptor privately. This is optional client-side prototype verification after password authentication.</label>
            {faceConsent && <FaceScanner onScanComplete={(descriptor) => completeRegistration(descriptor)} />}
            <button
              type="button"
              disabled={submitting}
              onClick={() => completeRegistration(undefined)}
              className="w-full py-3 rounded-xl border border-white/10 text-sm text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
            >
              Skip Biometrics & Complete Registration
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default Register;
