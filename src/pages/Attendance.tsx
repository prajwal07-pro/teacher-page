import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, CheckCircle, XCircle, Search, Filter, Save, ChevronRight, BookOpen } from 'lucide-react';
import { toast } from 'sonner';
import Sidebar from '@/components/layout/Sidebar';

interface AttendanceProps {
    onLogout: () => void;
    user: {
        uid: string;
        full_name: string;
        email: string;
        role: string;
        branch: string;
    };
}

interface Student {
    uid: string;
    full_name: string;
    email: string;
    division: string;
}

const Attendance = ({ onLogout, user }: AttendanceProps) => {
    const [selectedDivision, setSelectedDivision] = useState('');
    const [selectedSubject, setSelectedSubject] = useState('');
    const [students, setStudents] = useState<Student[]>([]);
    const [presentUids, setPresentUids] = useState<Set<string>>(new Set());
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const divisions = ['A', 'B', 'C', 'D'];
    const subjects = ['Data Structures', 'Web Development', 'Artificial Intelligence', 'Cyber Security', 'Computer Networks'];

    useEffect(() => {
        if (selectedDivision) {
            fetchStudents();
        }
    }, [selectedDivision]);

    const fetchStudents = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`http://172.20.10.2:8000/attendance/students/${selectedDivision}`);
            if (response.ok) {
                const data = await response.json();
                setStudents(data);
                setPresentUids(new Set(data.map((s: Student) => s.uid)));
            } else {
                toast.error('Failed to fetch students');
            }
        } catch (err) {
            console.error('Fetch error:', err);
            toast.error('Connectivity error');
        } finally {
            setIsLoading(false);
        }
    };

    const togglePresence = (uid: string) => {
        const newPresent = new Set(presentUids);
        if (newPresent.has(uid)) {
            newPresent.delete(uid);
        } else {
            newPresent.add(uid);
        }
        setPresentUids(newPresent);
    };

    const handleSubmit = async () => {
        if (!selectedDivision || !selectedSubject) {
            toast.error('Please select both Division and Subject');
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await fetch('http://172.20.10.2:8000/attendance/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    classId: `${selectedDivision}_${selectedSubject.replace(/\s+/g, '_')}`,
                    division: selectedDivision,
                    subject: selectedSubject,
                    presentStudents: Array.from(presentUids)
                })
            });

            if (response.ok) {
                toast.success('Attendance submitted successfully');
            } else {
                toast.error('Failed to submit attendance');
            }
        } catch (err) {
            toast.error('Connectivity error');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen flex text-foreground">
            <Sidebar onLogout={onLogout} />

            <main className="flex-1 ml-64 p-8 transition-all duration-300">
                <div className="space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-display font-bold text-foreground mb-2">Attendance Management</h1>
                            <p className="text-muted-foreground">Digital roll call for campus classes</p>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="glass-card flex items-center p-1 gap-1">
                                <Users className="w-5 h-5 ml-3 text-primary" />
                                <select
                                    value={selectedDivision}
                                    onChange={(e) => setSelectedDivision(e.target.value)}
                                    className="bg-transparent border-none text-sm font-medium focus:ring-0 cursor-pointer pr-8"
                                >
                                    <option value="" className="bg-[#0A0F1E]">Select Division</option>
                                    {divisions.map(div => <option key={div} value={div} className="bg-[#0A0F1E]">Division {div}</option>)}
                                </select>
                            </div>

                            <div className="glass-card flex items-center p-1 gap-1">
                                <BookOpen className="w-5 h-5 ml-3 text-secondary" />
                                <select
                                    value={selectedSubject}
                                    onChange={(e) => setSelectedSubject(e.target.value)}
                                    className="bg-transparent border-none text-sm font-medium focus:ring-0 cursor-pointer pr-8"
                                >
                                    <option value="" className="bg-[#0A0F1E]">Select Subject</option>
                                    {subjects.map(sub => <option key={sub} value={sub} className="bg-[#0A0F1E]">{sub}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 space-y-4">
                            <div className="flex items-center justify-between text-sm font-medium text-muted-foreground px-2">
                                <span>Student List ({students.length})</span>
                                <div className="flex gap-4">
                                    <span>Present: <span className="text-success">{presentUids.size}</span></span>
                                    <span>Absent: <span className="text-destructive">{students.length - presentUids.size}</span></span>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <AnimatePresence>
                                    {isLoading ? (
                                        <div className="flex justify-center py-12">
                                            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                                        </div>
                                    ) : students.length > 0 ? (
                                        students.map((student) => (
                                            <motion.div
                                                layout
                                                key={student.uid}
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: 20 }}
                                                className="glass-card p-4 flex items-center justify-between transition-colors duration-200"
                                                style={{ borderColor: presentUids.has(student.uid) ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)' }}
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${presentUids.has(student.uid) ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>
                                                        {student.full_name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <h3 className="font-semibold text-foreground">{student.full_name}</h3>
                                                        <p className="text-xs text-muted-foreground">{student.email}</p>
                                                    </div>
                                                </div>

                                                <button
                                                    onClick={() => togglePresence(student.uid)}
                                                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${presentUids.has(student.uid)
                                                            ? 'bg-success/20 text-success border border-success/30 hover:bg-success/30'
                                                            : 'bg-destructive/20 text-destructive border border-destructive/30 hover:bg-destructive/30'
                                                        }`}
                                                >
                                                    {presentUids.has(student.uid) ? 'PRESENT' : 'ABSENT'}
                                                </button>
                                            </motion.div>
                                        ))
                                    ) : (
                                        <div className="glass-card p-12 text-center text-muted-foreground">
                                            <Search className="w-12 h-12 mx-auto mb-4 opacity-20" />
                                            <p>Select a division to start attendance</p>
                                        </div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        <div className="space-y-6">
                            <div className="glass-card p-6 border-primary/20">
                                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                                    <Save className="w-5 h-5 text-primary" /> Confirm Submission
                                </h3>
                                <div className="space-y-4 text-sm mb-6">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Subject</span>
                                        <span className="font-medium">{selectedSubject || 'None'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Division</span>
                                        <span className="font-medium">{selectedDivision || 'None'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Total Students</span>
                                        <span className="font-medium">{students.length}</span>
                                    </div>
                                    <div className="pt-4 border-t border-border/50 flex justify-between">
                                        <span className="font-bold">Final Count</span>
                                        <span className="font-bold text-success">{presentUids.size} Present</span>
                                    </div>
                                </div>

                                <button
                                    onClick={handleSubmit}
                                    disabled={isSubmitting || students.length === 0}
                                    className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {isSubmitting ? (
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <>Submit Records <ChevronRight className="w-4 h-4" /></>
                                    )}
                                </button>
                            </div>

                            <div className="glass-card p-6">
                                <h4 className="text-sm font-bold text-primary mb-3">TIPS</h4>
                                <ul className="text-xs text-muted-foreground space-y-2 list-disc pl-4">
                                    <li>Changes are synced instantly with the student panel.</li>
                                    <li>Inactive students are automatically highlighted.</li>
                                    <li>Attendance logs are immutable once submitted.</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Attendance;
