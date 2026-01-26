import { useState } from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner, toast } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AnimatePresence } from 'framer-motion';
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
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<any>(null);

  const handleLogin = (userData: any) => {
    setUser(userData);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    setUser(null);
    setIsAuthenticated(false);
    toast.info('Security Session Terminated');
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AnimatePresence mode="wait">
            <Routes>
              <Route
                path="/"
                element={
                  isAuthenticated
                    ? <Navigate to="/dashboard" replace />
                    : <Login onLoginSuccess={handleLogin} />
                }
              />
              <Route path="/register" element={<Register />} />
              <Route
                path="/dashboard"
                element={
                  isAuthenticated
                    ? <Dashboard onLogout={handleLogout} user={user} />
                    : <Navigate to="/" replace />
                }
              />
              <Route
                path="/classes"
                element={
                  isAuthenticated
                    ? <Classes onLogout={handleLogout} user={user} />
                    : <Navigate to="/" replace />
                }
              />
              <Route
                path="/assignments"
                element={
                  isAuthenticated
                    ? <Assignments onLogout={handleLogout} user={user} />
                    : <Navigate to="/" replace />
                }
              />
              <Route
                path="/attendance"
                element={
                  isAuthenticated
                    ? <Attendance onLogout={handleLogout} user={user} />
                    : <Navigate to="/" replace />
                }
              />
              <Route
                path="/timetable"
                element={
                  isAuthenticated
                    ? <Timetable onLogout={handleLogout} user={user} />
                    : <Navigate to="/" replace />
                }
              />
              <Route
                path="/career-hub"
                element={
                  isAuthenticated
                    ? <CareerHub onLogout={handleLogout} user={user} />
                    : <Navigate to="/" replace />
                }
              />
              <Route
                path="/gate-pass"
                element={
                  isAuthenticated
                    ? <GatePass onLogout={handleLogout} user={user} />
                    : <Navigate to="/" replace />
                }
              />
              <Route
                path="/profile"
                element={
                  isAuthenticated
                    ? <Profile onLogout={handleLogout} user={user} />
                    : <Navigate to="/" replace />
                }
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AnimatePresence>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
