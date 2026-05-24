import { useAppStore } from '../store/useAppStore';
import type { ViewTab } from '../types';

const tabs: { id: ViewTab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0a1 1 0 01-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 01-1 1' },
  { id: 'graph', label: 'Graph', icon: 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15' },
  { id: 'query', label: 'AI Query', icon: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z' },
  { id: 'tasks', label: 'Tasks', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
  { id: 'timeline', label: 'Timeline', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
  { id: 'people', label: 'People', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
  { id: 'analytics', label: 'Analytics', icon: 'M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z' },
  { id: 'alerts', label: 'Alerts', icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9' },
];

export default function Sidebar() {
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen);
  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed);
  const setSidebarCollapsed = useAppStore((s) => s.setSidebarCollapsed);
  const serverLatency = useAppStore((s) => s.serverLatency);

  return (
    <>
      <button
        className="fixed top-4 left-4 z-50 lg:hidden glass p-2.5 rounded-xl text-white/70 backdrop-blur-xl"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>

      <aside className={`glass-sidebar fixed inset-y-0 left-0 z-40 flex flex-col transition-all duration-300 ${
        sidebarCollapsed ? 'w-[68px]' : 'w-64'
      } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>

        <div className={`flex items-center border-b border-white/5 ${sidebarCollapsed ? 'justify-center p-4' : 'justify-between p-5'}`}>
          {!sidebarCollapsed && (
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">BizAgent</span>
              </h1>
              <p className="text-[10px] text-white/30 mt-0.5 uppercase tracking-[0.15em]">Business AI v0.3</p>
            </div>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className={`text-white/30 hover:text-white/70 transition-all rounded-lg hover:bg-white/5 p-1.5 ${sidebarCollapsed ? '' : ''}`}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
            )}
          </button>
        </div>

        <nav className={`flex-1 overflow-y-auto ${sidebarCollapsed ? 'px-2 py-3' : 'p-3'} space-y-1`}>
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => { setView(t.id); }}
              title={sidebarCollapsed ? t.label : undefined}
              className={`flex items-center rounded-xl text-sm font-medium transition-all duration-200 ${
                sidebarCollapsed ? 'justify-center w-12 h-12 mx-auto' : 'w-full gap-3 px-3 py-2.5'
              } ${
                view === t.id
                  ? 'bg-blue-500/10 text-blue-300 border border-blue-400/20 shadow-[0_0_15px_rgba(59,130,246,0.1)]'
                  : 'text-white/40 hover:text-white/80 hover:bg-white/[0.03]'
              }`}
            >
              <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d={t.icon} />
              </svg>
              {!sidebarCollapsed && <span>{t.label}</span>}
            </button>
          ))}
        </nav>

        <div className={`border-t border-white/5 ${sidebarCollapsed ? 'p-3 flex flex-col items-center gap-3' : 'p-4 space-y-3'}`}>
          {!sidebarCollapsed && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-white/30 uppercase tracking-[0.05em]">Approvals</span>
                <span className="px-1.5 py-0.5 rounded bg-amber-400/10 text-amber-300 font-medium">0 pending</span>
              </div>
              <p className="text-[10px] text-white/15 leading-relaxed">No pending approvals. Payments, emails, and offer letters queued here.</p>
            </div>
          )}

          <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between pt-2 border-t border-white/5'}`}>
            {!sidebarCollapsed && (
              <div className="flex items-center gap-2">
                <kbd className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-white/15 border border-white/5">cmd+k</kbd>
                <span className="text-[10px] text-white/20">Search</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${serverLatency >= 0 ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)] animate-pulse' : 'bg-red-400'}`} title={`${serverLatency >= 0 ? serverLatency + 'ms' : 'Offline'}`} />
              {!sidebarCollapsed && <span className="text-xs text-white/20">{serverLatency >= 0 ? `${serverLatency}ms` : 'Offline'}</span>}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
