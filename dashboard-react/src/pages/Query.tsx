import { useCallback, useRef, useEffect, useState } from 'react';
import DomainCards from '../components/DomainCards';
import QueryConsole from '../components/QueryConsole';
import ResponsePanel from '../components/ResponsePanel';
import { useAppStore } from '../store/useAppStore';
import { db, seedDB, addQueryHistory } from '../db/local-db';
import * as api from '../api/gateway';
import type { WSMessage, QueryHistoryItem } from '../types';

const domainNodeMap: Record<string, string> = {
  ops_node: 'ops', finance_node: 'finance', sales_node: 'sales', hr_node: 'hr',
};

export default function Query() {
  const setDomainStatus = useAppStore((s) => s.setDomainStatus);
  const resetAllStatuses = useAppStore((s) => s.resetAllStatuses);
  const setQueryBusy = useAppStore((s) => s.setQueryBusy);
  const setLastResult = useAppStore((s) => s.setLastResult);
  const setThreadId = useAppStore((s) => s.setThreadId);
  const setLastQueryTime = useAppStore((s) => s.setLastQueryTime);
  const setActiveQueries = useAppStore((s) => s.setActiveQueries);
  const busy = useAppStore((s) => s.queryBusy);
  const wsRef = useRef<WebSocket | null>(null);
  const [history, setHistory] = useState<QueryHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const loadHistory = useCallback(async () => {
    await seedDB();
    const rows = await db.queryHistory.orderBy('timestamp').reverse().limit(20).toArray();
    setHistory(rows.map((r) => ({
      id: r.id, query: r.query, intent: r.intent,
      domains: r.domains as any[], priority: r.priority as any,
      response: r.response, timestamp: r.timestamp, threadId: r.threadId,
    })));
  }, []);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  const handleSend = useCallback(async (message: string) => {
    resetAllStatuses();
    setQueryBusy(true);
    setLastResult(null);
    setActiveQueries(1);
    if (wsRef.current) { wsRef.current.close(); wsRef.current = null; }

    const ts = Date.now();
    const safeMsg = message.slice(0, 200);

    try {
      const data = await api.submitQuery(message);
      setThreadId(data.threadId);

      if (data.activeDomains) {
        data.activeDomains.forEach((d: string) => {
          const short = d === 'Finance' ? 'finance' : d.toLowerCase();
          if (domainNodeMap[`${short}_node`] || ['ops', 'finance', 'sales', 'hr'].includes(short)) {
            setDomainStatus(short as any, 'processing');
          }
        });
      }

      const ws = api.connectWebSocket(data.threadId, (msg: WSMessage) => {
        if (msg.type === 'node_start' && msg.node && domainNodeMap[msg.node]) {
          setDomainStatus(domainNodeMap[msg.node] as any, 'processing');
        }
        if (msg.type === 'node_end' && msg.node && domainNodeMap[msg.node]) {
          setDomainStatus(domainNodeMap[msg.node] as any, 'ok');
        }
        if (msg.type === 'graph_complete') {
          fetchSessionAndSave(data.threadId, safeMsg, ts);
        }
      });
      wsRef.current = ws;

      const domainCount = data.activeDomains?.length || 1;
      const delay = 800 + domainCount * 600;
      await new Promise((r) => setTimeout(r, delay));
      await fetchSessionAndSave(data.threadId, safeMsg, ts);

    } catch (e: any) {
      setLastResult({
        threadId: '', sessionId: '', intent: 'Error',
        activeDomains: [], priority: 'low',
        finalResponse: '', error: e.message, alertsCount: 0, hitlQueueCount: 0,
      });
    } finally {
      setQueryBusy(false);
      setActiveQueries(0);
    }

    async function fetchSessionAndSave(tid: string, msg: string, timestamp: number) {
      try {
        const session = await api.getSession(tid);
        const result = {
          threadId: tid, sessionId: tid,
          intent: session.intent || 'Analysis',
          activeDomains: (session.activeDomains || []) as any[],
          priority: (session.priority || 'low') as any,
          finalResponse: session.finalResponse || '',
          error: session.error || null,
          alertsCount: session.alertsCount || 0, hitlQueueCount: session.hitlQueueCount || 0,
        };
        setLastResult(result);

        await addQueryHistory({
          id: tid, query: msg, intent: result.intent,
          domains: result.activeDomains, priority: result.priority,
          response: result.finalResponse.slice(0, 500), timestamp, threadId: tid,
        });
        setLastQueryTime(new Date().toLocaleTimeString());
        if (result.activeDomains) {
          result.activeDomains.forEach((d: any) => {
            if (['ops', 'finance', 'sales', 'hr'].includes(d)) setDomainStatus(d, 'ok');
          });
        }
        loadHistory();
      } catch {}
    }
  }, [setDomainStatus, resetAllStatuses, setQueryBusy, setLastResult, setThreadId, setActiveQueries, setLastQueryTime, loadHistory]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Query Console</h1>
          <p className="text-sm text-white/30 mt-1">Ask BizAgent anything about operations, finance, sales, or HR</p>
        </div>
        <button onClick={() => setShowHistory(!showHistory)}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all duration-200 ${
            showHistory
              ? 'bg-blue-400/10 text-blue-300 border-blue-400/20 shadow-[0_0_15px_rgba(59,130,246,0.1)]'
              : 'bg-white/5 text-white/40 border-white/10 hover:text-white/60 hover:border-white/15'
          }`}>
          {showHistory ? 'Hide History' : `History (${history.length})`}
        </button>
      </div>

      <div className={`grid ${showHistory ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'} gap-4`}>
        <div className={showHistory ? 'lg:col-span-2 space-y-6' : 'space-y-6'}>
          <DomainCards />
          <QueryConsole onSend={handleSend} busy={busy} />
          <ResponsePanel />
        </div>

        {showHistory && (
          <div className="space-y-2 lg:pl-2">
            <div className="glass rounded-2xl p-4 max-h-[80vh] overflow-y-auto">
              <h3 className="text-xs font-semibold text-white/30 uppercase tracking-[0.1em] mb-3">Query History</h3>
              {history.length === 0 ? (
                <p className="text-xs text-white/20 py-4 text-center">No queries yet</p>
              ) : (
                <div className="space-y-2">
                  {history.map((h) => (
                    <button key={h.id} onClick={() => handleSend(h.query)}
                      className="w-full text-left p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-blue-400/15 hover:bg-blue-400/[0.03] transition-all text-[11px]">
                      <div className="text-white/60 truncate font-medium">{h.intent}</div>
                      <div className="flex items-center gap-1 mt-1.5">
                        {h.domains.map((d) => (
                          <span key={d} className="text-[9px] px-1.5 py-0.5 rounded-lg bg-white/5 text-white/30">{d}</span>
                        ))}
                        <span className="text-[9px] text-white/15 ml-auto">{formatTime(h.timestamp)}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function formatTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}
