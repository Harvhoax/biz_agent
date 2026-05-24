import { useEffect, memo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { checkHealth } from '../api/gateway';

export default memo(function StatusBar() {
  const serverLatency = useAppStore((s) => s.serverLatency);
  const setServerLatency = useAppStore((s) => s.setServerLatency);
  const lastQueryTime = useAppStore((s) => s.lastQueryTime);
  const domainStatuses = useAppStore((s) => s.domainStatuses);
  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed);
  const activeCount = domainStatuses.filter((d) => d.status === 'processing').length;
  const hasWarning = domainStatuses.some((d) => d.status === 'warning' || d.status === 'critical');

  useEffect(() => {
    const check = async () => {
      const start = Date.now();
      const ok = await checkHealth();
      setServerLatency(ok ? Date.now() - start : -1);
    };
    check();
    const i = setInterval(check, 30000);
    check();
    return () => clearInterval(i);
  }, [setServerLatency]);

  return (
    <div className={`glass-topbar sticky top-0 z-30 transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-[68px]' : 'lg:ml-64'}`}>
      <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center gap-5 text-[11px]">
        <div className="flex items-center gap-2.5">
          <span className={`w-2 h-2 rounded-full ${serverLatency >= 0 ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)] animate-pulse' : 'bg-red-400'}`} />
          <span className="text-white/50 font-medium">BizAgent</span>
          <span className={`font-semibold ${serverLatency >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
            {serverLatency >= 0 ? 'Online' : 'Offline'}
          </span>
        </div>
        <span className="w-px h-3 bg-white/10" />
        <span className="text-white/30">Latency <span className="text-white/60 font-medium ml-1">{serverLatency >= 0 ? `${serverLatency}ms` : '--'}</span></span>
        <span className="w-px h-3 bg-white/10" />
        <span className="text-white/30">Active <span className={activeCount > 0 ? 'text-cyan-300 font-medium ml-1' : 'text-white/50 font-medium ml-1'}>{activeCount}</span></span>
        {lastQueryTime && (
          <>
            <span className="w-px h-3 bg-white/10" />
            <span className="text-white/30">Last Query <span className="text-white/60 font-medium ml-1">{lastQueryTime}</span></span>
          </>
        )}
        <div className="flex-1" />
        {hasWarning && (
          <span className="px-2.5 py-1 rounded-lg bg-amber-400/10 text-amber-300 text-[10px] font-semibold border border-amber-400/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]">
            Warnings Active
          </span>
        )}
        <div className="hidden sm:flex items-center gap-2">
          {(['ops', 'finance', 'sales', 'hr'] as const).map((d) => {
            const ds = domainStatuses.find((s) => s.domain === d);
            const c: Record<string, string> = {
              idle: 'bg-white/20', processing: 'bg-blue-400 shadow-[0_0_6px_rgba(96,165,250,0.6)] animate-pulse',
              ok: 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.4)]',
              warning: 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.4)]',
              critical: 'bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.5)]',
            };
            return <span key={d} className={`w-2 h-2 rounded-full transition-all duration-300 ${c[ds?.status || 'idle']}`} title={`${d}: ${ds?.status}`} />;
          })}
        </div>
      </div>
    </div>
  );
});
