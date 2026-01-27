import { motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  BookOpen, 
  LogOut, 
  UserCircle, 
  FileText, 
  ShieldCheck, 
  Clock, 
  Briefcase,
  Megaphone,
  AlertTriangle // New Icon
} from 'lucide-react';

interface SidebarProps {
  user: any;
  onLogout: () => void;
}

const Sidebar = ({ user, onLogout }: SidebarProps) => {
  const links = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/classes', icon: BookOpen, label: 'My Classes' },
    { to: '/attendance', icon: Users, label: 'Live Attendance' },
    { to: '/timetable', icon: Calendar, label: 'Timetable' },
    { to: '/assignments', icon: FileText, label: 'Assignments' },
    { to: '/announcements', icon: Megaphone, label: 'Announcements' },
    { to: '/complaints', icon: AlertTriangle, label: 'Complaints' }, // New Link
    { to: '/gate-pass', icon: ShieldCheck, label: 'Gate Pass' },
    { to: '/career-hub', icon: Briefcase, label: 'Career Hub' },
    { to: '/profile', icon: UserCircle, label: 'Profile' },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-64 h-screen fixed left-0 top-0 border-r border-white/10 bg-black/40 backdrop-blur-xl z-50">
      <div className="p-6">
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white font-bold text-xl">
            TC
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-tight">Teacher<br/>Campus</h1>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
                  : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
              }`
            }
          >
            <link.icon className="w-5 h-5" />
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 mt-auto border-t border-white/10">
        <div className="bg-white/5 rounded-xl p-4 mb-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-cyan-500 flex items-center justify-center text-white font-bold">
              {user?.full_name?.charAt(0) || 'T'}
            </div>
            <div className="overflow-hidden">
              <p className="font-bold text-sm truncate">{user?.full_name || 'Teacher'}</p>
              <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
            </div>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          Sign Out
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;