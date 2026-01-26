import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Upload, Calendar, Users, CheckCircle2, Clock, X, Plus } from 'lucide-react';
import Sidebar from '@/components/layout/Sidebar';
import { toast } from 'sonner';

interface AssignmentsProps {
  onLogout: () => void;
  user: {
    uid: string;
    full_name: string;
    email: string;
    role: string;
    branch: string;
  };
}

const Assignments = ({ onLogout, user }: AssignmentsProps) => {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newAssignment, setNewAssignment] = useState({
    title: '',
    description: '',
    deadline: ''
  });

  const fetchAssignments = async () => {
    try {
      const response = await fetch(`http://172.20.10.2:8000/assignments/list?teacher_id=${user.uid}`);
      if (response.ok) {
        const data = await response.json();
        setAssignments(data);
      }
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, [user.uid]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('http://172.20.10.2:8000/assignments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacher_id: user.uid,
          title: newAssignment.title,
          description: newAssignment.description,
          deadline: new Date(newAssignment.deadline).getTime()
        })
      });

      if (response.ok) {
        toast.success('Assignment Published');
        setShowModal(false);
        setNewAssignment({ title: '', description: '', deadline: '' });
        fetchAssignments();
      } else {
        toast.error('Failed to publish assignment');
      }
    } catch (err) {
      toast.error('Identity hub unreachable');
    }
  };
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
              Assignment Hub
            </h1>
            <p className="text-muted-foreground">
              Create, manage, and grade student assignments
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowModal(true)}
            className="neo-button flex items-center gap-2 text-foreground"
          >
            <Plus className="w-5 h-5 text-primary" />
            New Assignment
          </motion.button>
        </motion.div>

        <div className="grid gap-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-20 glass-card">
              <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin mb-4" />
              <p className="text-muted-foreground uppercase tracking-widest text-xs font-bold">Syncing hub data...</p>
            </div>
          ) : assignments.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-20 glass-card text-center">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 mb-6">
                <FileText className="w-12 h-12 text-muted-foreground/30" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">No Assignments Found</h3>
              <p className="text-sm text-muted-foreground max-w-xs mt-2">
                Your branch command center is currently clear. Scale your academic operations by creating a new task.
              </p>
            </div>
          ) : (
            assignments.map((assignment, index) => (
              <motion.div
                key={assignment.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-6 group hover:border-primary/30 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-xl border ${assignment.status === 'graded'
                      ? 'bg-success/10 border-success/20'
                      : 'bg-primary/10 border-primary/20'
                      }`}>
                      {assignment.status === 'graded'
                        ? <CheckCircle2 className="w-6 h-6 text-success" />
                        : <FileText className="w-6 h-6 text-primary" />
                      }
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">{assignment.title}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-1">{assignment.description || 'No description provided'}</p>

                      <div className="flex items-center gap-4 mt-3">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Calendar className="w-4 h-4" />
                          <span className="text-xs">
                            Due: {new Date(assignment.deadline).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Users className="w-4 h-4" />
                          <span className="text-xs">{assignment.submissions || 0} Submissions</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium uppercase tracking-wider ${assignment.status === 'graded'
                      ? 'bg-success/10 text-success'
                      : 'bg-primary/10 text-primary'
                      }`}>
                      {assignment.status}
                    </span>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-foreground text-sm font-medium hover:bg-white/10 transition-colors"
                    >
                      Management
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Modal */}
        <AnimatePresence>
          {showModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowModal(false)}
                className="absolute inset-0 bg-background/80 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative glass-card p-8 max-w-lg w-full shadow-2xl border-primary/20"
              >
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-primary/10 border border-primary/20">
                      <Plus className="w-5 h-5 text-primary" />
                    </div>
                    <h2 className="text-xl font-display font-bold text-foreground tracking-tight">Deploy Assignment</h2>
                  </div>
                  <button
                    onClick={() => setShowModal(false)}
                    className="p-2 rounded-lg hover:bg-white/5 text-muted-foreground transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleCreate} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Assignment Title</label>
                    <input
                      required
                      type="text"
                      value={newAssignment.title}
                      onChange={(e) => setNewAssignment({ ...newAssignment, title: e.target.value })}
                      placeholder="e.g. Advanced OS Scheduling"
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 focus:outline-none focus:ring-1 focus:ring-primary/50"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Security Instructions</label>
                    <textarea
                      required
                      rows={4}
                      value={newAssignment.description}
                      onChange={(e) => setNewAssignment({ ...newAssignment, description: e.target.value })}
                      placeholder="Enter detailed task parameters for the students..."
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 focus:outline-none focus:ring-1 focus:ring-primary/50 resize-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Submission Deadline</label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-3.5 w-5 h-5 text-muted-foreground" />
                      <input
                        required
                        type="datetime-local"
                        value={newAssignment.deadline}
                        onChange={(e) => setNewAssignment({ ...newAssignment, deadline: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-1 focus:ring-primary/50 text-foreground"
                        style={{ colorScheme: 'dark' }}
                      />
                    </div>
                  </div>

                  <div className="pt-4 flex gap-4">
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="flex-1 py-3 rounded-xl border border-white/10 text-foreground font-medium hover:bg-white/5 transition-colors"
                    >
                      Abort
                    </button>
                    <button
                      type="submit"
                      className="flex-2 py-3 px-8 rounded-xl bg-primary text-primary-foreground font-bold hover:shadow-lg hover:shadow-primary/20 transition-all flex items-center justify-center gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      Broadcast to Hub
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default Assignments;
