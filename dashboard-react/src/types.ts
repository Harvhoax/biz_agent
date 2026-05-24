export type Domain = 'ops' | 'finance' | 'sales' | 'hr';
export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'blocked';
export type PerfTier = 'high' | 'medium' | 'low';
export type ViewTab = 'home' | 'graph' | 'query' | 'tasks' | 'people' | 'analytics' | 'alerts' | 'timeline';
export type GraphLayout = 'force' | 'radial' | 'hierarchical';

export interface Employee {
  id: string; name: string; role: string; dept: string;
  manager: string; join: string; band: string; status: string;
  skills: string[]; perf: number;
}

export interface BizTask {
  id: string; title: string; assignee: string; dept: string;
  priority: Priority; status: TaskStatus; due: string; desc: string;
}

export interface Review {
  id: string; employee: string; reviewer: string; period: string;
  score: number; strengths?: string[]; improvements?: string[]; status: string; due?: string;
}

export interface LeaveRequest {
  id: string; employee: string; type: string; start: string; end: string;
  status: string; days: number;
}

export interface Department {
  name: string; head: string; headcount: number;
  openRoles: number; avgPerf: number;
}

export interface DomainStatus {
  domain: Domain;
  status: 'idle' | 'processing' | 'ok' | 'warning' | 'critical' | 'error';
}

export interface QueryResult {
  threadId: string; sessionId: string; intent: string;
  activeDomains: Domain[]; priority: Priority;
  finalResponse: string; error: string | null;
  alertsCount: number; hitlQueueCount: number;
}

export interface WSMessage {
  type: 'node_start' | 'node_end' | 'graph_complete' | 'graph_error' | 'error';
  node?: string; data?: { error?: string };
}

export interface GraphNode extends d3.SimulationNodeDatum {
  id: string; label: string; type: 'core' | 'domain' | 'task' | 'alert';
  domain?: Domain; status?: string;
}

export interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  active?: boolean; pulse?: boolean;
}

export interface Alert {
  id: string; title: string; description: string;
  domain: Domain; severity: 'warning' | 'critical';
  read: boolean; timestamp: number; source?: string;
}

export interface QueryHistoryItem {
  id: string; query: string; intent: string; domains: Domain[];
  priority: Priority; response: string; timestamp: number; threadId: string;
}

export interface OrgNode {
  name: string; role: string; dept: string; perf: number; children?: OrgNode[];
}
