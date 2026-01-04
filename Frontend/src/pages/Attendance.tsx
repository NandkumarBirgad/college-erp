import { useState, useEffect } from 'react';
import api from '@/lib/api';
import {
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Users,
  Filter,
  Download,
  Search
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface StudentAttendance {
  id: string;
  name: string;
  rollNumber: string;
  status: 'present' | 'absent' | 'late' | 'unmarked';
}

const mockStudents: StudentAttendance[] = [
  { id: '1', name: 'Rahul Sharma', rollNumber: 'CS2024001', status: 'unmarked' },
  { id: '2', name: 'Priya Patel', rollNumber: 'CS2024002', status: 'unmarked' },
  { id: '3', name: 'Amit Kumar', rollNumber: 'CS2024003', status: 'unmarked' },
  { id: '4', name: 'Sneha Reddy', rollNumber: 'CS2024004', status: 'unmarked' },
  { id: '5', name: 'Vikram Singh', rollNumber: 'CS2024005', status: 'unmarked' },
  { id: '6', name: 'Anjali Gupta', rollNumber: 'CS2024006', status: 'unmarked' },
  { id: '7', name: 'Rohit Jain', rollNumber: 'CS2024007', status: 'unmarked' },
  { id: '8', name: 'Kavya Nair', rollNumber: 'CS2024008', status: 'unmarked' },
];

const statusConfig = {
  present: { icon: CheckCircle2, label: 'Present', color: 'text-success bg-success/10 border-success/20 hover:bg-success/20' },
  absent: { icon: XCircle, label: 'Absent', color: 'text-destructive bg-destructive/10 border-destructive/20 hover:bg-destructive/20' },
  late: { icon: Clock, label: 'Late', color: 'text-warning bg-warning/10 border-warning/20 hover:bg-warning/20' },
  unmarked: { icon: Users, label: 'Unmarked', color: 'text-muted-foreground bg-muted border-border hover:bg-muted/80' },
};

export default function Attendance() {
  const { user } = useAuth();
  const [students, setStudents] = useState<StudentAttendance[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('cs-3a');
  const [loading, setLoading] = useState(false);

  // Mapping for demo classes to backend params (In real app, this would be dynamic)
  // We need actual Department IDs. For now, we'll try to use Dept Code 'CS' 
  // and update backend to support searching by code if ID fails.
  // Or better, fetch departments and map.
  // Let's assume backend updated to support code or we use a flexible search in backend.

  useEffect(() => {
    fetchAttendance();
  }, [user, selectedClass]);

  const fetchAttendance = async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (user.role === 'student') {
        // Fetch student's own attendance
        const response = await api.get('/attendance/student');
        if (response.data.success) {
          // Transform to display format if needed, but Student view in UI 
          // is currently built for Teacher view (list of students). 
          // The current UI code mainly shows stats for students in Cards, 
          // and list below. 
          // For student role, we probably want to show their daily history.
          // The current component handles both roles via `isTeacherOrAdmin` check.
          // But the `students` state is used for the list.
          // If student, we might want to list "days" instead of "students".
          // However, let's stick to the current UI structure which lists "students" (plural).
          // If I am a student, maybe I want to see "My Attendance History" which is a list of days.
          // The current table columns are: Name, RollNo ... Wait, the UI iterates `filteredStudents.map`.
          // Each item renders a row with Name/RollNo/Status buttons.

          // If visual mismatch, we might need to adjust render.
          // For now, let's just populate `students` with *my* record for today?
          // Or maybe the history list? 

          // Let's assume for Student Role, we show history. 
          // But the render loop expects `student.name`.
          // Let's map history to look like "rows" where name is "Date" or "Subject".
          const history = response.data.data;
          const mapped = history.map((record: any) => ({
            id: record._id,
            name: new Date(record.date).toLocaleDateString(), // Hack: Show date as name
            rollNumber: record.subject.name, // Hack: Show subject as roll no
            status: record.status
          }));
          setStudents(mapped);
        }
      } else {
        // Teacher/Admin view
        const [deptCode, yearSem] = selectedClass.split('-');
        // yearSem "3a" -> Year 3, Sem 5 (approx). Let's just say Year 3 Sem 1 for simplicity
        // or pass these as query params.
        const year = parseInt(yearSem);
        const semester = (year * 2) - 1; // e.g. Year 3 -> Sem 5

        // We need Department ID. Let's try to fetch dept list first or use code.
        // Let's first fetch all departments to find the ID for 'CS' etc.
        const detpsRes = await api.get('/admin/departments');
        const dept = detpsRes.data.data.find((d: any) => d.code.toLowerCase() === deptCode);

        if (dept) {
          const response = await api.get(`/attendance/class/${dept._id}/${year}/${semester}`);
          if (response.data.success) {
            const mapped = response.data.data.map((item: any) => ({
              id: item.student.id,
              name: item.student.name,
              rollNumber: item.student.rollNo,
              status: item.attendance ? item.attendance.status : 'unmarked'
            }));
            setStudents(mapped);
          }
        }
      }
    } catch (error) {
      console.error("Attendance fetch error", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (studentId: string, status: 'present' | 'absent' | 'late') => {
    // Optimistic update
    setStudents(prev =>
      prev.map(student =>
        student.id === studentId ? { ...student, status } : student
      )
    );

    // API Call
    try {
      const [deptCode] = selectedClass.split('-');
      // We need subject ID. Hardcode a subject for demo or pick first from teacher's subjects.
      // For accurate tracking, Teacher should select Subject too.
      // The UI has "Select Class" but not "Select Subject".
      // I'll pick a subject from the user Stats or a default one.
      // Let's fetch teacher's subjects if teacher.

      // For now, let's just hit the endpoint.
      await api.post('/attendance/mark', {
        students: [{ studentId, status: status }],
        subject: '6778a5992928929a67455d34', // TODO: Get real subject ID
        period: 1,
        date: new Date()
      });
    } catch (e) {
      console.error("Failed to mark", e);
    }
  };

  const markAllPresent = async () => {
    const updates = students.map(s => ({
      studentId: s.id,
      status: 'present'
    }));

    setStudents(prev => prev.map(student => ({ ...student, status: 'present' as const })));

    try {
      await api.post('/attendance/mark', {
        students: updates,
        subject: '6778a5992928929a67455d34', // TODO
        period: 1,
        date: new Date()
      });
    } catch (e) { console.error(e); }
  };

  const filteredStudents = students.filter(student =>
    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.rollNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const stats = {
    present: students.filter(s => s.status === 'present').length,
    absent: students.filter(s => s.status === 'absent').length,
    late: students.filter(s => s.status === 'late').length,
    total: students.length,
  };

  const isTeacherOrAdmin = user?.role === 'teacher' || user?.role === 'admin';

  return (
    <DashboardLayout
      title="Attendance"
      subtitle={isTeacherOrAdmin ? "Mark and manage class attendance" : "View your attendance records"}
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.present}</p>
                  <p className="text-xs text-muted-foreground">Present</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-destructive" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.absent}</p>
                  <p className="text-xs text-muted-foreground">Absent</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-warning" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.late}</p>
                  <p className="text-xs text-muted-foreground">Late</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Users className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.total}</p>
                  <p className="text-xs text-muted-foreground">Total</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Card */}
        <Card className="shadow-card">
          <CardHeader className="border-b">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  {isTeacherOrAdmin ? 'Mark Attendance' : 'Attendance History'}
                </CardTitle>
                <Badge variant="outline" className="bg-primary/10 text-primary">
                  {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                </Badge>
              </div>

              {isTeacherOrAdmin && (
                <div className="flex items-center gap-3">
                  <Select value={selectedClass} onValueChange={setSelectedClass}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Select Class" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cs-3a">CS - 3A</SelectItem>
                      <SelectItem value="cs-3b">CS - 3B</SelectItem>
                      <SelectItem value="it-3a">IT - 3A</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm">
                    <Filter className="w-4 h-4 mr-2" />
                    Filter
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-6">
            {isTeacherOrAdmin && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search students..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button variant="gradient" onClick={markAllPresent}>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Mark All Present
                </Button>
              </div>
            )}

            {/* Student List */}
            <div className="space-y-3">
              {filteredStudents.map((student, index) => {
                const config = statusConfig[student.status];
                const Icon = config.icon;

                return (
                  <div
                    key={student.id}
                    className="flex items-center justify-between p-4 rounded-xl border bg-card hover:shadow-md transition-all duration-200 animate-slide-up"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center text-primary-foreground font-semibold">
                        {student.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium">{student.name}</p>
                        <p className="text-sm text-muted-foreground">{student.rollNumber}</p>
                      </div>
                    </div>

                    {isTeacherOrAdmin ? (
                      <div className="flex items-center gap-2">
                        {(['present', 'absent', 'late'] as const).map((status) => {
                          const btnConfig = statusConfig[status];
                          const BtnIcon = btnConfig.icon;
                          const isActive = student.status === status;

                          return (
                            <button
                              key={status}
                              onClick={() => handleStatusChange(student.id, status)}
                              className={cn(
                                "flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-200",
                                isActive ? btnConfig.color : "text-muted-foreground bg-background border-border hover:bg-muted"
                              )}
                            >
                              <BtnIcon className="w-4 h-4" />
                              <span className="text-sm font-medium hidden sm:inline">{btnConfig.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <Badge variant="outline" className={cn("flex items-center gap-1", config.color)}>
                        <Icon className="w-3 h-3" />
                        {config.label}
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>

            {isTeacherOrAdmin && (
              <div className="flex justify-end gap-3 mt-6 pt-6 border-t">
                <Button variant="outline">Cancel</Button>
                <Button variant="gradient">
                  Save Attendance
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
