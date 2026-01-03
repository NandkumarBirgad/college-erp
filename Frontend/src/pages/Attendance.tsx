import { useState } from 'react';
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
  const [students, setStudents] = useState(mockStudents);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('cs-3a');

  const handleStatusChange = (studentId: string, status: 'present' | 'absent' | 'late') => {
    setStudents(prev => 
      prev.map(student => 
        student.id === studentId ? { ...student, status } : student
      )
    );
  };

  const markAllPresent = () => {
    setStudents(prev => prev.map(student => ({ ...student, status: 'present' as const })));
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
