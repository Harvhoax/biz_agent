import { create } from 'zustand';
import type { Domain, Priority, TaskStatus, DomainStatus, QueryResult, ViewTab, GraphNode, GraphLink, GraphLayout, Alert, QueryHistoryItem } from '../types';

interface AppState {
  view: ViewTab;
  setView: (v: ViewTab) => void;

  domainStatuses: DomainStatus[];
  setDomainStatus: (domain: Domain, status: DomainStatus['status']) => void;
  resetAllStatuses: () => void;

  queryBusy: boolean;
  setQueryBusy: (b: boolean) => void;

  lastResult: QueryResult | null;
  setLastResult: (r: QueryResult | null) => void;

  threadId: string | null;
  setThreadId: (id: string | null) => void;

  gatewayUrl: string;
  setGatewayUrl: (u: string) => void;

  graphNodes: GraphNode[];
  setGraphNodes: (n: GraphNode[]) => void;
  graphLinks: GraphLink[];
  setGraphLinks: (l: GraphLink[]) => void;
  graphLayout: GraphLayout;
  setGraphLayout: (l: GraphLayout) => void;
  selectedNode: GraphNode | null;
  setSelectedNode: (n: GraphNode | null) => void;

  activeQueries: number;
  setActiveQueries: (n: number) => void;

  sidebarOpen: boolean;
  setSidebarOpen: (b: boolean) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (b: boolean) => void;

  alerts: Alert[];
  setAlerts: (a: Alert[]) => void;
  unreadAlertCount: number;

  queryHistory: QueryHistoryItem[];
  setQueryHistory: (h: QueryHistoryItem[]) => void;

  serverLatency: number;
  setServerLatency: (n: number) => void;
  lastQueryTime: string | null;
  setLastQueryTime: (t: string | null) => void;
}

const defaultNodes: GraphNode[] = [
  { id: 'core', label: 'BizAgent', type: 'core' },
  { id: 'ops', label: 'Operations', type: 'domain', domain: 'ops', status: 'idle' },
  { id: 'finance', label: 'Finance', type: 'domain', domain: 'finance', status: 'idle' },
  { id: 'sales', label: 'Sales', type: 'domain', domain: 'sales', status: 'idle' },
  { id: 'hr', label: 'HR', type: 'domain', domain: 'hr', status: 'idle' },
  { id: 't1', label: 'Inventory Check', type: 'task', domain: 'ops' },
  { id: 't2', label: 'Invoice Match', type: 'task', domain: 'finance' },
  { id: 't3', label: 'Lead Scoring', type: 'task', domain: 'sales' },
  { id: 't4', label: 'Perf Reviews', type: 'task', domain: 'hr' },
  { id: 't5', label: 'Vendor Onboarding', type: 'task', domain: 'ops' },
  { id: 't6', label: 'Recruitment', type: 'task', domain: 'hr' },
  { id: 'a1', label: 'Low Stock!', type: 'alert', domain: 'ops' },
  { id: 'a2', label: 'Dup Invoice', type: 'alert', domain: 'finance' },
  { id: 'a3', label: 'Stale Deal', type: 'alert', domain: 'sales' },
  { id: 'a4', label: 'Overloaded', type: 'alert', domain: 'hr' },
];

const defaultLinks: GraphLink[] = [
  { source: 'core', target: 'ops', active: true },
  { source: 'core', target: 'finance', active: true },
  { source: 'core', target: 'sales', active: true },
  { source: 'core', target: 'hr', active: true },
  { source: 'ops', target: 't1', pulse: true },
  { source: 'finance', target: 't2', pulse: true },
  { source: 'sales', target: 't3' },
  { source: 'hr', target: 't4', pulse: true },
  { source: 'ops', target: 't5' },
  { source: 'hr', target: 't6' },
  { source: 't1', target: 'a1' },
  { source: 't2', target: 'a2' },
  { source: 't3', target: 'a3' },
  { source: 't4', target: 'a4' },
];

export const useAppStore = create<AppState>((set) => ({
  view: 'home',
  setView: (v) => set({ view: v }),

  domainStatuses: [
    { domain: 'ops', status: 'idle' },
    { domain: 'finance', status: 'idle' },
    { domain: 'sales', status: 'idle' },
    { domain: 'hr', status: 'idle' },
  ],
  setDomainStatus: (domain, status) =>
    set((s) => ({
      domainStatuses: s.domainStatuses.map((d) => d.domain === domain ? { ...d, status } : d),
    })),
  resetAllStatuses: () =>
    set({
      domainStatuses: [
        { domain: 'ops', status: 'idle' },
        { domain: 'finance', status: 'idle' },
        { domain: 'sales', status: 'idle' },
        { domain: 'hr', status: 'idle' },
      ],
    }),

  queryBusy: false,
  setQueryBusy: (b) => set({ queryBusy: b }),

  lastResult: null,
  setLastResult: (r) => set({ lastResult: r }),

  threadId: null,
  setThreadId: (id) => set({ threadId: id }),

  gatewayUrl: 'http://localhost:8000',
  setGatewayUrl: (u) => set({ gatewayUrl: u }),

  graphNodes: defaultNodes,
  setGraphNodes: (n) => set({ graphNodes: n }),
  graphLinks: defaultLinks,
  setGraphLinks: (l) => set({ graphLinks: l }),
  graphLayout: 'force',
  setGraphLayout: (l) => set({ graphLayout: l }),
  selectedNode: null,
  setSelectedNode: (n) => set({ selectedNode: n }),

  activeQueries: 0,
  setActiveQueries: (n) => set({ activeQueries: n }),

  sidebarOpen: true,
  setSidebarOpen: (b) => set({ sidebarOpen: b }),
  sidebarCollapsed: false,
  setSidebarCollapsed: (b) => set({ sidebarCollapsed: b }),

  alerts: [],
  setAlerts: (a) => set({ alerts: a, unreadAlertCount: a.filter((x) => !x.read).length }),
  unreadAlertCount: 0,

  queryHistory: [],
  setQueryHistory: (h) => set({ queryHistory: h }),

  serverLatency: 0,
  setServerLatency: (n) => set({ serverLatency: n }),
  lastQueryTime: null,
  setLastQueryTime: (t) => set({ lastQueryTime: t }),
}));
