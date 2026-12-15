import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Megaphone, Plus, Trash2, Edit2, Save, X, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, limit, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import Sidebar from '@/components/layout/Sidebar';
import { COLLECTIONS } from '@/schema/constants';

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: 'Normal' | 'High' | 'Urgent';
  targetAudience: string; // e.g., "All Students", "Computer Science", etc.
  createdAt: any;
  authorName: string;
}

interface AnnouncementsProps {
  user: any;
  onLogout: () => void;
}

const Announcements = ({ user, onLogout }: AnnouncementsProps) => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    priority: 'Normal',
    targetAudience: 'students'
  });

  // 1. Fetch Announcements Real-time
  useEffect(() => {
    const q = query(collection(db, "announcements"), orderBy("createdAt", "desc"), limit(100));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched: Announcement[] = [];
      snapshot.forEach((doc) => {
        fetched.push({ id: doc.id, ...doc.data() } as Announcement);
      });
      setAnnouncements(fetched);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching announcements:", error);
      toast.error("Failed to load announcements");
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Handle Submit (Create or Update)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.content) {
      toast.error("Please fill in title and content");
      return;
    }

    try {
      if (editingId) {
        const docRef = doc(db, COLLECTIONS.ANNOUNCEMENTS, editingId);
        await updateDoc(docRef, {
          title: formData.title.trim(),
          content: formData.content.trim(),
          priority: formData.priority.toLowerCase(),
          targetAudience: formData.targetAudience,
          updatedAt: serverTimestamp(),
        });
        toast.success('Announcement updated');
      } else {
        await addDoc(collection(db, COLLECTIONS.ANNOUNCEMENTS), {
          title: formData.title.trim(),
          content: formData.content.trim(),
          priority: formData.priority.toLowerCase(),
          targetAudience: formData.targetAudience,
          authorUid: user?.uid || '',
          authorName: user?.full_name || 'Faculty',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        toast.success('Announcement posted');
      }
      resetForm();
    } catch (error) {
      console.error("Error saving announcement:", error);
      toast.error("Failed to save announcement");
    }
  };

  const handleEdit = (announcement: Announcement) => {
    setFormData({
      title: announcement.title,
      content: announcement.content,
      priority: announcement.priority as any,
      targetAudience: announcement.targetAudience
    });
    setEditingId(announcement.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this announcement?")) return;
    try {
      await deleteDoc(doc(db, "announcements", id));
      toast.success("Announcement deleted");
    } catch (error) {
      toast.error("Failed to delete");
    }
  };

  const resetForm = () => {
    setFormData({ title: '', content: '', priority: 'Normal', targetAudience: 'students' });
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <div className="flex h-screen bg-background relative overflow-hidden">
      <Sidebar user={user} onLogout={onLogout} />

      <main className="flex-1 overflow-y-auto p-6 space-y-6 lg:ml-64 w-full">
        {/* Header */}
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold font-display text-foreground">Announcements</h1>
            <p className="text-muted-foreground">Broadcast updates to students and faculty</p>
          </div>
          <button 
            onClick={() => { resetForm(); setShowForm(!showForm); }}
            className="neo-button px-4 py-2 flex items-center gap-2 bg-primary text-primary-foreground"
          >
            {showForm ? 'Cancel' : 'New Announcement'}
            {!showForm && <Plus className="w-4 h-4" />}
          </button>
        </div>

        {/* Announcement Form */}
        {showForm && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Title</label>
                  <input 
                    type="text" 
                    className="w-full bg-white/5 border border-white/10 rounded-lg p-2 focus:ring-2 focus:ring-primary/50 outline-none"
                    placeholder="e.g. Exam Schedule Released"
                    value={formData.title}
                    onChange={e => setFormData({...formData, title: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Target Audience</label>
                  <select 
                    className="w-full bg-white/5 border border-white/10 rounded-lg p-2 focus:ring-2 focus:ring-primary/50 outline-none"
                    value={formData.targetAudience}
                    onChange={e => setFormData({...formData, targetAudience: e.target.value})}
                  >
                    <option className="bg-slate-900" value="students">All Students</option>
                    <option className="bg-slate-900" value="CS">Computer Science</option>
                    <option className="bg-slate-900" value="ME">Mechanical Engineering</option>
                    <option className="bg-slate-900" value="faculty">Faculty Only</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Priority</label>
                <div className="flex gap-4">
                  {['Normal', 'High', 'Urgent'].map((p) => (
                    <label key={p} className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="radio" 
                        name="priority"
                        checked={formData.priority === p}
                        onChange={() => setFormData({...formData, priority: p as any})}
                        className="accent-primary"
                      />
                      <span className={`text-sm ${
                        p === 'Urgent' ? 'text-red-400' : p === 'High' ? 'text-yellow-400' : 'text-muted-foreground'
                      }`}>{p}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Content</label>
                <textarea 
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 h-32 focus:ring-2 focus:ring-primary/50 outline-none"
                  placeholder="Type your announcement details here..."
                  value={formData.content}
                  onChange={e => setFormData({...formData, content: e.target.value})}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 rounded-lg hover:bg-white/5 text-muted-foreground transition-colors"
                >
                  Cancel
                </button>
                <button type="submit" className="neo-button bg-primary text-primary-foreground px-6 py-2 flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  {editingId ? 'Update' : 'Post Now'}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* Announcements List */}
        <div className="space-y-4">
          {loading ? (
             <p className="text-muted-foreground text-center py-10">Loading feed...</p>
          ) : announcements.length === 0 ? (
             <div className="text-center py-16 text-muted-foreground bg-white/5 rounded-xl border border-white/5">
                <Megaphone className="w-12 h-12 mx-auto opacity-20 mb-4" />
                <p>No announcements yet.</p>
             </div>
          ) : (
            announcements.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`glass-card p-6 border-l-4 ${
                  item.priority === 'Urgent' ? 'border-l-red-500 bg-red-500/5' : 
                  item.priority === 'High' ? 'border-l-yellow-500' : 'border-l-primary'
                }`}
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                            item.priority === 'Urgent' ? 'bg-red-500/20 text-red-400' : 
                            item.priority === 'High' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-primary/20 text-primary'
                        }`}>
                            {item.priority}
                        </span>
                        <span className="text-xs text-muted-foreground border border-white/10 px-2 py-0.5 rounded-full">
                            {item.targetAudience}
                        </span>
                    </div>
                    <h3 className="text-xl font-bold text-foreground mt-1">{item.title}</h3>
                  </div>
                  
                  <div className="flex items-center gap-2">
                     <button onClick={() => handleEdit(item)} className="p-2 hover:bg-white/10 rounded-lg text-muted-foreground hover:text-primary transition-colors">
                        <Edit2 className="w-4 h-4" />
                     </button>
                     <button onClick={() => handleDelete(item.id)} className="p-2 hover:bg-red-500/10 rounded-lg text-muted-foreground hover:text-red-500 transition-colors">
                        <Trash2 className="w-4 h-4" />
                     </button>
                  </div>
                </div>

                <p className="text-muted-foreground text-sm whitespace-pre-wrap leading-relaxed mb-4">
                    {item.content}
                </p>

                <div className="flex items-center justify-between text-xs text-muted-foreground pt-4 border-t border-white/10">
                    <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center font-bold">
                            {item.authorName?.charAt(0)}
                        </div>
                        <span>Posted by {item.authorName}</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>
                            {item.createdAt?.toDate ? item.createdAt.toDate().toLocaleDateString() : 'Just now'}
                        </span>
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

export default Announcements;