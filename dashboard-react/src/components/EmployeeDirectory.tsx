import { useEffect, useState, memo } from 'react';
import { db, seedDB } from '../db/local-db';
import type { Employee } from '../types';

export default memo(function EmployeeDirectory() {
  const [emps, setEmps] = useState<Employee[]>([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  useEffect(() => { seedDB().then(() => db.employees.toArray().then(setEmps)); }, []);

  const departments = [...new Set(emps.map((e) => e.dept))].sort();

  const filtered = emps.filter((e) => {
    const s = search.toLowerCase();
    const m = !s || e.name.toLowerCase().includes(s) || e.role.toLowerCase().includes(s) || e.dept.toLowerCase().includes(s);
    return m && (!deptFilter || e.dept === deptFilter);
  });

  const perfColor = (p: number) => (p >= 4.3 ? 'text-emerald-300' : p >= 3.5 ? 'text-amber-300' : 'text-rose-300');
  const perfBg = (p: number) => (p >= 4.3 ? 'bg-emerald-400/10' : p >= 3.5 ? 'bg-amber-400/10' : 'bg-rose-400/10');

  return (
    <div>
      <div className="flex gap-3 mb-4 flex-wrap">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search employees..."
          className="flex-1 min-w-[200px] px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-sm text-white/70 placeholder-white/25 outline-none focus:border-blue-400/30 focus:shadow-[0_0_15px_rgba(59,130,246,0.06)] transition-all"
        />
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-4 py-2.5 bg-black/30 border border-white/10 rounded-xl text-sm text-white/60 outline-none focus:border-blue-400/30 transition-all"
        >
          <option value="">All Departments</option>
          {departments.map((d) => <option key={d} value={d} className="bg-[#0a0a1e] text-white">{d}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {filtered.map((e) => (
          <div key={e.id} className="glass glass-hover rounded-2xl p-4 group">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-white/80">{e.name}</h3>
                <p className="text-xs text-cyan-300/70">{e.role}</p>
              </div>
              <div className={`text-xs font-bold px-2 py-1 rounded-xl ${perfBg(e.perf)} ${perfColor(e.perf)}`}>
                {e.perf}/5
              </div>
            </div>
            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between"><span className="text-white/25">Dept</span><span className="text-white/50">{e.dept}</span></div>
              <div className="flex justify-between"><span className="text-white/25">Manager</span><span className="text-white/50">{e.manager}</span></div>
              <div className="flex justify-between"><span className="text-white/25">Band</span><span className="text-white/50">{e.band}</span></div>
            </div>
            <div className="flex flex-wrap gap-1 mt-3">
              {e.skills.slice(0, 3).map((s) => (
                <span key={s} className="text-[9px] px-1.5 py-0.5 rounded-lg bg-white/5 text-white/30">{s}</span>
              ))}
            </div>
            {e.status === 'on_leave' && (
              <div className="mt-2 text-[10px] px-2 py-0.5 rounded-full bg-pink-400/10 text-pink-300 border border-pink-400/20 inline-block font-medium">On Leave</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
});
