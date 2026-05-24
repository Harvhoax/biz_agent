import type { Employee, BizTask, Review, LeaveRequest, Department } from '../types';

export const EMPLOYEES: Employee[] = [
  { id: 'EMP001', name: 'Priya Sharma', role: 'Senior Software Engineer', dept: 'Engineering', manager: 'Rahul Mehta', join: '2022-03-15', band: 'L4', status: 'active', perf: 4.2, skills: ['Python', 'React', 'AWS'] },
  { id: 'EMP002', name: 'Arjun Patel', role: 'Product Manager', dept: 'Product', manager: 'Neha Kapoor', join: '2021-07-01', band: 'L5', status: 'active', perf: 3.8, skills: ['Roadmapping', 'SQL', 'Figma'] },
  { id: 'EMP003', name: 'Meera Iyer', role: 'Sales Lead', dept: 'Sales', manager: 'Vikram Reddy', join: '2020-11-10', band: 'L4', status: 'active', perf: 4.6, skills: ['Negotiation', 'CRM', 'B2B'] },
  { id: 'EMP004', name: 'Karan Joshi', role: 'Finance Analyst', dept: 'Finance', manager: 'Anita Desai', join: '2023-01-20', band: 'L3', status: 'active', perf: 3.5, skills: ['Excel', 'SAP', 'GST'] },
  { id: 'EMP005', name: 'Sneha Gupta', role: 'HR Business Partner', dept: 'HR', manager: 'Rajesh Kumar', join: '2021-04-12', band: 'L4', status: 'active', perf: 4.0, skills: ['Recruitment', 'Policy', 'Payroll'] },
  { id: 'EMP006', name: 'Amit Verma', role: 'Operations Manager', dept: 'Operations', manager: 'Suresh Nair', join: '2019-09-01', band: 'L5', status: 'active', perf: 4.3, skills: ['Logistics', 'Supply Chain', 'ERP'] },
  { id: 'EMP007', name: 'Divya Menon', role: 'Junior Engineer', dept: 'Engineering', manager: 'Priya Sharma', join: '2024-02-01', band: 'L2', status: 'active', perf: 3.2, skills: ['JavaScript', 'Node.js'] },
  { id: 'EMP008', name: 'Rohan Das', role: 'Marketing Specialist', dept: 'Marketing', manager: 'Neha Kapoor', join: '2022-08-15', band: 'L3', status: 'active', perf: 3.9, skills: ['SEO', 'Content', 'Analytics'] },
  { id: 'EMP009', name: 'Ananya Rao', role: 'Account Executive', dept: 'Sales', manager: 'Meera Iyer', join: '2023-06-01', band: 'L3', status: 'on_leave', perf: 4.1, skills: ['Cold Calling', 'Demo', 'Closing'] },
  { id: 'EMP010', name: 'Vikram Singh', role: 'DevOps Engineer', dept: 'Engineering', manager: 'Rahul Mehta', join: '2021-12-01', band: 'L4', status: 'active', perf: 4.5, skills: ['Kubernetes', 'Terraform', 'CI/CD'] },
  { id: 'EMP011', name: 'Neha Kapoor', role: 'VP Product', dept: 'Product', manager: 'CEO', join: '2018-03-01', band: 'L7', status: 'active', perf: 4.8, skills: ['Strategy', 'Leadership', 'UX'] },
  { id: 'EMP012', name: 'Rahul Mehta', role: 'Engineering Manager', dept: 'Engineering', manager: 'CTO', join: '2019-06-15', band: 'L6', status: 'active', perf: 4.4, skills: ['Architecture', 'Mentoring', 'Agile'] },
];

export const TASKS: BizTask[] = [
  { id: 'TSK001', title: 'Q2 Performance Reviews', assignee: 'Sneha Gupta', dept: 'HR', priority: 'high', status: 'in_progress', due: '2026-06-15', desc: 'Complete review cycle for all 12 employees. Collect 360 feedback, manager reviews, and self-assessments.' },
  { id: 'TSK002', title: 'New Vendor Onboarding', assignee: 'Amit Verma', dept: 'Operations', priority: 'medium', status: 'pending', due: '2026-06-10', desc: 'Onboard 3 new logistics partners for faster last-mile delivery in Tier-2 cities.' },
  { id: 'TSK003', title: 'Invoice Reconciliation Q1', assignee: 'Karan Joshi', dept: 'Finance', priority: 'high', status: 'in_progress', due: '2026-06-05', desc: 'Reconcile pending vendor invoices against POs. 15 invoices pending verification with GST portal.' },
  { id: 'TSK004', title: 'Lead Scoring Model Update', assignee: 'Ananya Rao', dept: 'Sales', priority: 'medium', status: 'blocked', due: '2026-06-20', desc: 'Update BANT scoring weights based on last quarter\'s conversion data. Blocked — assignee on leave.' },
  { id: 'TSK005', title: 'API Rate Limiter Implementation', assignee: 'Priya Sharma', dept: 'Engineering', priority: 'high', status: 'in_progress', due: '2026-06-08', desc: 'Implement token bucket rate limiter for external API calls. Add circuit breaker pattern.' },
  { id: 'TSK006', title: 'Recruitment Drive - Engineers', assignee: 'Sneha Gupta', dept: 'HR', priority: 'high', status: 'in_progress', due: '2026-06-30', desc: 'Hire 3 senior engineers. Screen 50+ candidates, schedule 15 interviews, coordinate with Engineering managers.' },
  { id: 'TSK007', title: 'Monthly Financial Close', assignee: 'Karan Joshi', dept: 'Finance', priority: 'high', status: 'completed', due: '2026-05-31', desc: 'Complete May month-end closing. Verify all entries, reconcile bank statements, generate P&L.' },
  { id: 'TSK008', title: 'Warehouse Capacity Planning', assignee: 'Amit Verma', dept: 'Operations', priority: 'medium', status: 'pending', due: '2026-06-25', desc: 'Forecast Q3 warehouse capacity needs. Current utilization at 78%. Plan for seasonal surge.' },
];

export const REVIEWS: Review[] = [
  { id: 'REV001', employee: 'Priya Sharma', reviewer: 'Rahul Mehta', period: '2026-Q1', score: 4.2, strengths: ['Technical leadership', 'Mentoring'], improvements: ['Cross-team communication', 'Documentation'], status: 'completed' },
  { id: 'REV002', employee: 'Arjun Patel', reviewer: 'Neha Kapoor', period: '2026-Q1', score: 3.8, strengths: ['Stakeholder management'], improvements: ['Data-driven decisions', 'Timeline estimation'], status: 'completed' },
  { id: 'REV003', employee: 'Meera Iyer', reviewer: 'Vikram Reddy', period: '2026-Q1', score: 4.6, strengths: ['Exceeds quota', 'Team motivation'], improvements: ['CRM hygiene'], status: 'completed' },
  { id: 'REV004', employee: 'Karan Joshi', reviewer: 'Anita Desai', period: '2026-Q1', score: 3.5, improvements: ['Attention to detail', 'GST knowledge'], status: 'completed' },
  { id: 'REV005', employee: 'Divya Menon', reviewer: 'Priya Sharma', period: '2026-Q1', score: 3.2, strengths: ['Fast learner'], improvements: ['Code quality', 'Testing'], status: 'completed' },
  { id: 'REV006', employee: 'Ananya Rao', reviewer: 'Meera Iyer', period: '2026-Q2', score: 0, status: 'pending', due: '2026-06-15' },
  { id: 'REV007', employee: 'Rohan Das', reviewer: 'Neha Kapoor', period: '2026-Q2', score: 0, status: 'pending', due: '2026-06-15' },
  { id: 'REV008', employee: 'Vikram Singh', reviewer: 'Rahul Mehta', period: '2026-Q2', score: 0, status: 'pending', due: '2026-06-15' },
];

export const LEAVES: LeaveRequest[] = [
  { id: 'LEAVE001', employee: 'Ananya Rao', type: 'annual', start: '2026-05-20', end: '2026-06-05', status: 'approved', days: 16 },
  { id: 'LEAVE002', employee: 'Amit Verma', type: 'sick', start: '2026-06-01', end: '2026-06-02', status: 'pending', days: 2 },
  { id: 'LEAVE003', employee: 'Divya Menon', type: 'annual', start: '2026-06-20', end: '2026-06-25', status: 'pending', days: 5 },
  { id: 'LEAVE004', employee: 'Karan Joshi', type: 'annual', start: '2026-07-01', end: '2026-07-03', status: 'approved', days: 3 },
];

export const DEPARTMENTS: Department[] = [
  { name: 'Engineering', head: 'Rahul Mehta', headcount: 4, openRoles: 3, avgPerf: 4.0 },
  { name: 'Product', head: 'Neha Kapoor', headcount: 2, openRoles: 1, avgPerf: 4.3 },
  { name: 'Sales', head: 'Meera Iyer', headcount: 2, openRoles: 0, avgPerf: 4.35 },
  { name: 'Finance', head: 'Anita Desai', headcount: 1, openRoles: 0, avgPerf: 3.5 },
  { name: 'HR', head: 'Sneha Gupta', headcount: 1, openRoles: 1, avgPerf: 4.0 },
  { name: 'Operations', head: 'Amit Verma', headcount: 1, openRoles: 0, avgPerf: 4.3 },
  { name: 'Marketing', head: 'Neha Kapoor', headcount: 1, openRoles: 1, avgPerf: 3.9 },
];

export const SCENARIOS = [
  { label: 'Inventory Reorder Check', q: 'Check inventory levels for all SKUs and flag items below reorder point. Alert on critical stock.', domain: 'ops' as const },
  { label: 'Invoice & Payment Review', q: 'Review all pending vendor invoices. Flag overdue payments and prepare a payment schedule for the next 7 days.', domain: 'finance' as const },
  { label: 'Lead Scoring & Enrichment', q: 'Score and enrich new inbound leads. Identify hot leads needing immediate sales follow-up.', domain: 'sales' as const },
  { label: 'Pipeline Health Audit', q: 'Audit the sales pipeline. Flag stale deals with no activity in 14+ days.', domain: 'sales' as const },
  { label: 'Performance Review Status', q: 'Show me all pending Q2 performance reviews. Who needs to complete them and what are the deadlines?', domain: 'hr' as const },
  { label: 'Task Workload Analysis', q: 'Review all active tasks across the company. Who is overloaded? Any blocked tasks?', domain: 'hr' as const },
  { label: 'Leave & Conflict Check', q: 'Check pending leave requests and flag any scheduling conflicts with current projects.', domain: 'hr' as const },
  { label: 'Engineering Dept Overview', q: 'Show engineering department overview: who works there, perf scores, open roles.', domain: 'hr' as const },
  { label: 'Hiring Budget Analysis', q: 'We plan to hire 3 senior engineers. Assess the budget impact and check recruitment pipeline.', domain: 'hr' as const },
  { label: 'Full Business Health Check', q: 'Run a full business health check across all domains: inventory, finance, sales pipeline, HR compliance.', domain: 'ops' as const },
];
