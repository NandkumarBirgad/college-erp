import { Calendar, Clock, MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface Event {
  id: string;
  title: string;
  type: 'exam' | 'holiday' | 'event' | 'deadline';
  date: Date;
  time?: string;
  location?: string;
}

const upcomingEvents: Event[] = [
  {
    id: '1',
    title: 'Mid-Semester Examination',
    type: 'exam',
    date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3),
    time: '10:00 AM',
    location: 'Hall A',
  },
  {
    id: '2',
    title: 'Fee Payment Deadline',
    type: 'deadline',
    date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 5),
  },
  {
    id: '3',
    title: 'Annual Sports Day',
    type: 'event',
    date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
    time: '9:00 AM',
    location: 'Sports Ground',
  },
  {
    id: '4',
    title: 'Republic Day',
    type: 'holiday',
    date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 10),
  },
];

const typeStyles = {
  exam: 'bg-destructive/10 text-destructive border-destructive/20',
  holiday: 'bg-success/10 text-success border-success/20',
  event: 'bg-primary/10 text-primary border-primary/20',
  deadline: 'bg-warning/10 text-warning border-warning/20',
};

const typeLabels = {
  exam: 'Exam',
  holiday: 'Holiday',
  event: 'Event',
  deadline: 'Deadline',
};

export function UpcomingEvents() {
  const formatDate = (date: Date) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  return (
    <Card className="shadow-card">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Calendar className="w-5 h-5 text-primary" />
          Upcoming Events
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {upcomingEvents.map((event, index) => (
          <div
            key={event.id}
            className="flex items-start gap-4 p-3 rounded-lg border bg-card hover:shadow-md transition-all duration-200 group"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex flex-col items-center justify-center w-14 h-14 rounded-lg bg-muted text-center">
              <span className="text-xs font-medium text-muted-foreground">
                {event.date.toLocaleDateString('en-US', { month: 'short' })}
              </span>
              <span className="text-xl font-bold text-foreground">
                {event.date.getDate()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="font-medium text-sm truncate group-hover:text-primary transition-colors">
                  {event.title}
                </h4>
                <Badge variant="outline" className={cn("text-xs", typeStyles[event.type])}>
                  {typeLabels[event.type]}
                </Badge>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formatDate(event.date)}
                </span>
                {event.time && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {event.time}
                  </span>
                )}
                {event.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {event.location}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
