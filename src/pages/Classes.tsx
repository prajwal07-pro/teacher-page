import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Clock, MapPin, Power, Calendar, BookOpen, User, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, getDoc } from 'firebase/firestore';
import Sidebar from '@/components/layout/Sidebar';

interface ClassesProps {
  user: any;
  onLogout: () => void;
}

// Extended Interface to include location info needed for updates
interface TeacherClass {
  docId: string;       // The Firestore Document ID (e.g. "Computer Science_Sem 6_Monday")
  slotIndex: number;   // The index in the 'slots' array
  department: string;
  semester: string;
  subject: string;
  time: string;
  isActive: boolean;   // Status of the class
}

const Classes = ({ user, onLogout }: ClassesProps) => {
  const [todaysClasses, setTodaysClasses] = useState<TeacherClass[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Get current day name (e.g., "Monday")
  const currentDay = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  useEffect(() => {
    if (!user?.full_name) return;

    // Query ALL timetables for the CURRENT DAY
    const q = query(collection(db, "timetables"), where("day", "==", currentDay));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const foundClasses: TeacherClass[] = [];

      snapshot.forEach((doc) => {
        const data = doc.data();
        const slots = data.slots || [];

        // Search inside the 'slots' array for this teacher
        slots.forEach((slot: any, index: number) => {
            // Check if teacher name matches (Case insensitive safely)
            const teacherName = slot.teacherName || "";
            if (teacherName.toLowerCase() === user.full_name.toLowerCase()) {
                foundClasses.push({
                    docId: doc.id,
                    slotIndex: index,
                    department: data.department,
                    semester: data.semester,
                    subject: slot.subject,
                    time: slot.time,
                    // Default to true if field doesn't exist yet
                    isActive: slot.isActive !== undefined ? slot.isActive : true 
                });
            }
        });
      });

      // Sort by time (simple string sort for "09:00", "10:00")
      foundClasses.sort((a, b) => a.time.localeCompare(b.time));
      
      setTodaysClasses(foundClasses);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching classes:", error);
      toast.error("Failed to load your schedule");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, currentDay]);

  const toggleClassStatus = async (cls: TeacherClass) => {
    try {
      const docRef = doc(db, "timetables", cls.docId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        const updatedSlots = [...data.slots];
        
        // Toggle the specific slot's status
        updatedSlots[cls.slotIndex] = {
            ...updatedSlots[cls.slotIndex],
            isActive: !cls.isActive
        };

        await updateDoc(docRef, { slots: updatedSlots });
        
        const statusMsg = !cls.isActive ? "Active" : "Cancelled";
        toast.success(`Class marked as ${statusMsg}`);
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update class status");
    }
  };

  return (
    <div className="flex h-screen bg-background relative overflow-hidden">
      <Sidebar user={user} onLogout={onLogout} />

      <main className="flex-1 overflow-y-auto p-6 space-y-6 lg:ml-64 w-full">
        {/* Header */}
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold font-display text-foreground">My Classes</h1>
            <p className="text-muted-foreground">Manage your assigned sessions for today</p>
          </div>
          
          <div className="glass-panel px-4 py-2 flex items-center gap-2 text-primary border border-primary/20">
            <Calendar className="w-4 h-4" />
            <span className="font-bold">{currentDay}</span>
          </div>
        </div>

        {/* Classes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {loading ? (
             <p className="text-muted-foreground col-span-full text-center py-12">Checking schedule...</p>
          ) : todaysClasses.length === 0 ? (
             <div className="col-span-full flex flex-col items-center justify-center py-16 text-muted-foreground space-y-4">
                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center">
                    <Calendar className="w-8 h-8 opacity-50" />
                </div>
                <div className="text-center">
                    <p className="text-lg font-medium text-foreground">No Classes Today</p>
                    <p className="text-sm">Enjoy your free time!</p>
                </div>
             </div>
          ) : (
            todaysClasses.map((cls) => (
              <motion.div
                key={`${cls.docId}-${cls.slotIndex}`}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`glass-card p-6 relative border-l-4 transition-colors ${
                    cls.isActive ? 'border-l-primary' : 'border-l-red-500/50 bg-red-500/5'
                }`}
              >
                {/* Header Info */}
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/10 text-muted-foreground uppercase tracking-wider">
                            {cls.department}
                        </span>
                    </div>
                    <h3 className="text-xl font-bold text-foreground">{cls.subject}</h3>
                    <p className="text-sm text-primary font-medium mt-1">{cls.semester}</p>
                  </div>
                  
                  {/* Status Badge */}
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${
                      cls.isActive 
                        ? 'bg-green-500/10 text-green-500 border border-green-500/20' 
                        : 'bg-red-500/10 text-red-500 border border-red-500/20'
                  }`}>
                    {cls.isActive ? 'Scheduled' : 'Cancelled'}
                  </span>
                </div>

                {/* Time & Location */}
                <div className="space-y-3 mb-6">
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4 text-primary" />
                    <span className="text-foreground font-medium">{cls.time}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <User className="w-4 h-4 text-primary" />
                    <span>{user.full_name} (You)</span>
                  </div>
                </div>

                {/* Action Button */}
                <div className="pt-4 border-t border-white/10">
                    <button
                        onClick={() => toggleClassStatus(cls)}
                        className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                            cls.isActive
                                ? 'bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white border border-red-500/20'
                                : 'bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white border border-green-500/20'
                        }`}
                    >
                        <Power className="w-4 h-4" />
                        {cls.isActive ? 'Cancel Class' : 'Re-Activate Class'}
                    </button>
                    {!cls.isActive && (
                        <p className="text-[10px] text-center text-muted-foreground mt-2 flex items-center justify-center gap-1">
                            <AlertCircle className="w-3 h-3" /> Students have been notified
                        </p>
                    )}
                </div>

              </motion.div>
            ))
          )}
        </div>
      </main>
    </div>
  );
};

export default Classes;