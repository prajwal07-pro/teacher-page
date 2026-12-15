import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, Clock, CheckCircle, XCircle, User, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, limit, onSnapshot, doc, updateDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import Sidebar from '@/components/layout/Sidebar';
import { COLLECTIONS } from '@/schema/constants';
import { getDepartmentLabel, normalizeSemester, toSafeDate } from '@/schema/normalize';

// 1. Define Interface matching YOUR Firestore structure
interface GatePassRequest {
  id: string;
  userId: string;
  reason: string;
  status: string; // "PENDING", "APPROVED", "REJECTED"
  
  // Timestamps from Firestore
  outTime: string;        
  expectedReturn: string; 
  createdAt: any;

  // Joined Data (Fetched from 'users' collection)
  studentName: string;
  department: string;
  semester: string;
}

interface GatePassProps {
  user: any;
  onLogout: () => void;
}

const GatePass = ({ user, onLogout }: GatePassProps) => {
  const [requests, setRequests] = useState<GatePassRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'PENDING', 'APPROVED', 'REJECTED'

  const formatTime = (timestamp: any) => {
    const date = toSafeDate(timestamp);
    if (!date) return 'N/A';
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  useEffect(() => {
    const q = query(collection(db, COLLECTIONS.GATE_PASSES), orderBy('createdAt', 'desc'), limit(100));
    const unsubscribe = onSnapshot(
      q,
      async (querySnapshot) => {
        try {
          const fullDataPromises = querySnapshot.docs.map(async (passDoc) => {
            const passData = passDoc.data();
            const studentUid = passData.studentUid || passData.userId;

            let studentName = passData.studentName || 'Unknown Student';
            let department = passData.department ? getDepartmentLabel(passData.department) : 'N/A';
            let semester = passData.semester ? `Sem ${normalizeSemester(passData.semester)}` : 'N/A';

            if (studentUid && (!passData.studentName || !passData.department)) {
              try {
                const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, studentUid));
                if (userDoc.exists()) {
                  const u = userDoc.data();
                  studentName = u.name || u.full_name || studentName;
                  department = getDepartmentLabel(u.department || u.branch);
                  semester = `Sem ${normalizeSemester(u.semester)}`;
                }
              } catch (err) {
                console.error('Error fetching user details for pass:', passDoc.id, err);
              }
            }

            return {
              id: passDoc.id,
              userId: studentUid,
              reason: passData.reason,
              status: passData.status,
              outTime: formatTime(passData.outTime),
              expectedReturn: formatTime(passData.expectedReturn),
              createdAt: passData.createdAt,
              studentName,
              department,
              semester,
            } as GatePassRequest;
          });

          const resolvedData = await Promise.all(fullDataPromises);
          setRequests(resolvedData);
        } catch (error) {
          console.error('Error fetching gate passes:', error);
          toast.error('Failed to load gate pass requests');
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        console.error('Gate pass listener error:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleStatusUpdate = async (id: string, newStatus: 'APPROVED' | 'REJECTED') => {
    try {
      const passRef = doc(db, COLLECTIONS.GATE_PASSES, id);

      await updateDoc(passRef, {
        status: newStatus,
        approvedByUid: user?.uid || '',
        approvedByName: user?.full_name || 'Faculty',
        approvedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      toast.success(`Request marked as ${newStatus}`);
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update status');
    }
  };

  // Filter logic (Case insensitive check for safety)
  const filteredRequests = requests.filter(req => {
    if (filter === 'all') return true;
    return req.status?.toUpperCase() === filter;
  });

  return (
    <div className="flex h-screen bg-background relative overflow-hidden">
      <Sidebar user={user} onLogout={onLogout} />

      <main className="flex-1 overflow-y-auto p-6 space-y-6 lg:ml-64 w-full">
        {/* Header */}
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold font-display text-foreground">Digital Gate Pass</h1>
            <p className="text-muted-foreground">Approve or reject student exit requests</p>
          </div>

          <div className="flex gap-2 bg-white/5 p-1 rounded-lg border border-white/10">
            {['all', 'PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors capitalize ${
                  filter === f 
                    ? 'bg-primary text-primary-foreground shadow-sm' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                }`}
              >
                {f.toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Requests List */}
        <div className="glass-card overflow-hidden">
          {loading ? (
             <div className="p-12 text-center text-muted-foreground">Loading requests...</div>
          ) : requests.length === 0 ? (
             <div className="p-12 text-center text-muted-foreground">No gate pass requests found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5">
                    <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Student Details</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Reason & Duration</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredRequests.map((request) => (
                    <motion.tr 
                      key={request.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-white/5 transition-colors group"
                    >
                      {/* Student Details */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-300 font-bold">
                            {request.studentName.charAt(0)}
                          </div>
                          <div>
                            <div className="font-medium text-foreground">{request.studentName}</div>
                            <div className="text-xs text-muted-foreground">{request.department} • {request.semester}</div>
                          </div>
                        </div>
                      </td>

                      {/* Reason & Time */}
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <p className="text-sm text-foreground font-medium truncate max-w-[200px]" title={request.reason}>
                            {request.reason}
                          </p>
                          <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1 text-yellow-500/80">
                               <Clock className="w-3 h-3" /> Out: {request.outTime}
                            </span>
                            <span className="flex items-center gap-1 text-blue-500/80">
                               <CalendarDays className="w-3 h-3" /> In: {request.expectedReturn}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Status Badge */}
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          request.status === 'APPROVED' 
                            ? 'bg-green-500/10 text-green-500 border-green-500/20'
                            : request.status === 'REJECTED'
                            ? 'bg-red-500/10 text-red-500 border-red-500/20'
                            : 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                        }`}>
                          {request.status}
                        </span>
                      </td>

                      {/* Action Buttons */}
                      <td className="px-6 py-4 text-right">
                        {request.status === 'PENDING' ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleStatusUpdate(request.id, 'APPROVED')}
                              className="p-2 rounded-lg bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white transition-all border border-green-500/20"
                              title="Approve"
                            >
                              <CheckCircle className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => handleStatusUpdate(request.id, 'REJECTED')}
                              className="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all border border-red-500/20"
                              title="Reject"
                            >
                              <XCircle className="w-5 h-5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">
                            {request.status === 'APPROVED' ? 'Granted' : 'Denied'}
                          </span>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default GatePass;