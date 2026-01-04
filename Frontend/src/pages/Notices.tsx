import { useState, useEffect } from 'react';
import api from '@/lib/api';
import {
  Bell,
  Plus,
  Search,
  Filter,
  Calendar,
  User,
  Eye,
  Trash2,
  Edit
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { Notice } from '@/types';
import { cn } from '@/lib/utils';

const mockNotices: Notice[] = [
  {
    id: '1',
    title: 'Semester Examination Schedule 2024',
    content: 'The final semester examination schedule has been published. All students are requested to check the examination portal for detailed subject-wise timings and room allocations. Admit cards will be available for download from next week.',
    author: 'Dr. Rajesh Kumar',
    authorRole: 'admin',
    targetAudience: 'all',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2),
    isRead: false,
    priority: 'high',
  },
  {
    id: '2',
    title: 'Library Extended Hours During Exams',
    content: 'The central library will remain open from 7 AM to 11 PM during the examination period. Students are encouraged to make use of these extended hours for their preparation.',
    author: 'Library Admin',
    authorRole: 'admin',
    targetAudience: 'students',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
    isRead: true,
    priority: 'medium',
  },
  {
    id: '3',
    title: 'Workshop on Machine Learning',
    content: 'A two-day workshop on Machine Learning fundamentals will be conducted by the Computer Science department. Registration is open for all interested students.',
    author: 'Prof. Anita Sharma',
    authorRole: 'teacher',
    targetAudience: 'students',
    department: 'Computer Science',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
    isRead: false,
    priority: 'low',
  },
  {
    id: '4',
    title: 'Fee Payment Reminder',
    content: 'This is a reminder that the last date for fee payment is approaching. Students with pending fees are requested to clear their dues before the deadline to avoid late fees.',
    author: 'Accounts Department',
    authorRole: 'admin',
    targetAudience: 'all',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72),
    isRead: true,
    priority: 'high',
  },
];

const priorityColors = {
  high: 'bg-destructive/10 text-destructive border-destructive/20',
  medium: 'bg-warning/10 text-warning border-warning/20',
  low: 'bg-muted text-muted-foreground border-border',
};

export default function Notices() {
  const { user } = useAuth();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchNotices();
  }, [user]);

  const fetchNotices = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/notice');
      if (response.data.success) {
        // Transform backend notice to frontend Notice type
        const mappedNotices: Notice[] = response.data.data.map((n: any) => ({
          id: n._id,
          title: n.title,
          content: n.content,
          author: n.createdBy?.name || 'Unknown',
          authorRole: n.createdBy?.role || 'admin', // assuming role is populated
          targetAudience: n.audience?.type === 'department' ? 'students' : (n.audience?.type === 'all' ? 'all' : 'teachers'), // simplify mapping
          department: n.audience?.department,
          createdAt: new Date(n.createdAt),
          isRead: n.readBy.some((r: any) => r.user === user?.id),
          priority: n.priority
        }));
        setNotices(mappedNotices);
      }
    } catch (error) {
      console.error('Failed to fetch notices:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const markAsRead = async (noticeId: string) => {
    try {
      await api.put(`/notice/${noticeId}/read`);
      setNotices(prev =>
        prev.map(notice =>
          notice.id === noticeId ? { ...notice, isRead: true } : notice
        )
      );
    } catch (error) {
      console.error('Failed to mark read:', error);
    }
  };

  const canCreateNotice = user?.role === 'teacher' || user?.role === 'admin';

  const formatTime = (date: Date) => {
    const diff = Date.now() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 60) return `${minutes} minutes ago`;
    if (hours < 24) return `${hours} hours ago`;
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
  };

  const filteredNotices = notices.filter(notice =>
    notice.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    notice.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <DashboardLayout
      title="Notices & Announcements"
      subtitle="Stay updated with the latest announcements"
    >
      <div className="space-y-6">
        {/* Header Actions */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search notices..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm">
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </Button>
            {canCreateNotice && (
              <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogTrigger asChild>
                  <Button variant="gradient">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Notice
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Create New Notice</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Title</Label>
                      <Input placeholder="Enter notice title" />
                    </div>
                    <div className="space-y-2">
                      <Label>Content</Label>
                      <Textarea placeholder="Enter notice content" rows={4} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Target Audience</Label>
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Select audience" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="students">Students Only</SelectItem>
                            <SelectItem value="teachers">Teachers Only</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Priority</Label>
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Select priority" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="low">Low</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                      <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
                        Cancel
                      </Button>
                      <Button variant="gradient" onClick={() => setIsCreateOpen(false)}>
                        Publish Notice
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {/* Notices Grid */}
        <div className="grid gap-4">
          {filteredNotices.map((notice, index) => (
            <Card
              key={notice.id}
              className={cn(
                "shadow-card cursor-pointer transition-all duration-200 hover:shadow-lg group animate-slide-up",
                !notice.isRead && "border-l-4 border-l-primary"
              )}
              style={{ animationDelay: `${index * 100}ms` }}
              onClick={() => {
                setSelectedNotice(notice);
                markAsRead(notice.id);
              }}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      {!notice.isRead && (
                        <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                      )}
                      <h3 className="font-semibold text-lg group-hover:text-primary transition-colors line-clamp-1">
                        {notice.title}
                      </h3>
                      <Badge variant="outline" className={cn("shrink-0", priorityColors[notice.priority])}>
                        {notice.priority}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground line-clamp-2 mb-4">
                      {notice.content}
                    </p>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <User className="w-4 h-4" />
                        {notice.author}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4" />
                        {formatTime(notice.createdAt)}
                      </span>
                      <Badge variant="secondary" className="capitalize">
                        {notice.targetAudience}
                      </Badge>
                    </div>
                  </div>

                  {canCreateNotice && (
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Notice Detail Dialog */}
        <Dialog open={!!selectedNotice} onOpenChange={() => setSelectedNotice(null)}>
          <DialogContent className="sm:max-w-2xl">
            {selectedNotice && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <DialogTitle className="text-xl">{selectedNotice.title}</DialogTitle>
                    <Badge variant="outline" className={priorityColors[selectedNotice.priority]}>
                      {selectedNotice.priority}
                    </Badge>
                  </div>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground pb-4 border-b">
                    <span className="flex items-center gap-1.5">
                      <User className="w-4 h-4" />
                      {selectedNotice.author}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4" />
                      {selectedNotice.createdAt.toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                    {selectedNotice.content}
                  </p>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
