import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Clock, FileCheck, TrendingUp, ShieldCheck, Calendar, Briefcase, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import StatusToggle from '@/components/dashboard/StatusToggle';
import MetricCard from '@/components/dashboard/MetricCard';
import NextClassCard from '@/components/dashboard/NextClassCard';
import BusMap from '@/components/logistics/BusMap';
import AttendanceRing from '@/components/dashboard/AttendanceRing';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

interface DashboardProps {
  onLogout: () => void;
  user: {
    uid: string;
    full_name: string;
    email: string;
    role: string;
    branch: string;
  };
}

const Dashboard = ({ onLogout, user }: DashboardProps) => {
  const [pendingPasses, setPendingPasses] = useState(0);
  const [activeClasses, setActiveClasses] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user.branch) return;

    // Listen for pending gate passes in branch
    const qPasses = query(
      collection(db, "gate_passes"),
      where("branch", "==", user.branch),
      where("status", "==", "pending")
    );
    const unsubPasses = onSnapshot(qPasses, (snap) => setPendingPasses(snap.size));

    // Listen for active classes in branch
    const qClasses = query(
      collection(db, "classes"),
      where("isOn", "==", true)
    );
    const unsubClasses = onSnapshot(qClasses, (snap) => setActiveClasses(snap.size));

    return () => {
      unsubPasses();
      unsubClasses();
    };
  }, [user.branch]);

  return (
    <div className="min-h-screen flex">
      <Sidebar onLogout={onLogout} />

      <main className="flex-1 ml-64 p-8 transition-all duration-300">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-display font-bold text-foreground mb-2">
                Welcome back, <span className="gradient-text">{user.full_name || 'Professor'}</span>
              </h1>
              <p className="text-muted-foreground">
                Overseeing <span className="text-primary font-medium">{user.branch}</span> Campus
              </p>
            </div>
            <div className="text-right hidden md:block">
              <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Secure ID</p>
              <p className="text-sm font-mono text-primary/80">{user.uid.substring(0, 12)}...</p>
            </div>
          </div>
        </motion.div>

        {/* Advanced Modules Quick Access */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <motion.div
            whileHover={{ y: -5 }}
            onClick={() => navigate('/attendance')}
            className="glass-card p-6 cursor-pointer border-success/20 hover:border-success/50 transition-all bg-success/5"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 rounded-xl bg-success/10 text-success">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-foreground">Live Attendance</h3>
            </div>
            <p className="text-sm text-muted-foreground">Digital roll call and presence tracking for active divisions.</p>
          </motion.div>

          <motion.div
            whileHover={{ y: -5 }}
            onClick={() => navigate('/timetable')}
            className="glass-card p-6 cursor-pointer border-primary/20 hover:border-primary/50 transition-all bg-primary/5"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 rounded-xl bg-primary/10 text-primary">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-foreground">Timetable Manager</h3>
            </div>
            <p className="text-sm text-muted-foreground">Adjust weekly subject slots and teacher assignments.</p>
          </motion.div>

          <motion.div
            whileHover={{ y: -5 }}
            onClick={() => navigate('/career-hub')}
            className="glass-card p-6 cursor-pointer border-secondary/20 hover:border-secondary/50 transition-all bg-secondary/5"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 rounded-xl bg-secondary/10 text-secondary">
                <Briefcase className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-foreground">Career & Event Hub</h3>
            </div>
            <p className="text-sm text-muted-foreground">Broadcast hackathons, fests, and mentorship opportunities.</p>
          </motion.div>
        </div>

        {/* Quick Toggle Section
        <div className="mb-8">
          <StatusToggle
            initialStatus={false}
            teacherId={user.uid}
            teacherName={user.full_name}
            subject="Advanced Data Structures"
          />
        </div> */}

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <MetricCard
            title="Attendance Average"
            value="87%"
            subtitle="Current Period"
            icon={Users}
            trend="up"
            trendValue="+3.2%"
            delay={0.1}
          />
          <MetricCard
            title="Pending Gate Passes"
            value={pendingPasses.toString()}
            subtitle="Requires approval"
            icon={FileCheck}
            trend={pendingPasses > 0 ? "up" : "down"}
            trendValue={pendingPasses > 0 ? "Urgent" : "Clear"}
            delay={0.2}
          />
          <MetricCard
            title="Active Hubs"
            value={activeClasses.toString()}
            subtitle="Live sessions"
            icon={Clock}
            delay={0.3}
          />
          <MetricCard
            title="Security Status"
            value="Verified"
            subtitle="Gate 4 Active"
            icon={ShieldCheck}
            delay={0.4}
          />
        </div>

        {/* Attendance Visualizer */}
        {/* <div className="glass-card p-8 mb-8">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-display font-bold text-foreground">Live Attendance Visualization</h3>
            <span className="text-xs bg-primary/10 text-primary px-3 py-1 rounded-full font-bold uppercase tracking-widest leading-none">Realtime Sync</span>
          </div>
          <div className="flex flex-wrap items-center justify-around gap-8">
            <AttendanceRing percentage={87} label="Morning Shift" color="hsl(var(--primary))" />
            <AttendanceRing percentage={92} label="Afternoon Shift" color="hsl(var(--success))" />
            <AttendanceRing percentage={64} label="Evening Shift" color="hsl(var(--critical))" />
            <AttendanceRing percentage={81} label="Total Average" color="hsl(var(--foreground))" />
          </div>
        </div> */}

        {/* Bottom Section
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <NextClassCard
            subject="Advanced Data Structures"
            time="10:30 AM - 12:00 PM"
            room="Room 301, Block A"
            students={45}
            delay={0.5}
          />
          <BusMap />
        </div> */}
        {/* Announcements Section */}
        <div className="mb-8">
          <h3 className="text-xl font-display font-bold text-foreground mb-4">Latest Announcements</h3>
          <AnnouncementsList />
        </div>
      </main>
    </div>
  );
};

const AnnouncementsList = () => {
  const [announcements, setAnnouncements] = useState<any[]>([]);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      const { collection, getDocs, query, orderBy, limit } = await import("firebase/firestore");
      const { db } = await import("@/lib/firebase");
      const q = query(collection(db, "announcements"), orderBy("createdAt", "desc"), limit(3));
      const snap = await getDocs(q);
      setAnnouncements(snap.docs.map(d => d.data()));
    };
    fetchAnnouncements();
  }, []);

  if (announcements.length === 0) return <div className="glass-card p-4 text-muted-foreground text-sm">No announcements</div>;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {announcements.map((ann, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1 }}
          className="glass-card p-4 border-l-4"
          style={{ borderColor: ann.priority === 'urgent' ? 'hsl(var(--critical))' : 'hsl(var(--primary))' }}
        >
          <div className="flex justify-between items-start mb-2">
            <h4 className="font-bold text-foreground">{ann.title}</h4>
            {ann.priority === 'urgent' && <span className="text-[10px] bg-critical/20 text-critical px-2 py-0.5 rounded uppercase font-bold">Urgent</span>}
          </div>
          <p className="text-sm text-muted-foreground">{ann.content}</p>
        </motion.div>
      ))}
    </div>
  );
}

export default Dashboard;
