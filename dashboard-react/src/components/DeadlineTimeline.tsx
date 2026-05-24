import { TASKS, LEAVES, REVIEWS } from '../data/mock-data';

interface Deadline {
  id: string;
  title: string;
  date: string;
  type: 'task' | 'leave' | 'review';
  person: string;
  status: string;
}

export default function DeadlineTimeline() {
  const now = new Date();
  const deadlines: Deadline[] = [];

  TASKS.filter((t) => t.status !== 'completed').forEach((t) => {
    deadlines.push({ id: t.id, title: t.title, date: t.due, type: 'task', person: t.assignee, status: t.status });
  });

  LEAVES.forEach((l) => {
    deadlines.push({ id: l.id, title: `${l.employee} — ${l.type} leave (${l.days}d)`, date: l.start, type: 'leave', person: l.employee, status: l.status });
    deadlines.push({ id: l.id + '_end', title: `${l.employee} returns from leave`, date: l.end, type: 'leave', person: l.employee, status: 'return' });
  });

  REVIEWS.filter((r) => r.status === 'pending' && r.due).forEach((r) => {
    deadlines.push({ id: r.id, title: `${r.employee} — Q2 performance review`, date: r.due!, type: 'review', person: r.employee, status: 'pending' });
  });

  deadlines.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const upcoming = deadlines.filter((d) => new Date(d.date) >= now);
  const overdue = deadlines.filter((d) => new Date(d.date) < now && d.status !== 'completed');

  const typeIcon: Record<string, string> = { task: '\u{1F4CB}', leave: '\u{1F3D6}', review: '\u{1F4DD}' };
  const typeColor: Record<string, string> = { task: 'border-l-cyan-400', leave: 'border-l-pink-400', review: 'border-l-amber-400' };
  const statusLabel: Record<string, string> = {
    pending: 'Pending', in_progress: 'In Progress', blocked: 'Blocked', approved: 'Approved', return: 'Return', completed: 'Done',
  };
  const statusColor: Record<string, string> = {
    pending: 'bg-white/5 text-white/30', in_progress: 'bg-blue-400/10 text-blue-300', blocked: 'bg-rose-400/10 text-rose-300',
    approved: 'bg-emerald-400/10 text-emerald-300', return: 'bg-violet-400/10 text-violet-300', completed: 'bg-white/5 text-white/20',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Timeline</h1>
        <p className="text-sm text-white/30 mt-1">{upcoming.length} upcoming deadlines · {overdue.length} overdue</p>
      </div>

      {overdue.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-rose-300/70 uppercase tracking-[0.1em] mb-3 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.5)]" />
            Overdue ({overdue.length})
          </h3>
          <div className="space-y-2">
            {overdue.map((d) => (
              <div key={d.id} className={`glass border-l-2 ${typeColor[d.type]} rounded-2xl p-3.5 flex items-center gap-3`}>
                <span className="text-lg">{typeIcon[d.type]}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white/70 truncate">{d.title}</div>
                  <div className="text-[10px] text-white/30">{d.person} · {d.date}</div>
                </div>
                <span className={`text-[9px] px-2 py-0.5 rounded-lg font-medium ${statusColor[d.status] || 'bg-white/5 text-white/20'}`}>
                  {d.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-xs font-semibold text-white/30 uppercase tracking-[0.1em] mb-3">Upcoming</h3>
        {upcoming.length === 0 ? (
          <div className="text-center py-8 text-white/15 text-sm">No upcoming deadlines</div>
        ) : (
          <div className="relative pl-6">
            <div className="absolute left-2 top-2 bottom-2 w-px bg-white/5" />
            <div className="space-y-3">
              {upcoming.slice(0, 12).map((d, i) => {
                const daysUntil = Math.ceil((new Date(d.date).getTime() - now.getTime()) / 86400000);
                const urgency = daysUntil <= 1 ? 'text-rose-300' : daysUntil <= 5 ? 'text-amber-300' : 'text-white/20';
                return (
                  <div key={d.id} className="relative">
                    <div className="absolute left-[-22px] top-1.5 w-3 h-3 rounded-full border-2 border-white/10 bg-black" />
                    <div className={`glass rounded-2xl p-3.5 flex items-center gap-3 ${typeColor[d.type]} border-l-2`}>
                      <span className="text-lg shrink-0">{typeIcon[d.type]}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-white/70 truncate">{d.title}</div>
                        <div className="text-[10px] text-white/30">{d.person} · {d.date}</div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={`text-[10px] font-medium ${urgency}`}>
                          {daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `${daysUntil}d`}
                        </span>
                        <span className={`text-[9px] px-2 py-0.5 rounded-lg font-medium ${statusColor[d.status] || 'bg-white/5 text-white/20'}`}>
                          {statusLabel[d.status] || d.status}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
