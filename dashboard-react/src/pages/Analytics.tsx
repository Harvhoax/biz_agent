import { useEffect, useState } from 'react';
import { db, seedDB } from '../db/local-db';
import type { BizTask } from '../types';
import { EMPLOYEES, REVIEWS, TASKS } from '../data/mock-data';

export default function Analytics() {
  const [tasks, setTasks] = useState<BizTask[]>([]);
  useEffect(() => { seedDB().then(() => db.tasks.toArray().then((ts) => setTasks(ts as BizTask[]))); }, []);

  const tByStatus = { pending: 0, in_progress: 0, completed: 0, blocked: 0 };
  tasks.forEach((t) => { if (tByStatus[t.status] !== undefined) tByStatus[t.status]++; });

  const tByDept: Record<string, number> = {};
  tasks.forEach((t) => { tByDept[t.dept] = (tByDept[t.dept] || 0) + 1; });

  const deptPerf = [...new Set(EMPLOYEES.map((e) => e.dept))].map((d) => {
    const es = EMPLOYEES.filter((e) => e.dept === d);
    return { name: d, avg: +(es.reduce((a, e) => a + e.perf, 0) / es.length).toFixed(2), count: es.length };
  }).sort((a, b) => b.avg - a.avg);

  const rComplete = REVIEWS.filter((r) => r.status === 'completed').length;
  const rPending = REVIEWS.filter((r) => r.status === 'pending').length;

  const deptBreakdown = [...new Set(EMPLOYEES.map((e) => e.dept))].map((d) => {
    const es = EMPLOYEES.filter((e) => e.dept === d);
    const ts = TASKS.filter((t) => t.dept === d);
    const deptReviews = REVIEWS.filter((r) => EMPLOYEES.find((e) => e.name === r.employee && e.dept === d));
    const completed = deptReviews.filter((r) => r.status === 'completed').length;
    const pending = deptReviews.filter((r) => r.status === 'pending').length;
    const avgPerf = es.length > 0 ? +(es.reduce((a, e) => a + e.perf, 0) / es.length).toFixed(1) : 0;
    const highPriority = ts.filter((t) => t.priority === 'high').length;
    return { dept: d, headcount: es.length, tasks: ts.length, highPriority, completed, pending, avgPerf };
  }).sort((a, b) => b.headcount - a.headcount);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Analytics</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ChartCard title="Tasks by Status">
          <BarChart data={[
            { label: 'To Do', value: tByStatus.pending, color: 'bg-white/20' },
            { label: 'In Progress', value: tByStatus.in_progress, color: 'bg-cyan-400/60' },
            { label: 'Done', value: tByStatus.completed, color: 'bg-emerald-400/60' },
            { label: 'Blocked', value: tByStatus.blocked, color: 'bg-rose-400/60' },
          ]} max={Math.max(...Object.values(tByStatus), 1)} />
        </ChartCard>

        <ChartCard title="Tasks by Department">
          <BarChart data={Object.entries(tByDept).map(([name, value]) => ({
            label: name, value,
            color: name === 'Engineering' ? 'bg-cyan-400/60' : name === 'HR' ? 'bg-pink-400/60' : name === 'Finance' ? 'bg-violet-400/60' : 'bg-white/20',
          }))} max={Math.max(...Object.values(tByDept), 1)} />
        </ChartCard>

        <ChartCard title="Department Performance (Avg)">
          <BarChart data={deptPerf.map((d) => ({
            label: d.name, value: d.avg * 20,
            color: d.avg >= 4.3 ? 'bg-emerald-400/60' : d.avg >= 3.5 ? 'bg-amber-400/60' : 'bg-rose-400/60',
          }))} max={100} showPct />
        </ChartCard>

        <ChartCard title="Review Completion">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="flex justify-between text-xs text-white/30 mb-1.5">
                <span>Completed ({rComplete})</span><span>Pending ({rPending})</span>
              </div>
              <div className="h-3 rounded-full bg-white/5 overflow-hidden flex">
                <div className="h-full bg-emerald-400/60 rounded-l-full" style={{ width: `${(rComplete / 8) * 100}%` }} />
                <div className="h-full bg-amber-400/40 rounded-r-full" style={{ width: `${(rPending / 8) * 100}%` }} />
              </div>
            </div>
            <div className="text-2xl font-bold text-white">{Math.round((rComplete / 8) * 100)}%</div>
          </div>
        </ChartCard>
      </div>

      <div>
        <h2 className="text-base font-semibold text-white/60 mb-3">Department Breakdown</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-white/25 border-b border-white/5">
                <th className="py-2.5 px-3 font-medium">Department</th>
                <th className="py-2.5 px-3 font-medium">Headcount</th>
                <th className="py-2.5 px-3 font-medium">Active Tasks</th>
                <th className="py-2.5 px-3 font-medium">High Priority</th>
                <th className="py-2.5 px-3 font-medium">Reviews Done</th>
                <th className="py-2.5 px-3 font-medium">Pending</th>
                <th className="py-2.5 px-3 font-medium">Avg Perf</th>
                <th className="py-2.5 px-3 font-medium">Health</th>
              </tr>
            </thead>
            <tbody>
              {deptBreakdown.map((d) => {
                const healthColor = d.avgPerf >= 4.3 ? 'bg-emerald-400/10 text-emerald-300' :
                  d.avgPerf >= 3.5 ? 'bg-amber-400/10 text-amber-300' : 'bg-rose-400/10 text-rose-300';
                const deptColor: Record<string, string> = {
                  Engineering: 'bg-cyan-400/50', Product: 'bg-violet-400/50', Sales: 'bg-amber-400/50',
                  Finance: 'bg-emerald-400/50', HR: 'bg-pink-400/50', Operations: 'bg-blue-400/50',
                  Marketing: 'bg-orange-400/50',
                };
                return (
                  <tr key={d.dept} className="border-b border-white/[0.02] hover:bg-white/[0.01] transition-colors">
                    <td className="py-3 px-3 text-white/60 font-medium">
                      <span className={`inline-block w-2 h-2 rounded-full mr-2 ${deptColor[d.dept] || 'bg-white/20'}`} />
                      {d.dept}
                    </td>
                    <td className="py-3 px-3 text-white/40">{d.headcount}</td>
                    <td className="py-3 px-3 text-white/40">{d.tasks}</td>
                    <td className="py-3 px-3">
                      {d.highPriority > 0 && <span className="text-rose-300/70 font-medium">{d.highPriority}</span>}
                      {d.highPriority === 0 && <span className="text-white/15">—</span>}
                    </td>
                    <td className="py-3 px-3 text-white/40">{d.completed}/{d.completed + d.pending}</td>
                    <td className="py-3 px-3">
                      {d.pending > 0 && <span className="text-amber-300/70 font-medium">{d.pending}</span>}
                      {d.pending === 0 && <span className="text-white/15">—</span>}
                    </td>
                    <td className="py-3 px-3 text-white/40">{d.avgPerf}/5</td>
                    <td className="py-3 px-3">
                      <span className={`text-[10px] px-2 py-0.5 rounded-lg font-medium ${healthColor}`}>
                        {d.avgPerf >= 4.3 ? 'Excellent' : d.avgPerf >= 3.5 ? 'Good' : 'Needs Focus'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="text-xs font-semibold text-white/30 uppercase tracking-[0.1em] mb-4">{title}</h3>
      {children}
    </div>
  );
}

function BarChart({ data, max, showPct }: { data: { label: string; value: number; color: string }[]; max: number; showPct?: boolean }) {
  return (
    <div className="space-y-2.5">
      {data.map((d) => (
        <div key={d.label} className="flex items-center gap-3">
          <span className="text-[11px] text-white/30 w-20 truncate text-right">{d.label}</span>
          <div className="flex-1 h-6 rounded-lg bg-white/5 overflow-hidden">
            <div className={`h-full rounded-lg transition-all duration-700 ${d.color}`} style={{ width: `${Math.min(100, (d.value / max) * 100)}%` }} />
          </div>
          <span className="text-[11px] text-white/40 w-10 text-right tabular-nums">{showPct ? `${Math.round((d.value / 20) * 10) / 10}` : d.value}</span>
        </div>
      ))}
    </div>
  );
}
