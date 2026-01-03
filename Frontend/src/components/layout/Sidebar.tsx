import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  ClipboardCheck, 
  Bell, 
  Calendar,
  BookOpen,
  CreditCard,
  BarChart3,
  FileText,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Building2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
  roles: ('student' | 'teacher' | 'admin')[];
}

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', roles: ['student', 'teacher', 'admin'] },
  { icon: ClipboardCheck, label: 'Attendance', path: '/attendance', roles: ['student', 'teacher', 'admin'] },
  { icon: Bell, label: 'Notices', path: '/notices', roles: ['student', 'teacher', 'admin'] },
  { icon: Users, label: 'Students', path: '/students', roles: ['teacher', 'admin'] },
  { icon: GraduationCap, label: 'Teachers', path: '/teachers', roles: ['admin'] },
  { icon: Building2, label: 'Departments', path: '/departments', roles: ['admin'] },
  { icon: BookOpen, label: 'Subjects', path: '/subjects', roles: ['teacher', 'admin'] },
  { icon: Calendar, label: 'Timetable', path: '/timetable', roles: ['student', 'teacher', 'admin'] },
  { icon: FileText, label: 'Exams & Results', path: '/exams', roles: ['student', 'teacher', 'admin'] },
  { icon: CreditCard, label: 'Fees', path: '/fees', roles: ['student', 'admin'] },
  { icon: BarChart3, label: 'Analytics', path: '/analytics', roles: ['admin'] },
  { icon: Settings, label: 'Settings', path: '/settings', roles: ['student', 'teacher', 'admin'] },
];

export function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();

  const filteredItems = navItems.filter(item => 
    user?.role && item.roles.includes(user.role)
  );

  return (
    <aside 
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-gradient-sidebar border-r border-sidebar-border transition-all duration-300 flex flex-col",
        isCollapsed ? "w-20" : "w-64"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-sidebar-border">
        {!isCollapsed && (
          <div className="flex items-center gap-3 animate-fade-in">
            <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shadow-lg">
              <GraduationCap className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-bold text-sidebar-foreground text-lg">EduSync</h1>
              <p className="text-xs text-sidebar-foreground/60">College ERP</p>
            </div>
          </div>
        )}
        {isCollapsed && (
          <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shadow-lg mx-auto">
            <GraduationCap className="w-6 h-6 text-primary-foreground" />
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent hidden lg:flex"
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {filteredItems.map((item, index) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group",
                isActive 
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-md" 
                  : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
              )}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <Icon className={cn("w-5 h-5 flex-shrink-0", isActive && "animate-scale-in")} />
              {!isCollapsed && (
                <span className="font-medium text-sm truncate">{item.label}</span>
              )}
              {isActive && !isCollapsed && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-sidebar-primary-foreground animate-pulse-soft" />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* User Section */}
      <div className="p-3 border-t border-sidebar-border">
        {user && (
          <div className={cn(
            "flex items-center gap-3 p-3 rounded-lg bg-sidebar-accent/50 mb-2",
            isCollapsed && "justify-center"
          )}>
            <div className="w-9 h-9 rounded-full bg-gradient-accent flex items-center justify-center text-accent-foreground font-semibold text-sm flex-shrink-0">
              {user.name.charAt(0)}
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-sidebar-foreground truncate">{user.name}</p>
                <p className="text-xs text-sidebar-foreground/60 capitalize">{user.role}</p>
              </div>
            )}
          </div>
        )}
        <Button
          variant="ghost"
          onClick={logout}
          className={cn(
            "w-full text-sidebar-foreground/70 hover:text-destructive hover:bg-destructive/10",
            isCollapsed ? "px-0 justify-center" : "justify-start"
          )}
        >
          <LogOut className="w-5 h-5" />
          {!isCollapsed && <span className="ml-2">Logout</span>}
        </Button>
      </div>
    </aside>
  );
}
