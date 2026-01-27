import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, UserPlus, Mail, Lock, Building, ArrowLeft } from 'lucide-react';
import FaceScanner from '@/components/auth/FaceScanner';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '@/lib/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

const Register = () => {
    const [isCapturingFace, setIsCapturingFace] = useState(false);
    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        password: '',
        branch: '',
        role: 'teacher'
    });
    const navigate = useNavigate();

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const startFaceCapture = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.full_name || !formData.email || !formData.password || !formData.branch) {
            toast.error('Please fill in all security details');
            return;
        }
        setIsCapturingFace(true);
    };

    const handleRegister = async (descriptor: number[]) => {
        try {
            // 1. Create User in Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(
                auth, 
                formData.email, 
                formData.password
            );
            const user = userCredential.user;

            // 2. Save User Details & Face Descriptor to Firestore
            await setDoc(doc(db, "users", user.uid), {
                uid: user.uid,
                full_name: formData.full_name,
                email: formData.email,
                branch: formData.branch,
                role: formData.role,
                descriptor: descriptor, // Storing the face descriptor array
                createdAt: new Date().toISOString()
            });

            toast.success('Registration Security Verified');
            navigate('/');

        } catch (err: any) {
            console.error('Registration error:', err);
            let errorMessage = 'Registration failed';
            
            if (err.code === 'auth/email-already-in-use') {
                errorMessage = 'Email already registered';
            } else if (err.code === 'auth/weak-password') {
                errorMessage = 'Password should be at least 6 characters';
            }
            
            toast.error(errorMessage);
            setIsCapturingFace(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
            {/* Background Effects */}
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
                    <h1 className="text-3xl font-display font-bold text-foreground">Biometric Enrollment</h1>
                    <p className="text-muted-foreground mt-2">Initialize your security descriptor</p>
                </div>

                {!isCapturingFace ? (
                    <form onSubmit={startFaceCapture} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-muted-foreground">Officer Full Name</label>
                            <div className="relative">
                                <Shield className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                                <input
                                    type="text"
                                    name="full_name"
                                    required
                                    value={formData.full_name}
                                    onChange={handleInputChange}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 focus:primary ring-1 ring-primary/20 focus:outline-none"
                                    placeholder="e.g. Professor John Doe"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-muted-foreground">Officer Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                                <input
                                    type="email"
                                    name="email"
                                    required
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 focus:primary ring-1 ring-primary/20 focus:outline-none"
                                    placeholder="name@campus.edu"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-muted-foreground">Security Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                                <input
                                    type="password"
                                    name="password"
                                    required
                                    value={formData.password}
                                    onChange={handleInputChange}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 focus:primary ring-1 ring-primary/20 focus:outline-none"
                                    placeholder="••••••••"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-muted-foreground">Campus Branch</label>
                            <div className="relative">
                                <Building className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                                <select
                                    name="branch"
                                    required
                                    value={formData.branch}
                                    onChange={handleInputChange}
                                    className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-12 pr-4 focus:primary ring-1 ring-primary/20 focus:outline-none appearance-none"
                                >
                                    <option value="">Select Branch</option>
                                    <option value="Computer Science">Computer Science</option>
                                    <option value="Mechanical Engineering">Mechanical Engineering</option>
                                    <option value="Electrical Engineering">Electrical Engineering</option>
                                    <option value="Information Technology">Information Technology</option>
                                </select>
                            </div>
                        </div>

                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            type="submit"
                            className="w-full neo-button flex items-center justify-center gap-3 text-foreground mt-8 py-4"
                        >
                            <Shield className="w-5 h-5 text-primary" />
                            <span>Proceed to Biometric Scan</span>
                        </motion.button>
                    </form>
                ) : (
                    <div className="flex flex-col items-center">
                        <FaceScanner onScanComplete={handleRegister} />
                        <button
                            onClick={() => setIsCapturingFace(false)}
                            className="mt-6 text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
                        >
                            Back to Security Details
                        </button>
                    </div>
                )}
            </motion.div>
        </div>
    );
};

export default Register;