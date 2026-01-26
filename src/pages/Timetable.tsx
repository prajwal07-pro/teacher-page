import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Edit2, Check, X, Clock, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Sidebar from '@/components/layout/Sidebar';

interface TimetableProps {
    onLogout: () => void;
    user: {
        uid: string;
        full_name: string;
        email: string;
        role: string;
        branch: string;
    };
}

interface Slot {
    time: string;
    subject: string;
    teacherId: string;
}

const Timetable = ({ onLogout, user }: TimetableProps) => {
    const [activeDay, setActiveDay] = useState('Monday');
    const [selectedDivision, setSelectedDivision] = useState('A');
    const [schedule, setSchedule] = useState<Slot[]>([]);
    const [isEditing, setIsEditing] = useState(false);
    const [editSlots, setEditSlots] = useState<Slot[]>([]);

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

    useEffect(() => {
        fetchTimetable();
    }, [activeDay, selectedDivision]);

    const fetchTimetable = async () => {
        try {
            const response = await fetch(`http://172.20.10.2:8000/timetable/${activeDay}_Div${selectedDivision}`);
            if (response.ok) {
                const data = await response.json();
                setSchedule(data.schedule || []);
                setEditSlots(data.schedule || []);
            }
        } catch (err) {
            console.error('Fetch error:', err);
        }
    };

    const startEditing = () => {
        setEditSlots([...schedule]);
        setIsEditing(true);
    };

    const saveChanges = async () => {
        try {
            const response = await fetch('http://172.20.10.2:8000/timetable/update', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    day_division: `${activeDay}_Div${selectedDivision}`,
                    schedule: editSlots
                })
            });

            if (response.ok) {
                toast.success(`${activeDay} schedule updated`);
                setSchedule(editSlots);
                setIsEditing(false);
            } else {
                toast.error('Failed to update timetable');
            }
        } catch (err) {
            toast.error('Connectivity error');
        }
    };

    const updateSlot = (index: number, field: keyof Slot, value: string) => {
        const newSlots = [...editSlots];
        newSlots[index] = { ...newSlots[index], [field]: value };
        setEditSlots(newSlots);
    };

    const addSlot = () => {
        setEditSlots([...editSlots, { time: '09:00', subject: 'New Subject', teacherId: 'T101' }]);
    };

    const removeSlot = (index: number) => {
        setEditSlots(editSlots.filter((_, i) => i !== index));
    };

    return (
        <div className="min-h-screen flex text-foreground">
            <Sidebar onLogout={onLogout} />

            <main className="flex-1 ml-64 p-8 transition-all duration-300">
                <div className="space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-display font-bold text-foreground mb-2">Timetable Manager</h1>
                            <p className="text-muted-foreground">Manage weekly schedule and subject slots</p>
                        </div>

                        <div className="flex items-center gap-2 bg-background/40 p-1 rounded-2xl border border-border/50">
                            {days.map((day) => (
                                <button
                                    key={day}
                                    onClick={() => setActiveDay(day)}
                                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${activeDay === day ? 'bg-primary text-primary-foreground shadow-lg' : 'text-muted-foreground hover:bg-white/5'
                                        }`}
                                >
                                    {day.substring(0, 3)}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                        <div className="lg:col-span-1 space-y-4">
                            <div className="glass-card p-6">
                                <h3 className="text-sm font-bold text-primary mb-4 uppercase tracking-wider">Division Select</h3>
                                <div className="grid grid-cols-2 gap-2">
                                    {['A', 'B', 'C', 'D'].map(div => (
                                        <button
                                            key={div}
                                            onClick={() => setSelectedDivision(div)}
                                            className={`py-3 rounded-xl text-sm font-bold border transition-all ${selectedDivision === div ? 'bg-primary/20 border-primary text-primary' : 'bg-transparent border-border/50 text-muted-foreground hover:border-primary/50'
                                                }`}
                                        >
                                            Div {div}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {!isEditing ? (
                                <button
                                    onClick={startEditing}
                                    className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold hover:bg-primary/90 transition-all shadow-xl flex items-center justify-center gap-2"
                                >
                                    <Edit2 className="w-5 h-5" /> Edit {activeDay}
                                </button>
                            ) : (
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        onClick={saveChanges}
                                        className="py-4 rounded-2xl bg-success text-white font-bold hover:bg-success/90 transition-all shadow-lg flex items-center justify-center gap-2"
                                    >
                                        <Check className="w-5 h-5" /> Save
                                    </button>
                                    <button
                                        onClick={() => setIsEditing(false)}
                                        className="py-4 rounded-2xl bg-destructive/20 text-destructive font-bold border border-destructive/30 hover:bg-destructive/30 transition-all flex items-center justify-center gap-2"
                                    >
                                        <X className="w-5 h-5" /> Cancel
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="lg:col-span-3">
                            <div className="glass-card overflow-hidden">
                                <div className="p-4 border-b border-border/50 bg-white/5 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <Calendar className="w-5 h-5 text-primary" />
                                        <span className="font-bold text-foreground">{activeDay} - Division {selectedDivision}</span>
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
                                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                        {(isEditing ? editSlots : schedule).length > 0 ? (
                                            (isEditing ? editSlots : schedule).map((slot, idx) => (
                                                <motion.div
                                                    layout
                                                    key={idx}
                                                    className={`p-4 rounded-2xl border relative group transition-all duration-300 ${isEditing ? 'border-primary/40 bg-primary/5' : 'border-border/50 bg-background/20'
                                                        }`}
                                                >
                                                    {isEditing && (
                                                        <button
                                                            onClick={() => removeSlot(idx)}
                                                            className="absolute -top-2 -right-2 w-6 h-6 bg-destructive text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                                                        >
                                                            <Trash2 className="w-3 h-3" />
                                                        </button>
                                                    )}

                                                    <div className="flex items-center gap-2 mb-3">
                                                        <Clock className="w-4 h-4 text-muted-foreground" />
                                                        {isEditing ? (
                                                            <input
                                                                type="time"
                                                                value={slot.time}
                                                                onChange={(e) => updateSlot(idx, 'time', e.target.value)}
                                                                className="bg-transparent border-none text-sm font-bold p-0 focus:ring-0 text-foreground"
                                                            />
                                                        ) : (
                                                            <span className="text-sm font-bold text-foreground">{slot.time}</span>
                                                        )}
                                                    </div>

                                                    {isEditing ? (
                                                        <div className="space-y-2">
                                                            <input
                                                                type="text"
                                                                value={slot.subject}
                                                                onChange={(e) => updateSlot(idx, 'subject', e.target.value)}
                                                                placeholder="Subject"
                                                                className="bg-white/5 border border-border/50 rounded-lg p-2 text-sm w-full focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                                                            />
                                                            <input
                                                                type="text"
                                                                value={slot.teacherId}
                                                                onChange={(e) => updateSlot(idx, 'teacherId', e.target.value)}
                                                                placeholder="Teacher ID"
                                                                className="bg-white/5 border border-border/50 rounded-lg p-2 text-sm w-full focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div>
                                                            <h4 className="font-bold text-lg mb-1">{slot.subject}</h4>
                                                            <p className="text-xs text-muted-foreground uppercase tracking-widest">{slot.teacherId}</p>
                                                        </div>
                                                    )}
                                                </motion.div>
                                            ))
                                        ) : (
                                            <div className="col-span-full py-12 text-center text-muted-foreground">
                                                <p>No slots scheduled for this day.</p>
                                                {!isEditing && <button onClick={startEditing} className="text-primary mt-2 font-bold hover:underline">Click to add slots</button>}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Timetable;
