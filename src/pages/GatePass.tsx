import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Clock, User, MapPin, Check, X } from 'lucide-react';
import Sidebar from '@/components/layout/Sidebar';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { toast } from 'sonner';

interface GatePassProps {
  onLogout: () => void;
  user: {
    uid: string;
    full_name: string;
    email: string;
    role: string;
    branch: string;
  };
}

interface PassRequest {
  id: string;
  studentName: string;
  studentId: string;
  reason: string;
  destination: string;
  requestTime: any;
  status: 'pending' | 'approved' | 'rejected';
}

const GatePass = ({ onLogout, user }: GatePassProps) => {
  const [requests, setRequests] = useState<PassRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user?.branch) return;

    const q = query(
      collection(db, "gate_passes"),
      where("branch", "==", user.branch)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const passes = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PassRequest[];

      // Sort: pending first, then by time
      setRequests(passes.sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (a.status !== 'pending' && b.status === 'pending') return 1;
        return 0;
      }));
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user.branch]);

  const handleAction = async (id: string, action: 'approved' | 'rejected') => {
    try {
      const response = await fetch('http://172.20.10.2:8000/gate-pass/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pass_id: id,
          status: action
        })
      });

      if (response.ok) {
        toast.success(`Request ${action}`);
      } else {
        toast.error('Failed to update status');
      }
    } catch (err) {
      toast.error('Security hub unreachable');
    }
  };

  const pendingCount = requests.filter(r => r.status === 'pending').length;

  return (
    <div className="min-h-screen flex">
      <Sidebar onLogout={onLogout} />

      <main className="flex-1 ml-64 p-8 transition-all duration-300">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground mb-2">
              Gate Pass Approvals
            </h1>
            <p className="text-muted-foreground">
              Review and approve student gate pass requests
            </p>
          </div>
          <div className="glass-card px-4 py-2 flex items-center gap-2">
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="w-2 h-2 rounded-full bg-primary"
            />
            <span className="text-sm text-foreground">{pendingCount} Pending</span>
          </div>
        </motion.div>

        <div className="grid gap-4">
          <AnimatePresence mode="popLayout">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center p-20 glass-card">
                <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin mb-4" />
                <p className="text-muted-foreground uppercase tracking-widest text-xs font-bold">Scanning Secure Logs...</p>
              </div>
            ) : requests.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-20 glass-card text-center">
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 mb-6">
                  <Shield className="w-12 h-12 text-muted-foreground/30" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">All Clear</h3>
                <p className="text-sm text-muted-foreground max-w-xs mt-2">
                  No pending gate pass requests for the {user.branch} branch.
                </p>
              </div>
            ) : (
              requests.map((request, index) => (
                <motion.div
                  key={request.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.1 }}
                  layout
                  className={`glass-card p-6 border-l-4 ${request.status === 'approved'
                    ? 'border-l-success shadow-lg shadow-success/5'
                    : request.status === 'rejected'
                      ? 'border-l-critical shadow-lg shadow-critical/5'
                      : 'border-l-primary shadow-lg shadow-primary/5'
                    }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-xl bg-secondary/50 border border-border">
                        <User className="w-6 h-6 text-foreground" />
                      </div>
                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="text-lg font-semibold text-foreground">{request.studentName}</h3>
                          {request.status === 'pending' && (
                            <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse" />
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{request.studentId}</p>

                        <div className="mt-3 space-y-2">
                          <p className="text-sm text-foreground">
                            <span className="text-muted-foreground">Reason:</span> {request.reason}
                          </p>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <MapPin className="w-4 h-4" />
                            <span className="text-sm">{request.destination}</span>
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Clock className="w-4 h-4" />
                            <span className="text-sm">
                              {request.requestTime?.seconds
                                ? new Date(request.requestTime.seconds * 1000).toLocaleString()
                                : 'Just now'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {request.status === 'pending' ? (
                        <>
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleAction(request.id, 'approved')}
                            className="p-3 rounded-xl bg-success/10 border border-success/20 text-success hover:bg-success/20 transition-colors"
                            title="Approve Exit"
                          >
                            <Check className="w-5 h-5" />
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleAction(request.id, 'rejected')}
                            className="p-3 rounded-xl bg-critical/10 border border-critical/20 text-critical hover:bg-critical/20 transition-colors"
                            title="Reject Request"
                          >
                            <X className="w-5 h-5" />
                          </motion.button>
                        </>
                      ) : (
                        <div className="flex flex-col items-end gap-1">
                          <span className={`px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${request.status === 'approved'
                            ? 'bg-success/10 text-success'
                            : 'bg-critical/10 text-critical'
                            }`}>
                            {request.status}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};

export default GatePass;
