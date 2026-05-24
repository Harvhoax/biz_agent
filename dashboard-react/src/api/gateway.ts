import type { QueryResult } from '../types';
import { useAppStore } from '../store/useAppStore';

const GATEWAY = () => useAppStore.getState().gatewayUrl;

let token: string | null = null;

async function ensureToken(): Promise<string | null> {
  if (token) return token;
  try {
    const r = await fetch(`${GATEWAY()}/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: 'demo-key', user_id: 'demo_user', roles: ['user'] }),
    });
    if (!r.ok) return null;
    token = (await r.json()).access_token;
    return token;
  } catch { return null; }
}

function getHeaders(): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

export async function submitQuery(message: string): Promise<{ threadId: string; sessionId: string; intent: string; activeDomains: string[]; priority: string }> {
  await ensureToken();
  const r = await fetch(`${GATEWAY()}/query`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ user_id: 'demo_user', message }),
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || `HTTP ${r.status}`);
  return r.json();
}

export async function getSession(threadId: string): Promise<QueryResult> {
  const r = await fetch(`${GATEWAY()}/session/${threadId}`, { headers: getHeaders() });
  if (!r.ok) throw new Error('Session not found');
  return r.json();
}

export function connectWebSocket(threadId: string, onMessage: (data: any) => void): WebSocket {
  const wsUrl = GATEWAY().replace(/^http/, 'ws');
  const ws = new WebSocket(`${wsUrl}/ws/${threadId}`);
  ws.onmessage = (e) => {
    try { onMessage(JSON.parse(e.data)); } catch {}
  };
  ws.onerror = () => {};
  ws.onclose = () => {};
  return ws;
}

export async function checkHealth(): Promise<boolean> {
  try {
    const r = await fetch(`${GATEWAY()}/health`);
    return r.ok;
  } catch { return false; }
}
