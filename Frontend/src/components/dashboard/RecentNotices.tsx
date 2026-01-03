import { Bell, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Notice } from '@/types';
import { cn } from '@/lib/utils';

const mockNotices: Notice[] = [
  {
    id: '1',
    title: 'Semester Exams Schedule Released',
    content: 'The final semester examination schedule has been published. Please check the exam portal for detailed timings.',
    author: 'Dr. Kumar',
    authorRole: 'admin',
    targetAudience: 'all',
    createdAt: new Date(Date.now() - 1000 * 60 * 30),
    isRead: false,
    priority: 'high',
  },
  {
    id: '2',
    title: 'Library Hours Extended',
    content: 'Library will remain open until 10 PM during exam period.',
    author: 'Library Admin',
    authorRole: 'admin',
    targetAudience: 'students',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2),
    isRead: true,
    priority: 'medium',
  },
  {
    id: '3',
    title: 'Annual Sports Day Registration',
    content: 'Register for the upcoming annual sports day events before the deadline.',
    author: 'Sports Committee',
    authorRole: 'admin',
    targetAudience: 'all',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5),
    isRead: false,
    priority: 'low',
  },
];

const priorityColors = {
  high: 'bg-destructive/10 text-destructive border-destructive/20',
  medium: 'bg-warning/10 text-warning border-warning/20',
  low: 'bg-muted text-muted-foreground border-border',
};

export function RecentNotices() {
  const formatTime = (date: Date) => {
    const diff = Date.now() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Bell className="w-5 h-5 text-primary" />
          Recent Notices
        </CardTitle>
        <Button variant="ghost" size="sm" className="text-primary">
          View All
          <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {mockNotices.map((notice, index) => (
          <div
            key={notice.id}
            className={cn(
              "p-4 rounded-lg border transition-all duration-200 hover:shadow-md cursor-pointer group",
              notice.isRead ? 'bg-background' : 'bg-primary/5 border-primary/20'
            )}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {!notice.isRead && (
                    <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  )}
                  <h4 className="font-medium text-sm truncate group-hover:text-primary transition-colors">
                    {notice.title}
                  </h4>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                  {notice.content}
                </p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{notice.author}</span>
                  <span>•</span>
                  <span>{formatTime(notice.createdAt)}</span>
                </div>
              </div>
              <Badge variant="outline" className={cn("text-xs shrink-0", priorityColors[notice.priority])}>
                {notice.priority}
              </Badge>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
