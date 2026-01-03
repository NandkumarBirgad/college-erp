import { 
  Users, 
  GraduationCap, 
  ClipboardCheck, 
  CreditCard,
  TrendingUp,
  Bell,
  BookOpen,
  Calendar
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/dashboard/StatCard';
import { RecentNotices } from '@/components/dashboard/RecentNotices';
import { AttendanceChart } from '@/components/dashboard/AttendanceChart';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { UpcomingEvents } from '@/components/dashboard/UpcomingEvents';
import { useAuth } from '@/contexts/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();

  const studentStats = [
    { title: 'Attendance', value: '87%', icon: ClipboardCheck, trend: { value: 2, isPositive: true }, variant: 'primary' as const },
    { title: 'Pending Fees', value: '₹15,000', icon: CreditCard, variant: 'warning' as const },
    { title: 'Subjects', value: '6', icon: BookOpen, variant: 'default' as const },
    { title: 'CGPA', value: '8.5', icon: TrendingUp, trend: { value: 0.3, isPositive: true }, variant: 'success' as const },
  ];

  const teacherStats = [
    { title: 'Total Students', value: '156', icon: Users, variant: 'primary' as const },
    { title: 'Classes Today', value: '4', icon: Calendar, variant: 'accent' as const },
    { title: 'Avg Attendance', value: '82%', icon: ClipboardCheck, trend: { value: 3, isPositive: true }, variant: 'success' as const },
    { title: 'Pending Tasks', value: '8', icon: Bell, variant: 'warning' as const },
  ];

  const adminStats = [
    { title: 'Total Students', value: '2,456', icon: Users, trend: { value: 12, isPositive: true }, variant: 'primary' as const },
    { title: 'Total Teachers', value: '128', icon: GraduationCap, trend: { value: 5, isPositive: true }, variant: 'accent' as const },
    { title: 'Avg Attendance', value: '85%', icon: ClipboardCheck, trend: { value: 2, isPositive: true }, variant: 'success' as const },
    { title: 'Pending Fees', value: '₹12.5L', icon: CreditCard, variant: 'warning' as const },
  ];

  const stats = user?.role === 'student' 
    ? studentStats 
    : user?.role === 'teacher' 
    ? teacherStats 
    : adminStats;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <DashboardLayout 
      title={`${getGreeting()}, ${user?.name.split(' ')[0]}!`}
      subtitle={`Here's what's happening in your ${user?.role === 'admin' ? 'institution' : 'academic life'} today.`}
    >
      <div className="space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, index) => (
            <div key={stat.title} style={{ animationDelay: `${index * 100}ms` }} className="animate-slide-up">
              <StatCard {...stat} />
            </div>
          ))}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Charts & Actions */}
          <div className="lg:col-span-2 space-y-6">
            <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
              <AttendanceChart />
            </div>
            <div className="animate-slide-up" style={{ animationDelay: '300ms' }}>
              <QuickActions />
            </div>
          </div>

          {/* Right Column - Notices & Events */}
          <div className="space-y-6">
            <div className="animate-slide-up" style={{ animationDelay: '400ms' }}>
              <RecentNotices />
            </div>
            <div className="animate-slide-up" style={{ animationDelay: '500ms' }}>
              <UpcomingEvents />
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
