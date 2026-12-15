import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner, toast } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AnimatePresence } from 'framer-motion';
import { AuthProvider, useAuth } from "@/contexts/AuthContext";

// Import Pages
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Classes from "./pages/Classes";
import Assignments from "./pages/Assignments";
import GatePass from "./pages/GatePass";
import Attendance from "./pages/Attendance";
import Timetable from "./pages/Timetable";
import CareerHub from "./pages/CareerHub";
import Announcements from "./pages/Announcements";
import Complaints from "./pages/Complaints";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AppRoutes = () => {
  const { isAuthenticated, user, loading, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    toast.info('Session Terminated');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Verifying session...
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      <Routes>
        {/* Public Routes */}
        <Route
          path="/"
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />}
        />
        <Route path="/register" element={<Register />} />

        {/* Protected Routes */}
        <Route path="/dashboard" element={isAuthenticated ? <Dashboard onLogout={handleLogout} user={user} /> : <Navigate to="/" replace />} />
        <Route path="/classes" element={isAuthenticated ? <Classes onLogout={handleLogout} user={user} /> : <Navigate to="/" replace />} />
        <Route path="/assignments" element={isAuthenticated ? <Assignments onLogout={handleLogout} user={user} /> : <Navigate to="/" replace />} />
        <Route path="/attendance" element={isAuthenticated ? <Attendance onLogout={handleLogout} user={user} /> : <Navigate to="/" replace />} />
        <Route path="/timetable" element={isAuthenticated ? <Timetable onLogout={handleLogout} user={user} /> : <Navigate to="/" replace />} />
        <Route path="/gate-pass" element={isAuthenticated ? <GatePass onLogout={handleLogout} user={user} /> : <Navigate to="/" replace />} />
        <Route path="/career-hub" element={isAuthenticated ? <CareerHub onLogout={handleLogout} user={user} /> : <Navigate to="/" replace />} />
        <Route path="/profile" element={isAuthenticated ? <Profile onLogout={handleLogout} user={user} /> : <Navigate to="/" replace />} />
        <Route path="/announcements" element={isAuthenticated ? <Announcements onLogout={handleLogout} user={user} /> : <Navigate to="/" replace />} />
        <Route path="/complaints" element={isAuthenticated ? <Complaints onLogout={handleLogout} user={user} /> : <Navigate to="/" replace />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
