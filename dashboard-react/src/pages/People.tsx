import EmployeeDirectory from '../components/EmployeeDirectory';
import OrgChart from '../components/OrgChart';
import { DEPARTMENTS } from '../data/mock-data';
import { useState } from 'react';

export default function People() {
  const [view, setView] = useState<'directory' | 'org'>('directory');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-white">People Directory</h1>
        <div className="flex bg-white/5 rounded-xl p-0.5">
          {(['directory', 'org'] as const).map((v) => (
            <button key={v} onClick={() => setView(v)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                view === v ? 'bg-blue-400/15 text-blue-300 shadow-[0_0_10px_rgba(59,130,246,0.1)]' : 'text-white/30 hover:text-white/50'
              }`}>
              {v === 'directory' ? 'List View' : 'Org Chart'}
            </button>
          ))}
        </div>
      </div>

      {view === 'org' ? (
        <OrgChart />
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {DEPARTMENTS.map((d) => (
              <div key={d.name} className="glass glass-hover rounded-2xl p-4">
                <h3 className="text-xs font-semibold text-white/60">{d.name}</h3>
                <div className="flex items-baseline gap-2 mt-1.5">
                  <span className="text-xl font-bold text-white/80">{d.headcount}</span>
                  <span className="text-[10px] text-white/25">people</span>
                  {d.openRoles > 0 && (
                    <span className="text-[10px] px-2 py-0.5 rounded-lg bg-blue-400/10 text-blue-300 ml-auto font-medium">+{d.openRoles}</span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex-1 h-1 rounded-full bg-white/5">
                    <div className="h-1 rounded-full bg-emerald-400/40" style={{ width: `${(d.avgPerf / 5) * 100}%` }} />
                  </div>
                  <span className="text-[10px] text-white/25">{d.avgPerf}</span>
                </div>
              </div>
            ))}
          </div>
          <EmployeeDirectory />
        </>
      )}
    </div>
  );
}
