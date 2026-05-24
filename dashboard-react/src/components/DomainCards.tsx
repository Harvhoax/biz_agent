import { memo } from 'react';
import { useAppStore } from '../store/useAppStore';
import type { Domain, DomainStatus } from '../types';

const config: Record<Domain, { label: string; subtitle: string; emoji: string; color: string; glow: string; border: string }> = {
  ops: { label: 'Operations', subtitle: 'Inventory & Logistics', emoji: '\u{1F4E6}', color: '#06b6d4', glow: 'shadow-[0_0_20px_rgba(6,182,212,0.08)]', border: 'border-cyan-400/10' },
  finance: { label: 'Finance', subtitle: 'Invoices & Payments', emoji: '\u{1F4B0}', color: '#8b5cf6', glow: 'shadow-[0_0_20px_rgba(139,92,246,0.08)]', border: 'border-violet-400/10' },
  sales: { label: 'Sales', subtitle: 'Pipeline & Leads', emoji: '\u{1F4C8}', color: '#f59e0b', glow: 'shadow-[0_0_20px_rgba(245,158,11,0.08)]', border: 'border-amber-400/10' },
  hr: { label: 'People & HR', subtitle: 'Reviews & Hiring', emoji: '\u{1F465}', color: '#ec4899', glow: 'shadow-[0_0_20px_rgba(236,72,153,0.08)]', border: 'border-pink-400/10' },
};

const statusStyles: Record<string, string> = {
  idle: 'bg-white/5 text-white/30 border-white/5',
  processing: 'bg-blue-400/10 text-blue-300 border-blue-400/20 animate-pulse shadow-[0_0_10px_rgba(96,165,250,0.15)]',
  ok: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/20',
  warning: 'bg-amber-400/10 text-amber-300 border-amber-400/20',
  critical: 'bg-red-400/10 text-red-300 border-red-400/20 shadow-[0_0_10px_rgba(248,113,113,0.15)]',
  error: 'bg-red-400/10 text-red-300 border-red-400/20',
};

export default memo(function DomainCards() {
  const statuses = useAppStore((s) => s.domainStatuses);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {statuses.map((ds) => {
        const c = config[ds.domain];
        const processing = ds.status === 'processing';
        return (
          <div
            key={ds.domain}
            className={`glass glass-hover rounded-2xl p-4 transition-all duration-300 ${c.glow} ${processing ? 'border-blue-400/20 shadow-[0_0_25px_rgba(59,130,246,0.1)]' : ''}`}
          >
            <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl opacity-80" style={{ background: `linear-gradient(90deg,${c.color},${c.color}40)` }} />
            <div className="flex items-center justify-between mb-3">
              <span className="text-xl">{c.emoji}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold backdrop-blur-sm ${statusStyles[ds.status]}`}>
                {ds.status}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-white/90">{c.label}</h3>
            <p className="text-[11px] text-white/30 mt-0.5">{c.subtitle}</p>
          </div>
        );
      })}
    </div>
  );
});
