import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Plus, Trash2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, where, limit, getDocs, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, Timestamp } from 'firebase/firestore';
import Sidebar from '@/components/layout/Sidebar';
import { COLLECTIONS, DEPARTMENTS, SEMESTERS } from '@/schema/constants';
import { normalizeDepartment, normalizeSemester, toSafeDate } from '@/schema/normalize';

// 1. Define the Interface (The format stored in Firestore)
interface Assignment {
  id: string;
  title: string;
  subject: string;
  department: string;
  semester: string;
  description: string;
  dueDate: string;
  teacherName?: string;
}

interface AssignmentsProps {
  user: any;
  onLogout: () => void;
}

const Assignments = ({ user, onLogout }: AssignmentsProps) => {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    subject: '',
    department: normalizeDepartment(user?.department || DEPARTMENTS[0].code),
    semester: '6',
    description: '',
    dueDate: '',
  });
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [reviewSubmissions, setReviewSubmissions] = useState<Array<{ id: string; studentName: string; status: string; submittedAt?: unknown }>>([]);
  const [reviewLoading, setReviewLoading] = useState(false);

  useEffect(() => {
    const q = query(collection(db, COLLECTIONS.ASSIGNMENTS), where('teacherUid', '==', user.uid), orderBy('createdAt', 'desc'), limit(100));
    const unsubAssign = onSnapshot(
      q,
      (querySnapshot) => {
        const fetched = querySnapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Assignment));
        setAssignments(fetched);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching assignments:', error);
        toast.error('Could not load assignments');
        setLoading(false);
      }
    );

    return () => {
      unsubAssign();
    };
  }, [user.uid]);

  const review = async (assignmentId: string) => {
    if (reviewId === assignmentId) { setReviewId(null); return; }
    setReviewId(assignmentId);
    setReviewLoading(true);
    try {
      const snap = await getDocs(query(collection(db, COLLECTIONS.SUBMISSIONS), where('assignmentId', '==', assignmentId)));
      setReviewSubmissions(snap.docs.map(d => ({ id: d.id, studentName: d.data().studentName || 'Student', status: d.data().status || 'submitted', submittedAt: d.data().submittedAt })));
    } catch { toast.error('Could not load submissions'); setReviewSubmissions([]); }
    finally { setReviewLoading(false); }
  };

  const editAssignment = (assignment: Assignment) => {
    setEditingId(assignment.id);
    setFormData({ title: assignment.title, subject: assignment.subject, department: normalizeDepartment(assignment.department), semester: normalizeSemester(assignment.semester), description: assignment.description, dueDate: toSafeDate(assignment.dueDate)?.toISOString().slice(0, 10) || '' });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.subject || !formData.dueDate) {
      toast.error('Please fill in all required fields');
      return;
    }

    const parsedDue = new Date(formData.dueDate);
    if (Number.isNaN(parsedDue.getTime())) {
      toast.error('Please enter a valid due date');
      return;
    }

    try {
      const payload = {
        title: formData.title.trim(),
        subject: formData.subject.trim(),
        department: normalizeDepartment(formData.department),
        semester: normalizeSemester(formData.semester),
        description: formData.description.trim(),
        dueDate: Timestamp.fromDate(parsedDue),
        updatedAt: serverTimestamp(),
      };
      if (editingId) await updateDoc(doc(db, COLLECTIONS.ASSIGNMENTS, editingId), payload);
      else await addDoc(collection(db, COLLECTIONS.ASSIGNMENTS), {
        ...payload,
        teacherUid: user?.uid || '',
        teacherName: user?.full_name || 'Faculty',
        status: 'active',
        createdAt: serverTimestamp(),
      });

      toast.success(editingId ? 'Assignment updated' : 'Assignment created');
      setEditingId(null);
      setShowForm(false);
      setFormData({
        title: '',
        subject: '',
        department: normalizeDepartment(user?.department || DEPARTMENTS[0].code),
        semester: '6',
        description: '',
        dueDate: '',
      });
    } catch (error) {
      console.error('Error adding assignment:', error);
      toast.error('Failed to create assignment');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this assignment?')) return;
    try {
      await deleteDoc(doc(db, COLLECTIONS.ASSIGNMENTS, id));
      toast.success('Assignment deleted');
    } catch (error) {
      toast.error('Failed to delete assignment');
    }
  };

  return (
    <div className="flex min-h-screen bg-background relative">
      {/* Sidebar - Fixed Position */}
      <Sidebar user={user} onLogout={onLogout} />

      {/* Main Content - Added lg:ml-64 to prevent overlap */}
      <main className="flex-1 overflow-y-auto p-6 space-y-6 lg:ml-64 w-full">
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold font-display text-foreground">Assignments</h1>
            <p className="text-muted-foreground">Create and manage class assignments</p>
          </div>
          <button 
            onClick={() => { setShowForm(!showForm); setEditingId(null); }}
            className="neo-button px-4 py-2 flex items-center gap-2 bg-primary text-primary-foreground"
          >
            {showForm ? 'Cancel' : 'Create Assignment'}
            {!showForm && <Plus className="w-4 h-4" />}
          </button>
        </div>

        {/* Create Assignment Form */}
        {showForm && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6"
          >
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Assignment Title</label>
                <input 
                  type="text" 
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="e.g. Neural Networks Project"
                  value={formData.title}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Subject / Course</label>
                <input 
                  type="text" 
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="e.g. AI & ML"
                  value={formData.subject}
                  onChange={e => setFormData({...formData, subject: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Department</label>
                <select 
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  value={formData.department}
                  onChange={e => setFormData({...formData, department: e.target.value})}
                >
                  {DEPARTMENTS.map(dept => (
                    <option key={dept.code} className="bg-slate-900" value={dept.code}>{dept.label} ({dept.code})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Semester</label>
                <select 
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  value={formData.semester}
                  onChange={e => setFormData({...formData, semester: e.target.value})}
                >
                   {SEMESTERS.map(sem => (
                     <option key={sem} className="bg-slate-900" value={sem}>Sem {sem}</option>
                   ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Due Date</label>
                <input 
                  type="date" 
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  value={formData.dueDate}
                  onChange={e => setFormData({...formData, dueDate: e.target.value})}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">Description</label>
                <textarea 
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 h-24 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="Enter assignment details..."
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                />
              </div>

              <div className="md:col-span-2 flex justify-end">
                <button type="submit" className="neo-button bg-primary text-primary-foreground px-6 py-2">
                  {editingId ? 'Save Assignment' : 'Publish Assignment'}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* 4. Display Assignments List */}
        <div className="grid grid-cols-1 gap-4">
          {loading ? (
            <p className="text-muted-foreground text-center">Loading assignments...</p>
          ) : assignments.length === 0 ? (
            <p className="text-muted-foreground text-center">No assignments found.</p>
          ) : (
            assignments.map((assignment, index) => (
              <motion.div
                key={assignment.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-6 flex flex-col md:flex-row gap-6 hover:bg-white/5 transition-colors group"
              >
                <div className="flex-1 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20">
                          {assignment.subject}
                        </span>
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/5 text-muted-foreground border border-white/10">
                          {assignment.department} • {assignment.semester}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-foreground">{assignment.title}</h3>
                    </div>
                  </div>
                  
                  <button type="button" onClick={() => review(assignment.id)} className="text-primary text-sm hover:underline">{reviewId === assignment.id ? 'Hide submissions' : 'Review completions'}</button>
                  {reviewId === assignment.id && (
                    <div className="rounded-lg border border-border p-3 text-sm space-y-1">
                      {reviewLoading ? 'Loading...' : reviewSubmissions.length ? reviewSubmissions.map(sub => <p key={sub.id}>{sub.studentName} • {sub.status} • {toSafeDate(sub.submittedAt)?.toLocaleString() || 'Date unavailable'}</p>) : 'No submissions yet.'}
                    </div>
                  )}
                  <p className="text-muted-foreground text-sm line-clamp-2">
                    {assignment.description}
                  </p>

                  <div className="flex items-center gap-6 text-sm text-muted-foreground pt-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>Due: {toSafeDate(assignment.dueDate)?.toLocaleDateString() || 'Date unavailable'}</span>
                    </div>
                    {assignment.teacherName && (
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-purple-500/20 flex items-center justify-center text-[10px] text-purple-300">
                          {assignment.teacherName.charAt(0)}
                        </div>
                        <span>{assignment.teacherName}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex md:flex-col items-center justify-center gap-2 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-6">
                  <button onClick={() => editAssignment(assignment)} className="p-2 hover:bg-primary/10 hover:text-primary rounded-lg transition-colors" title="Edit Assignment"><Pencil className="w-5 h-5" /></button>
                  <button 
                     onClick={() => handleDelete(assignment.id)}
                     className="p-2 hover:bg-red-500/10 hover:text-red-500 rounded-lg transition-colors"
                     title="Delete Assignment"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </main>
    </div>
  );
};

export default Assignments;