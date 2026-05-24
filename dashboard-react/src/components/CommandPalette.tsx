import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { EMPLOYEES, TASKS } from '../data/mock-data';

interface SearchResult {
  type: 'employee' | 'task' | 'alert' | 'page' | 'history';
  title: string;
  subtitle: string;
  action: () => void;
  dept?: string;
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selIdx, setSelIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const setView = useAppStore((s) => s.setView);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  useEffect(() => { if (open) { setQuery(''); setSelIdx(0); setTimeout(() => inputRef.current?.focus(), 50); } }, [open]);

  const results: SearchResult[] = [];
  const q = query.toLowerCase();

  if (q) {
    EMPLOYEES.filter((e) =>
      e.name.toLowerCase().includes(q) || e.role.toLowerCase().includes(q) || e.dept.toLowerCase().includes(q)
    ).slice(0, 4).forEach((e) => {
      results.push({
        type: 'employee', title: e.name, subtitle: `${e.role} · ${e.dept}`, dept: e.dept,
        action: () => { setView('people'); setOpen(false); },
      });
    });

    TASKS.filter((t) =>
      t.title.toLowerCase().includes(q) || t.assignee.toLowerCase().includes(q)
    ).slice(0, 4).forEach((t) => {
      results.push({
        type: 'task', title: t.title, subtitle: `${t.assignee} · Due ${t.due} · ${t.status}`, dept: t.dept,
        action: () => { setView('tasks'); setOpen(false); },
      });
    });
  }

  const pages = [
    { title: 'Home', subtitle: 'Command center', action: () => setView('home') },
    { title: 'Graph', subtitle: 'Agent operations network', action: () => setView('graph') },
    { title: 'AI Query', subtitle: 'Ask BizAgent', action: () => setView('query') },
    { title: 'Task Board', subtitle: 'Kanban task manager', action: () => setView('tasks') },
    { title: 'People', subtitle: 'Employee directory + org chart', action: () => setView('people') },
    { title: 'Analytics', subtitle: 'Charts and reports', action: () => setView('analytics') },
    { title: 'Alerts', subtitle: 'Alert inbox', action: () => setView('alerts') },
  ];

  if (!q || query.length < 2) {
    pages.forEach((p) => {
      results.push({ type: 'page', title: p.title, subtitle: p.subtitle, action: p.action });
    });
  } else {
    pages.filter((p) => p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q))
      .forEach((p) => {
        results.push({ type: 'page', title: p.title, subtitle: p.subtitle, action: p.action });
      });
  }

  if (!open) return null;

  const deptColors: Record<string, string> = {
    Engineering: 'bg-cyan-400/20 text-cyan-300', Product: 'bg-violet-400/20 text-violet-300',
    Sales: 'bg-amber-400/20 text-amber-300', Finance: 'bg-emerald-400/20 text-emerald-300',
    HR: 'bg-pink-400/20 text-pink-300', Operations: 'bg-blue-400/20 text-blue-300',
    Marketing: 'bg-orange-400/20 text-orange-300',
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]" onClick={() => setOpen(false)}>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative z-10 w-full max-w-lg glass rounded-2xl border border-white/10 shadow-[0_16px_64px_rgba(0,0,0,0.6)] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5">
          <svg className="w-4 h-4 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          <input ref={inputRef} value={query} onChange={(e) => { setQuery(e.target.value); setSelIdx(0); }}
            placeholder="Search employees, tasks, pages..." autoFocus
            className="flex-1 bg-transparent text-sm text-white/80 placeholder-white/25 outline-none" />
          <kbd className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 text-white/20 border border-white/5">ESC</kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="text-center py-8 text-white/20 text-xs">No results found</div>
          ) : (
            results.map((r, i) => (
              <button key={i} onClick={() => { r.action(); setOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs transition-all duration-100 ${
                  i === selIdx ? 'bg-blue-500/10 border border-blue-400/20' : 'hover:bg-white/[0.03]'
                }`}>
                <span className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold bg-white/5 text-white/30">
                  {r.type === 'employee' ? '\u{1F464}' : r.type === 'task' ? '\u{1F4CB}' : r.type === 'page' ? '\u{1F4C4}' : '\u{1F514}'}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-white/70 font-medium truncate">{r.title}</div>
                  <div className="text-white/30 text-[10px] truncate">{r.subtitle}</div>
                </div>
                {r.dept && deptColors[r.dept] && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-medium ${deptColors[r.dept]}`}>{r.dept}</span>
                )}
                <span className="text-[9px] text-white/15">{r.type}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
