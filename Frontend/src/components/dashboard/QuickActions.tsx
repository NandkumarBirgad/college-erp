import { 
  ClipboardCheck, 
  FileText, 
  CreditCard, 
  Calendar,
  Plus,
  Upload,
  Users,
  Bell
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface QuickAction {
  icon: React.ElementType;
  label: string;
  description: string;
  onClick: () => void;
  color: string;
}

export function QuickActions() {
  const { user } = useAuth();

  const studentActions: QuickAction[] = [
    { 
      icon: ClipboardCheck, 
      label: 'View Attendance', 
      description: 'Check your attendance records',
      onClick: () => {}, 
      color: 'bg-primary/10 text-primary hover:bg-primary/20' 
    },
    { 
      icon: FileText, 
      label: 'Download Notes', 
      description: 'Access study materials',
      onClick: () => {}, 
      color: 'bg-accent/10 text-accent hover:bg-accent/20' 
    },
    { 
      icon: CreditCard, 
      label: 'Pay Fees', 
      description: 'View and pay pending fees',
      onClick: () => {}, 
      color: 'bg-success/10 text-success hover:bg-success/20' 
    },
    { 
      icon: Calendar, 
      label: 'Apply Leave', 
      description: 'Submit leave application',
      onClick: () => {}, 
      color: 'bg-warning/10 text-warning hover:bg-warning/20' 
    },
  ];

  const teacherActions: QuickAction[] = [
    { 
      icon: ClipboardCheck, 
      label: 'Mark Attendance', 
      description: 'Take class attendance',
      onClick: () => {}, 
      color: 'bg-primary/10 text-primary hover:bg-primary/20' 
    },
    { 
      icon: Upload, 
      label: 'Upload Notes', 
      description: 'Share study materials',
      onClick: () => {}, 
      color: 'bg-accent/10 text-accent hover:bg-accent/20' 
    },
    { 
      icon: FileText, 
      label: 'Enter Marks', 
      description: 'Upload exam results',
      onClick: () => {}, 
      color: 'bg-success/10 text-success hover:bg-success/20' 
    },
    { 
      icon: Bell, 
      label: 'Create Notice', 
      description: 'Post announcement',
      onClick: () => {}, 
      color: 'bg-warning/10 text-warning hover:bg-warning/20' 
    },
  ];

  const adminActions: QuickAction[] = [
    { 
      icon: Plus, 
      label: 'Add Student', 
      description: 'Register new student',
      onClick: () => {}, 
      color: 'bg-primary/10 text-primary hover:bg-primary/20' 
    },
    { 
      icon: Users, 
      label: 'Add Teacher', 
      description: 'Register new faculty',
      onClick: () => {}, 
      color: 'bg-accent/10 text-accent hover:bg-accent/20' 
    },
    { 
      icon: Bell, 
      label: 'Send Notice', 
      description: 'Broadcast announcement',
      onClick: () => {}, 
      color: 'bg-success/10 text-success hover:bg-success/20' 
    },
    { 
      icon: CreditCard, 
      label: 'Manage Fees', 
      description: 'Update fee structure',
      onClick: () => {}, 
      color: 'bg-warning/10 text-warning hover:bg-warning/20' 
    },
  ];

  const actions = user?.role === 'student' 
    ? studentActions 
    : user?.role === 'teacher' 
    ? teacherActions 
    : adminActions;

  return (
    <Card className="shadow-card">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {actions.map((action, index) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                onClick={action.onClick}
                className={cn(
                  "flex flex-col items-center gap-2 p-4 rounded-xl transition-all duration-200 group",
                  action.color
                )}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="w-10 h-10 rounded-xl bg-background/80 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="text-center">
                  <p className="font-medium text-sm">{action.label}</p>
                  <p className="text-xs opacity-70 hidden sm:block">{action.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
