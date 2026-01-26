import { motion } from 'framer-motion';
import { Clock, MapPin, Users } from 'lucide-react';

interface NextClassCardProps {
  subject: string;
  time: string;
  room: string;
  students: number;
  delay?: number;
}

const NextClassCard = ({ subject, time, room, students, delay = 0 }: NextClassCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="glass-card p-6 border-l-4 border-l-primary"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          Next Class
        </h3>
        <motion.div
          animate={{ opacity: [1, 0.5, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-2 h-2 rounded-full bg-primary"
        />
      </div>

      <h2 className="text-2xl font-display font-bold text-foreground mb-4">
        {subject}
      </h2>

      <div className="space-y-3">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Clock className="w-4 h-4 text-primary" />
          <span className="text-sm">{time}</span>
        </div>
        <div className="flex items-center gap-3 text-muted-foreground">
          <MapPin className="w-4 h-4 text-primary" />
          <span className="text-sm">{room}</span>
        </div>
        <div className="flex items-center gap-3 text-muted-foreground">
          <Users className="w-4 h-4 text-primary" />
          <span className="text-sm">{students} Students Enrolled</span>
        </div>
      </div>

      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="mt-6 w-full neo-button text-center text-foreground"
      >
        Start Class Session
      </motion.button>
    </motion.div>
  );
};

export default NextClassCard;
