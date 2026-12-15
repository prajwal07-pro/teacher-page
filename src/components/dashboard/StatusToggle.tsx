import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

interface StatusToggleProps {
  initialStatus?: boolean;
  onToggle?: (status: boolean) => void;
  label?: string;
  teacherId?: string;
  teacherName?: string;
  subject?: string;
}

const StatusToggle = ({ initialStatus = false, onToggle, label = "Class Status", teacherId, teacherName, subject = "General Lecture" }: StatusToggleProps) => {
  const [isOn, setIsOn] = useState(initialStatus);
  const [statusMessage, setStatusMessage] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const handleToggle = async () => {
    if (!teacherId) {
      toast.error('Identity not verified');
      return;
    }

    const newStatus = !isOn;
    setIsUpdating(true);

    try {
      const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
      const { db } = await import("@/lib/firebase");
      const todayDate = new Date().toISOString().slice(0, 10);
      const sessionId = `${todayDate}_${teacherId}`;

      await setDoc(doc(db, "class_sessions", sessionId), {
        sessionId,
        date: todayDate,
        slotId: teacherId,
        teacherUid: teacherId,
        teacherName: teacherName || "Faculty",
        subject,
        status: newStatus ? "ON" : "OFF",
        message: statusMessage,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      setIsOn(newStatus);
      onToggle?.(newStatus);
      toast.success(`Class ${newStatus ? 'Activated' : 'Deactivated'}`);

    } catch (err) {
      console.error('Toggle error:', err);
      toast.error('Connection to hub lost');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="glass-card p-6 border-l-4" style={{ borderColor: isOn ? 'hsl(var(--success))' : 'hsl(var(--critical))' }}>
      <h3 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">
        {label}
      </h3>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <motion.div
            animate={{
              scale: isOn ? [1, 1.1, 1] : 1,
            }}
            transition={{ duration: 0.5, repeat: isOn ? Infinity : 0, repeatDelay: 1 }}
            className={`w-4 h-4 rounded-full ${isOn ? 'bg-success glow-success' : 'bg-critical glow-critical'}`}
          />
          <span className={`text-2xl font-display font-bold ${isOn ? 'text-success' : 'text-critical'}`}>
            {isOn ? 'LIVE SESSION' : 'OFFLINE'}
          </span>
        </div>

        {/* Toggle Switch */}
        <motion.button
          onClick={handleToggle}
          disabled={isUpdating}
          className={`relative w-20 h-10 rounded-full p-1 transition-all duration-300 ${isOn ? 'bg-success/20' : 'bg-critical/20'
            } ${isUpdating ? 'opacity-50 cursor-not-allowed' : ''}`}
          style={{
            boxShadow: isOn
              ? '0 0 20px hsl(142 76% 36% / 0.3), inset 0 0 10px hsl(142 76% 36% / 0.2)'
              : '0 0 20px hsl(347 77% 50% / 0.3), inset 0 0 10px hsl(347 77% 50% / 0.2)',
          }}
        >
          <motion.div
            layout
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className={`w-8 h-8 rounded-full ${isOn ? 'bg-success' : 'bg-critical'} flex items-center justify-center`}
            style={{
              marginLeft: isOn ? 'auto' : '0',
              boxShadow: isOn
                ? '0 0 15px hsl(142 76% 50% / 0.8)'
                : '0 0 15px hsl(347 77% 60% / 0.8)',
            }}
          >
            {isUpdating && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
          </motion.div>
        </motion.button>
      </div>

      <div className="mt-6 space-y-3">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
          Broadcast Message (Optional)
        </label>
        <input
          type="text"
          value={statusMessage}
          onChange={(e) => setStatusMessage(e.target.value)}
          placeholder="e.g. Moving to Lab 402, Starting in 5 mins..."
          className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50 placeholder:text-muted-foreground/50"
        />
      </div>

      <p className="text-sm text-muted-foreground mt-4 font-medium italic">
        {isOn ? `Students are currently joining: ${subject}` : 'No active session broadcasted to student hub'}
      </p>
    </div>
  );
};

export default StatusToggle;
