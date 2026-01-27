import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Edit2, Check, X, Clock, Plus, Trash2, BookOpen, User } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
import Sidebar from '@/components/layout/Sidebar';

interface TimetableProps {
    onLogout: () => void;
    user: any;
}

interface Slot {
    time: string;
    subject: string;
    teacherName: string;
}

interface Teacher {
    uid: string;
    full_name: string;
}

// Predefined Subjects per Department
const DEPARTMENT_SUBJECTS: Record<string, string[]> = {
    "Computer Science": [
        "Data Structures", "Algorithms", "Database Management", "Operating Systems", 
        "Computer Networks", "Artificial Intelligence", "Web Development", "Software Engineering", 
        "Machine Learning", "Compiler Design"
    ],
    "Mechanical Engineering": [
        "Thermodynamics", "Fluid Mechanics", "Heat Transfer", "Solid Mechanics", 
        "Machine Design", "Manufacturing Processes", "Kinematics", "Robotics"
    ],
    "Electrical Engineering": [
        "Circuit Theory", "Signals & Systems", "Power Systems", "Control Systems", 
        "Analog Electronics", "Digital Electronics", "Microprocessors", "Electromagnetics"
    ],
    "Information Technology": [
        "Java Programming", "Cloud Computing", "Network Security", "Data Mining", 
        "Mobile Computing", "Internet of Things", "Big Data Analytics"
    ],
    "Civil Engineering": [
        "Structural Analysis", "Fluid Mechanics", "Surveying", "Geotechnical Eng", 
        "Transportation Eng", "Concrete Technology", "Environmental Eng"
    ]
};

const Timetable = ({ onLogout, user }: TimetableProps) => {
    // State for Filters
    const [activeDay, setActiveDay] = useState('Monday');
    const [selectedDept, setSelectedDept] = useState('Computer Science');
    const [selectedSem, setSelectedSem] = useState('Sem 6');

    // State for Data
    const [schedule, setSchedule] = useState<Slot[]>([]);
    const [teachers, setTeachers] = useState<Teacher[]>([]);
    const [loading, setLoading] = useState(true);

    // State for Editing
    const [isEditing, setIsEditing] = useState(false);
    const [editSlots, setEditSlots] = useState<Slot[]>([]);

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

    // 1. Fetch Teachers on Mount
    useEffect(() => {
        const fetchTeachers = async () => {
            try {
                const q = query(collection(db, "users"), where("role", "==", "teacher"));
                const snapshot = await getDocs(q);
                const teacherList: Teacher[] = [];
                snapshot.forEach(doc => {
                    const data = doc.data();
                    teacherList.push({ uid: doc.id, full_name: data.full_name || "Unknown" });
                });
                setTeachers(teacherList);
            } catch (err) {
                console.error("Error fetching teachers:", err);
            }
        };
        fetchTeachers();
    }, []);

    // 2. Fetch Timetable when Filters Change
    useEffect(() => {
        const fetchTimetable = async () => {
            setLoading(true);
            try {
                // Unique Doc ID: e.g., "Computer Science_Sem 6_Monday"
                const docId = `${selectedDept}_${selectedSem}_${activeDay}`;
                const docRef = doc(db, "timetables", docId);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    setSchedule(docSnap.data().slots || []);
                    setEditSlots(docSnap.data().slots || []);
                } else {
                    setSchedule([]);
                    setEditSlots([]);
                }
            } catch (err) {
                console.error('Fetch error:', err);
                toast.error("Failed to load timetable");
            } finally {
                setLoading(false);
            }
        };

        fetchTimetable();
    }, [activeDay, selectedDept, selectedSem]);

    // 3. Save Changes to Firestore
    const saveChanges = async () => {
        try {
            const docId = `${selectedDept}_${selectedSem}_${activeDay}`;
            const docRef = doc(db, "timetables", docId);
            
            await setDoc(docRef, {
                department: selectedDept,
                semester: selectedSem,
                day: activeDay,
                slots: editSlots,
                updatedBy: user.full_name,
                updatedAt: new Date().toISOString()
            });

            toast.success(`${activeDay} schedule updated`);
            setSchedule(editSlots);
            setIsEditing(false);
        } catch (err) {
            console.error(err);
            toast.error('Failed to save timetable');
        }
    };

    const startEditing = () => {
        setEditSlots([...schedule]);
        setIsEditing(true);
    };

    const updateSlot = (index: number, field: keyof Slot, value: string) => {
        const newSlots = [...editSlots];
        newSlots[index] = { ...newSlots[index], [field]: value };
        setEditSlots(newSlots);
    };

    const addSlot = () => {
        setEditSlots([...editSlots, { 
            time: '09:00', 
            subject: DEPARTMENT_SUBJECTS[selectedDept]?.[0] || 'Select Subject', 
            teacherName: teachers[0]?.full_name || 'Select Teacher' 
        }]);
    };

    const removeSlot = (index: number) => {
        setEditSlots(editSlots.filter((_, i) => i !== index));
    };

    return (
        <div className="flex h-screen bg-background relative overflow-hidden">
            <Sidebar user={user} onLogout={onLogout} />

            <main className="flex-1 overflow-y-auto p-6 space-y-6 lg:ml-64 w-full transition-all duration-300">
                <div className="space-y-6">
                    {/* Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-display font-bold text-foreground mb-2">Timetable Manager</h1>
                            <p className="text-muted-foreground">Manage weekly schedules for {selectedDept}</p>
                        </div>
                    </div>

                    {/* Filter Section */}
                    <div className="glass-card p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-muted-foreground">Department</label>
                            <select 
                                className="w-full bg-white/5 border border-white/10 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-primary/50"
                                value={selectedDept}
                                onChange={(e) => setSelectedDept(e.target.value)}
                            >
                                {Object.keys(DEPARTMENT_SUBJECTS).map(dept => (
                                    <option key={dept} className="bg-slate-900" value={dept}>{dept}</option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-muted-foreground">Semester</label>
                            <select 
                                className="w-full bg-white/5 border border-white/10 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-primary/50"
                                value={selectedSem}
                                onChange={(e) => setSelectedSem(e.target.value)}
                            >
                                {[1, 2, 3, 4, 5, 6, 7, 8].map(sem => (
                                    <option key={sem} className="bg-slate-900" value={`Sem ${sem}`}>Semester {sem}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            {!isEditing ? (
                                <button
                                    onClick={startEditing}
                                    className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold hover:bg-primary/90 transition-all shadow-lg flex items-center justify-center gap-2"
                                >
                                    <Edit2 className="w-4 h-4" /> Edit {activeDay}'s Schedule
                                </button>
                            ) : (
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        onClick={saveChanges}
                                        className="py-3 rounded-xl bg-green-500 text-white font-bold hover:bg-green-600 transition-all shadow-lg flex items-center justify-center gap-2"
                                    >
                                        <Check className="w-4 h-4" /> Save
                                    </button>
                                    <button
                                        onClick={() => setIsEditing(false)}
                                        className="py-3 rounded-xl bg-red-500/20 text-red-500 font-bold border border-red-500/30 hover:bg-red-500/30 transition-all flex items-center justify-center gap-2"
                                    >
                                        <X className="w-4 h-4" /> Cancel
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Day Tabs */}
                    <div className="flex items-center gap-2 bg-background/40 p-1 rounded-2xl border border-white/10 overflow-x-auto">
                        {days.map((day) => (
                            <button
                                key={day}
                                onClick={() => setActiveDay(day)}
                                className={`px-6 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-300 ${
                                    activeDay === day 
                                    ? 'bg-primary text-primary-foreground shadow-lg' 
                                    : 'text-muted-foreground hover:bg-white/5'
                                }`}
                            >
                                {day}
                            </button>
                        ))}
                    </div>

                    {/* Timetable Grid */}
                    <div className="glass-card overflow-hidden">
                        <div className="p-4 border-b border-white/10 bg-white/5 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <Calendar className="w-5 h-5 text-primary" />
                                <span className="font-bold text-foreground">{activeDay} • {selectedSem}</span>
                            </div>
                            {isEditing && (
                                <button
                                    onClick={addSlot}
                                    className="px-3 py-1 rounded-lg bg-primary/10 text-primary text-xs font-bold hover:bg-primary/20 flex items-center gap-1"
                                >
                                    <Plus className="w-4 h-4" /> Add Slot
                                </button>
                            )}
                        </div>

                        <div className="p-6">
                            {loading ? (
                                <div className="text-center py-12 text-muted-foreground">Loading schedule...</div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                    {(isEditing ? editSlots : schedule).length > 0 ? (
                                        (isEditing ? editSlots : schedule).map((slot, idx) => (
                                            <motion.div
                                                layout
                                                key={idx}
                                                className={`p-4 rounded-2xl border relative group transition-all duration-300 ${
                                                    isEditing ? 'border-primary/40 bg-primary/5' : 'border-white/10 bg-white/5'
                                                }`}
                                            >
                                                {isEditing && (
                                                    <button
                                                        onClick={() => removeSlot(idx)}
                                                        className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform z-10"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </button>
                                                )}

                                                <div className="flex items-center gap-2 mb-4">
                                                    <Clock className="w-4 h-4 text-muted-foreground" />
                                                    {isEditing ? (
                                                        <input
                                                            type="time"
                                                            value={slot.time}
                                                            onChange={(e) => updateSlot(idx, 'time', e.target.value)}
                                                            className="bg-transparent border-b border-white/20 text-sm font-bold p-0 focus:ring-0 text-foreground w-full focus:border-primary outline-none"
                                                        />
                                                    ) : (
                                                        <span className="text-sm font-bold text-foreground">{slot.time}</span>
                                                    )}
                                                </div>

                                                <div className="space-y-3">
                                                    {/* Subject Selection */}
                                                    <div className="flex items-start gap-2">
                                                        <BookOpen className="w-4 h-4 text-primary mt-1" />
                                                        {isEditing ? (
                                                            <select
                                                                value={slot.subject}
                                                                onChange={(e) => updateSlot(idx, 'subject', e.target.value)}
                                                                className="bg-white/10 border border-white/10 rounded-lg p-2 text-sm w-full focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                                                            >
                                                                <option value="" className="bg-slate-900">Select Subject</option>
                                                                {DEPARTMENT_SUBJECTS[selectedDept]?.map(sub => (
                                                                    <option key={sub} value={sub} className="bg-slate-900">{sub}</option>
                                                                )) || <option value="Generic" className="bg-slate-900">Generic Subject</option>}
                                                            </select>
                                                        ) : (
                                                            <h4 className="font-bold text-lg leading-tight">{slot.subject}</h4>
                                                        )}
                                                    </div>

                                                    {/* Teacher Selection */}
                                                    <div className="flex items-start gap-2">
                                                        <User className="w-4 h-4 text-muted-foreground mt-1" />
                                                        {isEditing ? (
                                                            <select
                                                                value={slot.teacherName}
                                                                onChange={(e) => updateSlot(idx, 'teacherName', e.target.value)}
                                                                className="bg-white/10 border border-white/10 rounded-lg p-2 text-sm w-full focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                                                            >
                                                                <option value="" className="bg-slate-900">Select Teacher</option>
                                                                {teachers.map(teacher => (
                                                                    <option key={teacher.uid} value={teacher.full_name} className="bg-slate-900">
                                                                        {teacher.full_name}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        ) : (
                                                            <p className="text-sm text-muted-foreground">{slot.teacherName}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))
                                    ) : (
                                        <div className="col-span-full py-12 text-center text-muted-foreground">
                                            <p>No slots scheduled for {activeDay}.</p>
                                            {!isEditing && (
                                                <button onClick={startEditing} className="text-primary mt-2 font-bold hover:underline">
                                                    Start creating schedule
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Timetable;