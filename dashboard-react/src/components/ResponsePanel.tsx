import { useAppStore } from '../store/useAppStore';

const domainColors: Record<string, string> = {
  ops: 'bg-cyan-400/10 text-cyan-300 border-cyan-400/20',
  finance: 'bg-violet-400/10 text-violet-300 border-violet-400/20',
  sales: 'bg-amber-400/10 text-amber-300 border-amber-400/20',
  hr: 'bg-pink-400/10 text-pink-300 border-pink-400/20',
};

const priorityStyles: Record<string, string> = {
  low: 'bg-white/5 text-white/40 border-white/10',
  medium: 'bg-blue-400/10 text-blue-300 border-blue-400/20',
  high: 'bg-amber-400/10 text-amber-300 border-amber-400/20',
  critical: 'bg-red-400/10 text-red-300 border-red-400/20 shadow-[0_0_10px_rgba(248,113,113,0.1)]',
};

function renderContent(text: string): string {
  return text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
    .replace(/\n#### (.+)/g, '\n<h4 class="text-sm font-semibold text-cyan-300 mt-4 mb-1">$1</h4>')
    .replace(/\n### (.+)/g, '\n<h3 class="text-base font-semibold text-cyan-300 mt-4 mb-1">$1</h3>')
    .replace(/\n## (.+)/g, '\n<h2 class="text-lg font-bold bg-gradient-to-r from-cyan-300 to-blue-300 bg-clip-text text-transparent mt-5 mb-2">$1</h2>')
    .replace(/\n- (.*?)(?=\n|$)/g, '\n<li class="ml-4 list-disc text-white/60">$1</li>')
    .replace(/\n\d+\. (.+)/g, '\n<li class="ml-4 list-decimal text-white/60">$1</li>')
    .replace(/\n/g, '<br/>');
}

export default function ResponsePanel() {
  const result = useAppStore((s) => s.lastResult);
  const busy = useAppStore((s) => s.queryBusy);

  if (!result && !busy) return null;

  return (
    <div className={`glass rounded-2xl p-5 transition-all duration-500 ${busy && !result ? 'opacity-50' : ''} ${result ? 'shadow-[0_0_25px_rgba(59,130,246,0.05)]' : ''}`}>
      {result ? (
        <>
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <span className="text-xs font-semibold text-cyan-300 truncate max-w-[55%]">{result.intent}</span>
            <div className="flex items-center gap-2">
              {result.activeDomains.map((d) => (
                <span key={d} className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${domainColors[d]}`}>
                  {d.toUpperCase()}
                </span>
              ))}
              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${priorityStyles[result.priority]}`}>
                {result.priority}
              </span>
            </div>
          </div>

          <div
            className="text-sm leading-relaxed space-y-1 max-h-[60vh] overflow-y-auto pr-1 text-white/60"
            dangerouslySetInnerHTML={{ __html: renderContent(result.finalResponse) }}
          />

          {result.error && (
            <div className="mt-3 p-3 rounded-xl bg-red-400/5 border border-red-400/20 text-red-300 text-xs">{result.error}</div>
          )}
        </>
      ) : (
        <div className="flex items-center gap-3 py-6">
          <svg className="w-5 h-5 text-cyan-400 animate-spin" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
          <span className="text-sm text-white/40">Agents analyzing your request across domains...</span>
        </div>
      )}
    </div>
  );
}
