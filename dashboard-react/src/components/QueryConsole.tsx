import { useState, useRef } from 'react';
import { SCENARIOS } from '../data/mock-data';

const domainColors: Record<string, string> = {
  ops: 'border-cyan-400/20 bg-cyan-400/5 text-cyan-300 hover:border-cyan-400/40 hover:bg-cyan-400/10',
  finance: 'border-violet-400/20 bg-violet-400/5 text-violet-300 hover:border-violet-400/40 hover:bg-violet-400/10',
  sales: 'border-amber-400/20 bg-amber-400/5 text-amber-300 hover:border-amber-400/40 hover:bg-amber-400/10',
  hr: 'border-pink-400/20 bg-pink-400/5 text-pink-300 hover:border-pink-400/40 hover:bg-pink-400/10',
};

interface Props {
  onSend: (msg: string) => void;
  busy: boolean;
}

export default function QueryConsole({ onSend, busy }: Props) {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    const msg = input.trim();
    if (!msg || busy) return;
    onSend(msg);
    setInput('');
  };

  return (
    <div className={`glass rounded-2xl p-5 transition-all duration-500 ${busy ? 'shadow-[0_0_30px_rgba(59,130,246,0.08)]' : ''}`}>
      <h3 className="text-sm font-semibold text-white/80 mb-4 flex items-center gap-2">
        <svg className="w-4 h-4 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
        </svg>
        Ask BizAgent
        {busy && <span className="ml-auto text-[10px] px-2.5 py-0.5 rounded-lg bg-blue-400/10 text-blue-300 border border-blue-400/20 animate-pulse font-medium">processing</span>}
      </h3>

      <div className="flex gap-2 mb-4">
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask anything about your business..."
          disabled={busy}
          className="flex-1 px-4 py-3 bg-black/30 border border-white/10 rounded-xl text-sm text-white/80 placeholder-white/25 outline-none focus:border-blue-400/40 focus:shadow-[0_0_20px_rgba(59,130,246,0.08)] transition-all disabled:opacity-40"
        />
        <button
          onClick={handleSend}
          disabled={busy || !input.trim()}
          className="px-5 py-3 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/20 text-blue-300 font-semibold text-sm transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:shadow-[0_0_20px_rgba(59,130,246,0.15)]"
        >
          {busy ? (
            <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" /></svg>
          )}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SCENARIOS.slice(0, 6).map((s) => (
          <button
            key={s.label}
            onClick={() => onSend(s.q)}
            disabled={busy}
            className={`text-[10px] px-2.5 py-1.5 rounded-xl border font-medium transition-all duration-200 disabled:opacity-30 backdrop-blur-sm ${domainColors[s.domain]}`}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
