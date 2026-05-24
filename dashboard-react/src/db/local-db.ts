import Dexie, { type Table } from 'dexie';

interface CachedTask {
  id: string; title: string; assignee: string; dept: string;
  priority: string; status: string; due: string; desc: string;
}

interface CachedEmployee {
  id: string; name: string; role: string; dept: string;
  manager: string; join: string; band: string; status: string;
  perf: number; skills: string[];
}

interface CachedQueryHistory {
  id: string; query: string; intent: string; domains: string[];
  priority: string; response: string; timestamp: number; threadId: string;
}

interface CachedAlert {
  id: string; title: string; description: string;
  domain: string; severity: string; read: number;
  timestamp: number; source: string;
}

interface AppSettings {
  key: string; value: string;
}

class BizAgentDB extends Dexie {
  tasks!: Table<CachedTask, string>;
  employees!: Table<CachedEmployee, string>;
  queryHistory!: Table<CachedQueryHistory, string>;
  alerts!: Table<CachedAlert, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('BizAgentDashboard');
    this.version(2).stores({
      tasks: 'id,dept,status,assignee',
      employees: 'id,dept,perf',
      queryHistory: 'id,timestamp',
      alerts: 'id,domain,severity,read,timestamp',
      settings: 'key',
    });
  }
}

export const db = new BizAgentDB();

export async function seedDB() {
  const { EMPLOYEES, TASKS, REVIEWS, LEAVES } = await import('../data/mock-data');

  const empCount = await db.employees.count();
  if (empCount === 0) {
    await db.employees.bulkPut(EMPLOYEES.map(e => ({
      id: e.id, name: e.name, role: e.role, dept: e.dept,
      manager: e.manager, join: e.join, band: e.band,
      status: e.status, perf: e.perf, skills: e.skills,
    })));
  }

  const taskCount = await db.tasks.count();
  if (taskCount === 0) {
    await db.tasks.bulkPut(TASKS.map(t => ({
      id: t.id, title: t.title, assignee: t.assignee, dept: t.dept,
      priority: t.priority, status: t.status, due: t.due, desc: t.desc,
    })));
  }

  const alertCount = await db.alerts.count();
  if (alertCount === 0) {
    await db.alerts.bulkPut([
      { id: 'ALT001', title: 'Low Stock Alert', description: 'SKU-8841 Wireless Mouse at 12 units (reorder: 50)', domain: 'ops', severity: 'critical', read: 0, timestamp: Date.now() - 3600000, source: 'Ops Agent' },
      { id: 'ALT002', title: 'Duplicate Invoice', description: 'TechParts Ltd INV-4456 appears duplicated', domain: 'finance', severity: 'warning', read: 0, timestamp: Date.now() - 7200000, source: 'Finance Agent' },
      { id: 'ALT003', title: 'Stale Deal Alert', description: 'AcmeCorp deal INR 15L — no activity 21 days', domain: 'sales', severity: 'warning', read: 0, timestamp: Date.now() - 10800000, source: 'Sales Agent' },
      { id: 'ALT004', title: 'Review Deadline Approaching', description: '3 Q2 performance reviews due Jun 15 — Sneha Gupta', domain: 'hr', severity: 'high', read: 0, timestamp: Date.now() - 1800000, source: 'HR Agent' },
      { id: 'ALT005', title: 'Payment Overdue', description: 'ABC Corp INR 1,20,000 — 22 days overdue', domain: 'finance', severity: 'critical', read: 0, timestamp: Date.now() - 5400000, source: 'Finance Agent' },
      { id: 'ALT006', title: 'Shipment Delay', description: 'Delhivery AWB-99821 to Bangalore delayed 3 days', domain: 'ops', severity: 'warning', read: 0, timestamp: Date.now() - 14400000, source: 'Ops Agent' },
      { id: 'ALT007', title: 'Leave Overlap Risk', description: 'Ananya Rao on leave — TSK004 blocked, 15 days to deadline', domain: 'hr', severity: 'warning', read: 0, timestamp: Date.now() - 900000, source: 'HR Agent' },
    ]);
  }
}

export async function updateTaskStatus(id: string, status: string) {
  await db.tasks.update(id, { status });
}

export async function markAlertRead(id: string) {
  await db.alerts.update(id, { read: 1 });
}

export async function dismissAlert(id: string) {
  await db.alerts.delete(id);
}

export async function addQueryHistory(item: CachedQueryHistory) {
  await db.queryHistory.put(item);
  const all = await db.queryHistory.orderBy('timestamp').reverse().toArray();
  if (all.length > 50) {
    const toDelete = all.slice(50);
    await db.queryHistory.bulkDelete(toDelete.map((i) => i.id));
  }
}

export async function addAlert(alert: CachedAlert) {
  await db.alerts.put(alert);
}
