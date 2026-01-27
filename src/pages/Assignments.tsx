import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, getDocs, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import Sidebar from '@/components/layout/Sidebar';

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

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    subject: '',
    department: 'Computer Science',
    semester: 'Sem 6',
    description: '',
    dueDate: '',
  });

  // 2. Fetch Assignments from Firestore
  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      const q = query(collection(db, "assignments"), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      
      const fetchedAssignments: Assignment[] = [];
      querySnapshot.forEach((doc) => {
        fetchedAssignments.push({ id: doc.id, ...doc.data() } as Assignment);
      });
      
      setAssignments(fetchedAssignments);
    } catch (error) {
      console.error("Error fetching assignments:", error);
      toast.error("Could not load assignments");
    } finally {
      setLoading(false);
    }
  };

  // 3. Store Assignment in Firestore
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.subject || !formData.dueDate) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      await addDoc(collection(db, "assignments"), {
        title: formData.title,
        subject: formData.subject,
        department: formData.department,
        semester: formData.semester,
        description: formData.description,
        dueDate: formData.dueDate,
        teacherName: user?.full_name || "Unknown Teacher",
        createdAt: serverTimestamp()
      });

      toast.success("Assignment created successfully");
      setShowForm(false);
      setFormData({
        title: '',
        subject: '',
        department: 'Computer Science',
        semester: 'Sem 6',
        description: '',
        dueDate: ''
      });
      fetchAssignments(); 
    } catch (error) {
      console.error("Error adding assignment:", error);
      toast.error("Failed to create assignment");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this assignment?")) return;
    try {
      await deleteDoc(doc(db, "assignments", id));
      toast.success("Assignment deleted");
      fetchAssignments();
    } catch (error) {
      toast.error("Failed to delete assignment");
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
            onClick={() => setShowForm(!showForm)}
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
                  <option className="bg-slate-900" value="Computer Science">Computer Science</option>
                  <option className="bg-slate-900" value="Mechanical Engineering">Mechanical Engineering</option>
                  <option className="bg-slate-900" value="Electrical Engineering">Electrical Engineering</option>
                  <option className="bg-slate-900" value="Information Technology">Information Technology</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Semester</label>
                <select 
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  value={formData.semester}
                  onChange={e => setFormData({...formData, semester: e.target.value})}
                >
                   {[1, 2, 3, 4, 5, 6, 7, 8].map(sem => (
                     <option key={sem} className="bg-slate-900" value={`Sem ${sem}`}>Sem {sem}</option>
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
                  Publish Assignment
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
                  
                  <p className="text-muted-foreground text-sm line-clamp-2">
                    {assignment.description}
                  </p>

                  <div className="flex items-center gap-6 text-sm text-muted-foreground pt-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>Due: {new Date(assignment.dueDate).toLocaleDateString()}</span>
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