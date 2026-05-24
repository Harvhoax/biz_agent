import { useEffect, useState } from 'react';
import { db, seedDB, markAlertRead, dismissAlert } from '../db/local-db';
import type { Alert } from '../types';

const severityColors: Record<string, string> = {
  critical: 'bg-rose-400/10 border-rose-400/20 text-rose-300',
  high: 'bg-amber-400/10 border-amber-400/20 text-amber-300',
  warning: 'bg-amber-400/10 border-amber-400/20 text-amber-300',
  low: 'bg-white/5 border-white/10 text-white/30',
};

const domainColors: Record<string, string> = {
  ops: 'border-cyan-400/10', finance: 'border-violet-400/10', sales: 'border-amber-400/10', hr: 'border-pink-400/10',
};

export default function Alerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [filter, setFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');

  const loadAlerts = async () => {
    await seedDB();
    const raw = await db.alerts.orderBy('timestamp').reverse().toArray();
    setAlerts(raw.map((a) => ({
      id: a.id, title: a.title, description: a.description,
      domain: a.domain as Alert['domain'], severity: a.severity as Alert['severity'],
      read: !!a.read, timestamp: a.timestamp, source: a.source,
    })));
  };

  useEffect(() => { loadAlerts(); }, []);

  const handleMarkRead = async (id: string) => {
    await markAlertRead(id);
    setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, read: true } : a));
  };

  const handleDismiss = async (id: string) => {
    await dismissAlert(id);
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const filtered = alerts.filter((a) => {
    return (!filter || a.domain === filter) && (!severityFilter || a.severity === severityFilter);
  });

  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Alerts</h1>
          <p className="text-sm text-white/30 mt-1">{alerts.length} alerts · {unreadCount} unread</p>
        </div>
        <div className="flex gap-2">
          <select value={filter} onChange={(e) => setFilter(e.target.value)}
            className="px-3.5 py-2 bg-black/30 border border-white/10 rounded-xl text-xs text-white/50 outline-none focus:border-blue-400/30 transition-all">
            <option value="">All Domains</option>
            <option value="ops">Operations</option><option value="finance">Finance</option>
            <option value="sales">Sales</option><option value="hr">HR</option>
          </select>
          <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3.5 py-2 bg-black/30 border border-white/10 rounded-xl text-xs text-white/50 outline-none focus:border-blue-400/30 transition-all">
            <option value="">All Severity</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
          </select>
        </div>
      </div>

      <div className="space-y-2">
        {filtered.map((a) => (
          <div key={a.id}
            className={`glass glass-hover rounded-2xl p-4 transition-all ${a.read ? 'opacity-50' : ''}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 shadow-[0_0_8px_rgba(248,113,113,0.5)] ${a.severity === 'critical' ? 'bg-rose-400' : 'bg-amber-400'}`} />
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <h3 className="text-sm font-semibold text-white/80">{a.title}</h3>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full border font-semibold ${severityColors[a.severity]}`}>{a.severity}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-white/30">{a.domain.toUpperCase()}</span>
                  </div>
                  <p className="text-xs text-white/40">{a.description}</p>
                  <div className="flex items-center gap-3 mt-2.5 text-[10px] text-white/20">
                    <span>{a.source}</span><span>{formatTime(a.timestamp)}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                {!a.read && (
                  <button onClick={() => handleMarkRead(a.id)}
                    className="px-3 py-1.5 rounded-lg text-[10px] font-medium bg-white/5 text-white/40 hover:text-white/70 hover:bg-white/10 border border-white/5 hover:border-white/10 transition-all">
                    Mark Read
                  </button>
                )}
                <button onClick={() => handleDismiss(a.id)}
                  className="px-3 py-1.5 rounded-lg text-[10px] font-medium bg-white/5 text-white/20 hover:text-rose-300 hover:bg-rose-400/5 border border-white/5 transition-all">
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-16 text-white/20 text-sm">No alerts to show</div>
        )}
      </div>
    </div>
  );
}

function formatTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}
