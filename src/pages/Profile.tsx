import { motion } from 'framer-motion';
import { User, Mail, Shield, Building, Clock, Fingerprint, LogOut } from 'lucide-react';
import Sidebar from '@/components/layout/Sidebar';

interface ProfileProps {
    onLogout: () => void;
    user: {
        uid: string;
        full_name: string;
        email: string;
        role: string;
        branch: string;
    };
}

const Profile = ({ onLogout, user }: ProfileProps) => {
    return (
        <div className="min-h-screen flex">
            <Sidebar onLogout={onLogout} />

            <main className="flex-1 ml-64 p-8 transition-all duration-300">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-8"
                >
                    <h1 className="text-3xl font-display font-bold text-foreground mb-2">
                        Security Profile
                    </h1>
                    <p className="text-muted-foreground">
                        Your verified biometric and campus credentials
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
                            <h2 className="text-2xl font-bold text-foreground">{user.full_name}</h2>
                            <p className="text-primary font-medium">{user.role}</p>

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
                                    <span className="text-xs bg-success/20 text-success px-2 py-1 rounded">Stored</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <Shield className="w-5 h-5 text-success" />
                                        <span className="text-sm">Security Level</span>
                                    </div>
                                    <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded">High Presence</span>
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
                                        {user.full_name}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Email Address</label>
                                    <div className="flex items-center gap-3 text-foreground font-medium">
                                        <span className="p-2 rounded-lg bg-white/5 border border-white/10"><Mail className="w-4 h-4" /></span>
                                        {user.email}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Department / Branch</label>
                                    <div className="flex items-center gap-3 text-foreground font-medium">
                                        <span className="p-2 rounded-lg bg-white/5 border border-white/10"><Building className="w-4 h-4" /></span>
                                        {user.branch}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Officer ID</label>
                                    <div className="flex items-center gap-3 text-foreground font-mono text-sm opacity-80">
                                        <span className="p-2 rounded-lg bg-white/5 border border-white/10"><Clock className="w-4 h-4" /></span>
                                        {user.uid}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="glass-card p-8 bg-gradient-to-br from-primary/5 to-transparent">
                            <div className="flex items-center gap-4 mb-4">
                                <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20">
                                    <Shield className="w-8 h-8 text-primary" />
                                </div>
                                <div>
                                    <h4 className="text-lg font-bold">Secure Environment</h4>
                                    <p className="text-sm text-muted-foreground">Your profile is locked behind biometric MFA</p>
                                </div>
                            </div>
                            <p className="text-sm text-muted-foreground/80 leading-relaxed">
                                This profile information is retrieved directly from the secure Firestore vault. Changes to your department or name require approval from the campus administrator.
                            </p>
                        </div>
                    </motion.div>
                </div>
            </main>
        </div>
    );
};

export default Profile;
