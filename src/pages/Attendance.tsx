import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { UserCheck, UserX, Clock, Calendar, Save, Filter, Search } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, getDoc, setDoc, doc, serverTimestamp } from 'firebase/firestore';
import Sidebar from '@/components/layout/Sidebar';
import { COLLECTIONS, DEPARTMENTS, SEMESTERS } from '@/schema/constants';
import { getDayName, getLocalDateString, getTimetableDocId, normalizeDepartment, normalizeSemester } from '@/schema/normalize'; 

// Define Props
interface AttendanceProps {
  user: any;
  onLogout: () => void;
}

interface Student {
  uid: string;
  name: string;
  department: string;
  semester: string;
  role: string;
}

const Attendance = ({ user, onLogout }: AttendanceProps) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [selectedDept, setSelectedDept] = useState(normalizeDepartment(user?.department || DEPARTMENTS[0].code));
  const [selectedSem, setSelectedSem] = useState('6');
  
  const [slots, setSlots] = useState<Array<{ slotId: string; subject: string; startTime: string }>>([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [attendanceData, setAttendanceData] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const usersRef = collection(db, "users");
        const constraints = [where("role", "==", "student")];
        if (selectedDept !== "All") constraints.push(where("department", "==", selectedDept));
        if (selectedSem !== "All") constraints.push(where("semester", "==", selectedSem));
        const q = query(usersRef, ...constraints);
        
        const querySnapshot = await getDocs(q);
        const fetchedStudents: Student[] = [];
        
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          const studentName = data.name || data.full_name || "Unknown Student";
          const studentDept = normalizeDepartment(data.department || data.branch);
          const studentSem = normalizeSemester(data.semester);

          fetchedStudents.push({ 
            uid: doc.id, 
            name: studentName,
            department: studentDept,
            semester: studentSem,
            role: data.role || "student"
          });
        });

        setStudents(fetchedStudents);
      } catch (error) {
        console.error("Error fetching students:", error);
        toast.error("Failed to load student list");
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, [selectedDept, selectedSem]);

  useEffect(() => {
    if (selectedDept === 'All' || selectedSem === 'All') { setSlots([]); setSelectedSlot(''); return; }
    let cancelled = false;
    getDoc(doc(db, COLLECTIONS.TIMETABLES, getTimetableDocId(selectedDept, selectedSem, getDayName())))
      .then(snap => {
        if (cancelled) return;
        const next = (snap.data()?.slots || []) as Array<{ slotId: string; subject: string; startTime: string }>;
        setSlots(next);
        setSelectedSlot(next[0]?.slotId || '');
      })
      .catch(() => { if (!cancelled) { setSlots([]); setSelectedSlot(''); toast.error('Could not load today\'s timetable'); } });
    return () => { cancelled = true; };
  }, [selectedDept, selectedSem]);

  const filteredStudents = students.filter((student) => {
    const matchDept = selectedDept === 'All' || student.department === normalizeDepartment(selectedDept);
    const matchSem = selectedSem === 'All' || student.semester === normalizeSemester(selectedSem);
    return matchDept && matchSem;
  });

  const handleAttendanceChange = (studentId: string, status: 'present' | 'absent') => {
    setAttendanceData(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const submitAttendance = async () => {
    if (!selectedSlot || selectedDept === 'All' || selectedSem === 'All') { toast.warning('Select a scheduled class first'); return; }
    const slot = slots.find(s => s.slotId === selectedSlot);
    if (!slot) { toast.warning('Select a scheduled class first'); return; }
    const hasMarkedAny = filteredStudents.some(s => attendanceData[s.uid]);
    
    if (!hasMarkedAny) {
      toast.warning("Please mark attendance for at least one student");
      return;
    }

    try {
      const todayDate = getLocalDateString();
      const sessionId = `${todayDate}_${selectedSlot}`;

      const savePromises = filteredStudents.map(async (student) => {
        const status = attendanceData[student.uid];
        if (!status) return;

        const recordId = `${sessionId}_${student.uid}`;
        return setDoc(doc(db, COLLECTIONS.ATTENDANCE, recordId), {
          studentUid: student.uid,
          studentName: student.name,
          teacherUid: user?.uid || '',
          sessionId,
          subjectId: selectedSlot,
          subjectName: slot.subject,
          department: student.department,
          semester: student.semester,
          className: slot.subject,
          status,
          date: todayDate,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }, { merge: true });
      });

      await Promise.all(savePromises);

      toast.success(`Attendance saved for ${selectedDept} - Sem ${selectedSem}`);
      
      const newAttendanceData = { ...attendanceData };
      filteredStudents.forEach(s => delete newAttendanceData[s.uid]);
      setAttendanceData(newAttendanceData);

    } catch (error) {
      console.error("Error saving attendance:", error);
      toast.error("Failed to save attendance");
    }
  };

  return (
    <div className="flex h-screen bg-background relative overflow-hidden">
      <Sidebar user={user} onLogout={onLogout} />

      <main className="flex-1 overflow-y-auto p-6 space-y-6 lg:ml-64 w-full">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold font-display text-foreground">Live Attendance</h1>
            <p className="text-muted-foreground">Mark attendance for {selectedDept} • {selectedSem}</p>
          </div>
          
          <div className="flex gap-3">
            <div className="glass-panel px-4 py-2 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">{new Date().toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <div className="glass-card p-4 flex flex-col gap-2">
          <label htmlFor="attendance-slot" className="text-sm font-medium">Class to mark</label>
          <select id="attendance-slot" value={selectedSlot} onChange={e => setSelectedSlot(e.target.value)} className="bg-background border border-border rounded-lg p-2" disabled={!slots.length}>
            {!slots.length && <option value="">No scheduled classes today</option>}
            {slots.map(slot => <option key={slot.slotId} value={slot.slotId}>{slot.subject} • {slot.startTime}</option>)}
          </select>
        </div>

        {/* Filter Controls */}
        <div className="glass-card p-4 flex flex-col md:flex-row gap-4 items-end md:items-center justify-between">
          <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
            
            {/* Department Filter */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground ml-1">Department</label>
              <div className="relative w-full md:w-56">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <select 
                  className="w-full pl-9 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                >
                  <option className="bg-slate-900" value="All">All Departments</option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept.code} className="bg-slate-900" value={dept.code}>
                      {dept.label} ({dept.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Semester Filter */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground ml-1">Semester</label>
              <div className="relative w-full md:w-40">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <select 
                  className="w-full pl-9 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  value={selectedSem}
                  onChange={(e) => setSelectedSem(e.target.value)}
                >
                  <option className="bg-slate-900" value="All">All Semesters</option>
                  {SEMESTERS.map((num) => (
                    <option key={num} className="bg-slate-900" value={num}>
                      Sem {num}
                    </option>
                  ))}
                </select>
              </div>
            </div>

          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={submitAttendance}
            className="neo-button px-6 py-2 flex items-center gap-2 bg-primary text-primary-foreground w-full md:w-auto justify-center"
          >
            <Save className="w-4 h-4" />
            <span>Save Attendance</span>
          </motion.button>
        </div>

        {/* Students List */}
        <div className="glass-card overflow-hidden">
          {loading ? (
             <div className="p-12 text-center text-muted-foreground">Loading students...</div>
          ) : filteredStudents.length === 0 ? (
             <div className="p-12 text-center flex flex-col items-center gap-3 text-muted-foreground">
                <Search className="w-8 h-8 opacity-20" />
                <p>No students found for <strong>{selectedDept}</strong> in <strong>{selectedSem}</strong></p>
             </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5">
                    <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Student Name</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Department</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Semester</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredStudents.map((student) => (
                    <motion.tr 
                      key={student.uid}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-white/5 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-xs font-bold text-white">
                            {student.name.charAt(0)}
                          </div>
                          <span className="font-medium text-foreground">{student.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {student.department}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {student.semester}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          attendanceData[student.uid] === 'present' 
                            ? 'bg-green-500/10 text-green-500 border border-green-500/20'
                            : attendanceData[student.uid] === 'absent'
                            ? 'bg-red-500/10 text-red-500 border border-red-500/20'
                            : 'bg-white/5 text-muted-foreground border border-white/10'
                        }`}>
                          {attendanceData[student.uid] 
                            ? attendanceData[student.uid].charAt(0).toUpperCase() + attendanceData[student.uid].slice(1) 
                            : 'Pending'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleAttendanceChange(student.uid, 'present')}
                            className={`p-2 rounded-lg transition-colors ${
                              attendanceData[student.uid] === 'present'
                                ? 'bg-green-500 text-white'
                                : 'bg-white/5 text-muted-foreground hover:bg-green-500/20 hover:text-green-500'
                            }`}
                            title="Mark Present"
                          >
                            <UserCheck className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleAttendanceChange(student.uid, 'absent')}
                            className={`p-2 rounded-lg transition-colors ${
                              attendanceData[student.uid] === 'absent'
                                ? 'bg-red-500 text-white'
                                : 'bg-white/5 text-muted-foreground hover:bg-red-500/20 hover:text-red-500'
                            }`}
                            title="Mark Absent"
                          >
                            <UserX className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Attendance;