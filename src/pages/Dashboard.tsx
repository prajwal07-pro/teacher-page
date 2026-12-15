import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Clock, FileCheck, Bus, Calendar, Briefcase, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import MetricCard from '@/components/dashboard/MetricCard';
import BusMap from '@/components/logistics/BusMap';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, getDocs, orderBy, limit } from 'firebase/firestore';
import { COLLECTIONS } from '@/schema/constants';
import { getDayName, getDepartmentLabel, getLocalDateString, normalizeDepartment } from '@/schema/normalize';
import type { TeacherUser } from '@/contexts/AuthContext';

interface DashboardProps {
  onLogout: () => void;
  user: TeacherUser | null;
}

const Dashboard = ({ onLogout, user }: DashboardProps) => {
  const [pendingPasses, setPendingPasses] = useState(0);
  const [activeClasses, setActiveClasses] = useState(0);
  const [attendanceAvg, setAttendanceAvg] = useState<number | null>(null);
  const [movingBuses, setMovingBuses] = useState(0);
  const [nextClass, setNextClass] = useState<{ subject: string; room: string; startTime: string } | null>(null);
  const navigate = useNavigate();

  const dept = normalizeDepartment(user?.department || user?.branch);

  useEffect(() => {
    if (!user?.uid) return;
    const todayDate = getLocalDateString();

    const qPasses = query(
      collection(db, COLLECTIONS.GATE_PASSES),
      where('department', '==', dept),
      where('status', '==', 'PENDING')
    );
    const unsubPasses = onSnapshot(qPasses, (snap) => setPendingPasses(snap.size));

    const qSessions = query(
      collection(db, COLLECTIONS.CLASS_SESSIONS),
      where('department', '==', dept),
      where('date', '==', todayDate),
      where('status', '==', 'ON')
    );
    const unsubClasses = onSnapshot(qSessions, (snap) => setActiveClasses(snap.size));

    const qAttendance = query(
      collection(db, COLLECTIONS.ATTENDANCE),
      where('department', '==', dept),
      orderBy('date', 'desc'),
      limit(200)
    );
    const unsubAtt = onSnapshot(qAttendance, (snap) => {
      if (snap.empty) {
        setAttendanceAvg(null);
        return;
      }
      const present = snap.docs.filter((d) => String(d.data().status).toLowerCase() === 'present').length;
      setAttendanceAvg(Math.round((present / snap.size) * 100));
    });

    const qTimetable = query(collection(db, COLLECTIONS.TIMETABLES), where('day', '==', getDayName()));
    const unsubTimetable = onSnapshot(qTimetable, snap => {
      const now = new Intl.DateTimeFormat('en-GB', { timeZone: import.meta.env.VITE_COLLEGE_TIMEZONE || 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
      const upcoming = snap.docs.flatMap(d => d.data().slots || [])
        .filter((slot: { teacherUid?: string; startTime?: string }) => slot.teacherUid === user.uid && slot.startTime && slot.startTime >= now)
        .sort((a: { startTime: string }, b: { startTime: string }) => a.startTime.localeCompare(b.startTime));
      setNextClass(upcoming[0] ? { subject: upcoming[0].subject, room: upcoming[0].room, startTime: upcoming[0].startTime } : null);
    });

    const unsubBuses = onSnapshot(collection(db, COLLECTIONS.BUSES), (snap) => {
      const moving = snap.docs.filter((d) => String(d.data().status).toUpperCase() === 'MOVING').length;
      setMovingBuses(moving);
    });

    return () => {
      unsubPasses();
      unsubClasses();
      unsubAtt();
      unsubBuses();
      unsubTimetable();
    };
  }, [user?.uid, dept]);

  return (
    <div className="min-h-screen flex">
      <Sidebar onLogout={onLogout} user={user} />

      <main className="flex-1 lg:ml-64 p-6 md:p-8 transition-all duration-300">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-display font-bold text-foreground mb-2">
                Welcome back, <span className="gradient-text">{user?.full_name || 'Professor'}</span>
              </h1>
              <p className="text-muted-foreground">
                Overseeing <span className="text-primary font-medium">{getDepartmentLabel(dept)}</span> Campus
              </p>
            </div>
            <div className="text-right hidden md:block">
              <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Faculty ID</p>
              <p className="text-sm font-mono text-primary/80">{user?.uid?.substring(0, 12) || '---'}...</p>
            </div>
          </div>
        </motion.div>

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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <MetricCard
            title="Recent Attendance Average"
            value={attendanceAvg !== null ? `${attendanceAvg}%` : 'N/A'}
            subtitle={attendanceAvg !== null ? 'Last 200 department records' : 'No records yet'}
            icon={Users}
            trend={attendanceAvg !== null && attendanceAvg >= 75 ? 'up' : 'down'}
            trendValue={attendanceAvg !== null ? (attendanceAvg >= 75 ? 'Healthy' : 'Low') : '---'}
            delay={0.1}
          />
          <MetricCard
            title="Pending Gate Passes"
            value={pendingPasses.toString()}
            subtitle="Requires approval"
            icon={FileCheck}
            trend={pendingPasses > 0 ? 'up' : 'down'}
            trendValue={pendingPasses > 0 ? 'Action Needed' : 'Clear'}
            delay={0.2}
          />
          <MetricCard
            title="Classes Marked ON Today"
            value={activeClasses.toString()}
            subtitle="Live sessions"
            icon={Clock}
            delay={0.3}
          />
          <MetricCard
            title="Active Buses"
            value={movingBuses.toString()}
            subtitle="Currently in transit"
            icon={Bus}
            delay={0.4}
          />
        </div>

        <div className="glass-card p-5 mb-8">
          <h3 className="font-semibold">Next Assigned Class</h3>
          <p className="text-sm text-muted-foreground mt-1">{nextClass ? `${nextClass.subject} • ${nextClass.startTime} • ${nextClass.room || 'Room TBA'}` : 'No more assigned classes today.'}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <BusMap />
          <div className="glass-card p-6">
            <h3 className="text-xl font-display font-bold text-foreground mb-4">Latest Announcements</h3>
            <AnnouncementsList />
          </div>
        </div>
      </main>
    </div>
  );
};

const AnnouncementsList = () => {
  const [announcements, setAnnouncements] = useState<Array<{ id: string; title: string; content: string; priority?: string }>>([]);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const q = query(collection(db, COLLECTIONS.ANNOUNCEMENTS), orderBy('createdAt', 'desc'), limit(3));
        const snap = await getDocs(q);
        setAnnouncements(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
      } catch (err) {
        console.error('Failed to load announcements:', err);
      }
    };
    fetchAnnouncements();
  }, []);

  if (announcements.length === 0) {
    return <div className="text-muted-foreground text-sm">No announcements posted yet.</div>;
  }

  return (
    <div className="space-y-3">
      {announcements.map((ann, i) => {
        const isUrgent = String(ann.priority || '').toLowerCase() === 'urgent';
        return (
          <motion.div
            key={ann.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-4 rounded-xl bg-white/5 border-l-4"
            style={{ borderColor: isUrgent ? 'hsl(var(--critical))' : 'hsl(var(--primary))' }}
          >
            <div className="flex justify-between items-start mb-1">
              <h4 className="font-bold text-foreground">{ann.title}</h4>
              {isUrgent && (
                <span className="text-[10px] bg-critical/20 text-critical px-2 py-0.5 rounded uppercase font-bold">
                  Urgent
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{ann.content}</p>
          </motion.div>
        );
      })}
    </div>
  );
};

export default Dashboard;
