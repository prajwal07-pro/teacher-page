import { motion } from 'framer-motion';
import { Users, Clock, BookOpen, MoreVertical } from 'lucide-react';
import Sidebar from '@/components/layout/Sidebar';

interface ClassesProps {
  onLogout: () => void;
  user: {
    uid: string;
    full_name: string;
    email: string;
    role: string;
    branch: string;
  };
}

const classes = [
  { id: 1, name: 'Advanced Data Structures', division: 'CS-A', students: 45, time: '10:30 AM', status: 'upcoming' },
  { id: 2, name: 'Database Management', division: 'CS-B', students: 42, time: '1:00 PM', status: 'upcoming' },
  { id: 3, name: 'Operating Systems', division: 'CS-A', students: 44, time: '3:30 PM', status: 'upcoming' },
  { id: 4, name: 'Computer Networks', division: 'CS-C', students: 40, time: '9:00 AM', status: 'completed' },
];

const Classes = ({ onLogout, user }: ClassesProps) => {
  return (
    <div className="min-h-screen flex">
      <Sidebar onLogout={onLogout} />

      <main className="flex-1 ml-64 p-8 transition-all duration-300">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-display font-bold text-foreground mb-2">
            Class Management
          </h1>
          <p className="text-muted-foreground">
            Manage your assigned classes and schedules
          </p>
        </motion.div>

        <div className="grid gap-4">
          {classes.map((cls, index) => (
            <motion.div
              key={cls.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="glass-card p-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
                    <BookOpen className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{cls.name}</h3>
                    <p className="text-sm text-muted-foreground">Division: {cls.division}</p>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Users className="w-4 h-4" />
                    <span className="text-sm">{cls.students}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    <span className="text-sm">{cls.time}</span>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${cls.status === 'completed'
                    ? 'bg-success/10 text-success'
                    : 'bg-primary/10 text-primary'
                    }`}>
                    {cls.status === 'completed' ? 'Completed' : 'Upcoming'}
                  </span>
                  <button className="p-2 rounded-lg hover:bg-secondary/50 transition-colors">
                    <MoreVertical className="w-5 h-5 text-muted-foreground" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Classes;
