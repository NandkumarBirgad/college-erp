export type UserRole = 'student' | 'teacher' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  department?: string;
  rollNumber?: string;
  employeeId?: string;
  year?: number;
  semester?: number;
  phone?: string;
  address?: string;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  rollNumber: string;
  department: string;
  year: number;
  semester: number;
  avatar?: string;
  phone?: string;
  attendancePercentage: number;
  feeStatus: 'paid' | 'pending' | 'partial';
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  employeeId: string;
  department: string;
  subjects: string[];
  avatar?: string;
  phone?: string;
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  author: string;
  authorRole: UserRole;
  targetAudience: 'all' | 'students' | 'teachers' | string;
  department?: string;
  year?: number;
  createdAt: Date;
  expiryDate?: Date;
  isRead: boolean;
  priority: 'low' | 'medium' | 'high';
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  date: Date;
  status: 'present' | 'absent' | 'late';
  subject: string;
  markedBy: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  department: string;
  semester: number;
  teacherId?: string;
  teacherName?: string;
}

export interface ExamResult {
  id: string;
  studentId: string;
  subjectId: string;
  subjectName: string;
  examType: 'internal' | 'external' | 'practical';
  marksObtained: number;
  totalMarks: number;
  grade?: string;
  semester: number;
}

export interface FeeRecord {
  id: string;
  studentId: string;
  amount: number;
  dueDate: Date;
  paidDate?: Date;
  status: 'paid' | 'pending' | 'overdue';
  type: 'tuition' | 'exam' | 'library' | 'other';
  receiptNumber?: string;
}

export interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  averageAttendance: number;
  pendingFees: number;
  activeNotices: number;
  upcomingExams: number;
}
