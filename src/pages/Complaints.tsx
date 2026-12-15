import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, User, EyeOff, CheckCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, limit, doc, updateDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import Sidebar from '@/components/layout/Sidebar';
import { COLLECTIONS } from '@/schema/constants';

interface Complaint {
  id: string;
  isAnonymous?: boolean;
  type?: 'anonymous' | 'student';
  title?: string;
  description: string;
  category: string;
  status: 'submitted' | 'in-review' | 'pending' | 'resolved';
  createdAt: any;
  studentName?: string;
  department?: string;
  semester?: string;
}

interface ComplaintsProps {
  user: any;
  onLogout: () => void;
}

const Complaints = ({ user, onLogout }: ComplaintsProps) => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'anonymous', 'student'

  // 1. Fetch Complaints
  useEffect(() => {
    const q = query(collection(db, "complaints"), orderBy("createdAt", "desc"), limit(100));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched: Complaint[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        const isAnon = Boolean(data.isAnonymous) || data.type === 'anonymous';
        fetched.push({
          id: d.id,
          ...data,
          isAnonymous: isAnon,
          type: isAnon ? 'anonymous' : 'student',
          studentName: isAnon ? undefined : data.studentName,
        } as Complaint);
      });
      setComplaints(fetched);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching complaints:", error);
      toast.error("Failed to load complaints");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleResolve = async (id: string) => {
    try {
      const docRef = doc(db, COLLECTIONS.COMPLAINTS, id);
      await updateDoc(docRef, {
        status: 'resolved',
        resolvedByUid: user?.uid || '',
        resolvedByName: user?.full_name || 'Faculty',
        updatedAt: serverTimestamp(),
      });
      toast.success('Complaint marked as resolved');
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  // Filter Logic
  const filteredComplaints = complaints.filter(c => {
    if (filter === 'all') return true;
    return c.type === filter;
  });

  return (
    <div className="flex h-screen bg-background relative overflow-hidden">
      <Sidebar user={user} onLogout={onLogout} />

      <main className="flex-1 overflow-y-auto p-6 space-y-6 lg:ml-64 w-full">
        {/* Header */}
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold font-display text-foreground">Student Complaints</h1>
            <p className="text-muted-foreground">Manage and resolve student issues</p>
          </div>

          <div className="flex gap-2 bg-white/5 p-1 rounded-lg border border-white/10">
            {['all', 'anonymous', 'student'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors capitalize ${
                  filter === f 
                    ? 'bg-primary text-primary-foreground shadow-sm' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Complaints Grid */}
        <div className="grid grid-cols-1 gap-4">
          {loading ? (
             <p className="text-muted-foreground text-center py-10">Loading complaints...</p>
          ) : filteredComplaints.length === 0 ? (
             <div className="text-center py-16 text-muted-foreground bg-white/5 rounded-xl border border-white/5">
                <AlertTriangle className="w-12 h-12 mx-auto opacity-20 mb-4" />
                <p>No complaints found.</p>
             </div>
          ) : (
            filteredComplaints.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`glass-card p-6 border-l-4 ${
                  item.status === 'resolved' ? 'border-l-green-500 opacity-70' : 
                  item.type === 'anonymous' ? 'border-l-orange-500' : 'border-l-blue-500'
                }`}
              >
                <div className="flex flex-col md:flex-row gap-6">
                  {/* Left: Icon & Type */}
                  <div className="flex flex-col items-center gap-2 min-w-[80px]">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      item.type === 'anonymous' ? 'bg-orange-500/10 text-orange-500' : 'bg-blue-500/10 text-blue-500'
                    }`}>
                      {item.type === 'anonymous' ? <EyeOff className="w-6 h-6" /> : <User className="w-6 h-6" />}
                    </div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                      {item.type}
                    </span>
                  </div>

                  {/* Middle: Content */}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-start justify-between">
                      <h3 className="text-lg font-bold text-foreground">{item.title}</h3>
                      <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                        item.status === 'resolved' 
                          ? 'bg-green-500/10 text-green-500' 
                          : 'bg-yellow-500/10 text-yellow-500'
                      }`}>
                        {item.status}
                      </span>
                    </div>
                    
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {item.description}
                    </p>

                    {/* Footer Info */}
                    <div className="flex flex-wrap items-center gap-4 pt-4 mt-2 border-t border-white/10 text-xs text-muted-foreground">
                      <span className="bg-white/5 px-2 py-1 rounded border border-white/5">
                        Category: {item.category || 'General'}
                      </span>
                      
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{item.createdAt?.toDate ? item.createdAt.toDate().toLocaleDateString() : 'Unknown Date'}</span>
                      </div>

                      {item.type === 'student' && (
                        <span className="text-primary">
                           Submitted by: <strong>{item.studentName}</strong> ({item.department} • {item.semester})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex flex-col justify-center border-l border-white/10 pl-6 gap-2">
                    {item.status === 'pending' && (
                      <button 
                        onClick={() => handleResolve(item.id)}
                        className="p-2 rounded-lg bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white transition-all flex flex-col items-center gap-1 min-w-[80px]"
                      >
                        <CheckCircle className="w-5 h-5" />
                        <span className="text-[10px] font-bold">Resolve</span>
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </main>
    </div>
  );
};

export default Complaints;