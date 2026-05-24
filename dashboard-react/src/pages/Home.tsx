import DomainCards from '../components/DomainCards';
import { useAppStore } from '../store/useAppStore';
import { useEffect, useState } from 'react';
import { db, seedDB } from '../db/local-db';
import type { QueryHistoryItem } from '../types';
import { SCENARIOS } from '../data/mock-data';

export default function Home() {
  const [history, setHistory] = useState<QueryHistoryItem[]>([]);
  const setView = useAppStore((s) => s.setView);

  useEffect(() => {
    seedDB().then(() => db.queryHistory.orderBy('timestamp').reverse().limit(5).toArray().then((rows) => {
      setHistory(rows.map((r) => ({
        id: r.id, query: r.query, intent: r.intent,
        domains: r.domains as any[], priority: r.priority as any,
        response: r.response, timestamp: r.timestamp, threadId: r.threadId,
      })));
    }));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Command Center</h1>
        <p className="text-sm text-white/30 mt-1">Real-time multi-domain AI orchestration</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <HeroStat value="12" label="Employees" sub="7 departments" color="text-cyan-300" />
        <HeroStat value="8" label="Active Tasks" sub="3 high priority" color="text-amber-300" />
        <HeroStat value="6" label="Open Roles" sub="5 depts hiring" color="text-emerald-300" />
        <HeroStat value="7" label="Alerts" sub="2 critical" color="text-rose-300" />
      </div>

      <DomainCards />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass rounded-2xl p-5 glass-hover">
          <h3 className="text-xs font-semibold text-white/40 uppercase tracking-[0.1em] mb-4">Quick Actions</h3>
          <div className="space-y-2">
            {SCENARIOS.slice(0, 6).map((s, i) => (
              <button key={i} onClick={() => setView('query')}
                className="w-full text-left px-4 py-2.5 rounded-xl bg-white/[0.02] border border-white/5 text-xs text-white/60 hover:text-white/90 hover:border-blue-400/20 hover:bg-blue-400/5 transition-all duration-200 group">
                <span className="text-white/20 group-hover:text-white/40 mr-2">{i + 1}.</span>
                {s.label}
                <span className="float-right text-white/20 text-[10px] group-hover:text-white/40">{s.domain}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="glass rounded-2xl p-5 glass-hover">
          <h3 className="text-xs font-semibold text-white/40 uppercase tracking-[0.1em] mb-4">Recent Activity</h3>
          {history.length > 0 ? (
            <div className="space-y-3">
              {history.slice(0, 8).map((h, i) => (
                <div key={i} className="flex items-start gap-3 text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0 shadow-[0_0_4px_rgba(34,211,238,0.5)]" />
                  <div className="min-w-0 flex-1">
                    <span className="text-white/70">{h.intent}</span>
                    <div className="flex gap-1 mt-0.5">
                      {h.domains.map((d) => (
                        <span key={d} className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-white/30">{d}</span>
                      ))}
                    </div>
                  </div>
                  <span className="text-white/20 shrink-0">{formatTime(h.timestamp)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {['Inventory check — 18 SKUs below reorder', 'Finance flagged duplicate TechParts invoice', '3 Q2 reviews pending, due Jun 15', 'Ananya Rao on leave — Task blocked', 'Sales pipeline: 3 stale deals'].map((a, i) => (
                <div key={i} className="flex items-start gap-3 text-[11px] text-white/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400/40 mt-1.5 shrink-0" />
                  {a}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function HeroStat({ value, label, sub, color }: { value: string; label: string; sub: string; color: string }) {
  return (
    <div className="glass glass-hover rounded-2xl p-4">
      <div className={`text-3xl font-bold ${color}`}>{value}</div>
      <div className="text-xs text-white/50 mt-1.5">{label}</div>
      <div className="text-[10px] text-white/20 mt-0.5">{sub}</div>
    </div>
  );
}

function formatTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}
