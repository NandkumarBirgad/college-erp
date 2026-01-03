import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const attendanceData = [
  { day: 'Mon', percentage: 92 },
  { day: 'Tue', percentage: 88 },
  { day: 'Wed', percentage: 95 },
  { day: 'Thu', percentage: 78 },
  { day: 'Fri', percentage: 85 },
  { day: 'Sat', percentage: 90 },
];

export function AttendanceChart() {
  return (
    <Card className="shadow-card">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Weekly Attendance</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={attendanceData} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis 
                dataKey="day" 
                axisLine={false} 
                tickLine={false}
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false}
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                domain={[0, 100]}
                tickFormatter={(value) => `${value}%`}
              />
              <Tooltip 
                cursor={{ fill: 'hsl(var(--muted) / 0.5)' }}
                contentStyle={{
                  background: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  boxShadow: 'var(--shadow-lg)',
                }}
                formatter={(value: number) => [`${value}%`, 'Attendance']}
              />
              <Bar 
                dataKey="percentage" 
                radius={[6, 6, 0, 0]}
              >
                {attendanceData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`}
                    fill={entry.percentage >= 75 ? 'hsl(var(--primary))' : 'hsl(var(--warning))'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="flex items-center justify-center gap-6 mt-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-primary" />
            <span className="text-muted-foreground">Above 75%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-warning" />
            <span className="text-muted-foreground">Below 75%</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
