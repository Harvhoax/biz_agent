import copy
from typing import Optional

_EMPLOYEES = [
    {"id": "EMP001", "name": "Priya Sharma", "role": "Senior Software Engineer", "dept": "Engineering", "manager": "Rahul Mehta", "join_date": "2022-03-15", "salary_band": "L4", "status": "active", "skills": ["Python", "React", "AWS"], "recent_perf_score": 4.2},
    {"id": "EMP002", "name": "Arjun Patel", "role": "Product Manager", "dept": "Product", "manager": "Neha Kapoor", "join_date": "2021-07-01", "salary_band": "L5", "status": "active", "skills": ["Roadmapping", "SQL", "Figma"], "recent_perf_score": 3.8},
    {"id": "EMP003", "name": "Meera Iyer", "role": "Sales Lead", "dept": "Sales", "manager": "Vikram Reddy", "join_date": "2020-11-10", "salary_band": "L4", "status": "active", "skills": ["Negotiation", "CRM", "B2B"], "recent_perf_score": 4.6},
    {"id": "EMP004", "name": "Karan Joshi", "role": "Finance Analyst", "dept": "Finance", "manager": "Anita Desai", "join_date": "2023-01-20", "salary_band": "L3", "status": "active", "skills": ["Excel", "SAP", "GST"], "recent_perf_score": 3.5},
    {"id": "EMP005", "name": "Sneha Gupta", "role": "HR Business Partner", "dept": "HR", "manager": "Rajesh Kumar", "join_date": "2021-04-12", "salary_band": "L4", "status": "active", "skills": ["Recruitment", "Policy", "Payroll"], "recent_perf_score": 4.0},
    {"id": "EMP006", "name": "Amit Verma", "role": "Operations Manager", "dept": "Operations", "manager": "Suresh Nair", "join_date": "2019-09-01", "salary_band": "L5", "status": "active", "skills": ["Logistics", "Supply Chain", "ERP"], "recent_perf_score": 4.3},
    {"id": "EMP007", "name": "Divya Menon", "role": "Junior Engineer", "dept": "Engineering", "manager": "Priya Sharma", "join_date": "2024-02-01", "salary_band": "L2", "status": "active", "skills": ["JavaScript", "Node.js"], "recent_perf_score": 3.2},
    {"id": "EMP008", "name": "Rohan Das", "role": "Marketing Specialist", "dept": "Marketing", "manager": "Neha Kapoor", "join_date": "2022-08-15", "salary_band": "L3", "status": "active", "skills": ["SEO", "Content", "Analytics"], "recent_perf_score": 3.9},
    {"id": "EMP009", "name": "Ananya Rao", "role": "Account Executive", "dept": "Sales", "manager": "Meera Iyer", "join_date": "2023-06-01", "salary_band": "L3", "status": "on_leave", "skills": ["Cold Calling", "Demo", "Closing"], "recent_perf_score": 4.1},
    {"id": "EMP010", "name": "Vikram Singh", "role": "DevOps Engineer", "dept": "Engineering", "manager": "Rahul Mehta", "join_date": "2021-12-01", "salary_band": "L4", "status": "active", "skills": ["Kubernetes", "Terraform", "CI/CD"], "recent_perf_score": 4.5},
    {"id": "EMP011", "name": "Neha Kapoor", "role": "VP Product", "dept": "Product", "manager": "CEO", "join_date": "2018-03-01", "salary_band": "L7", "status": "active", "skills": ["Strategy", "Leadership", "UX"], "recent_perf_score": 4.8},
    {"id": "EMP012", "name": "Rahul Mehta", "role": "Engineering Manager", "dept": "Engineering", "manager": "CTO", "join_date": "2019-06-15", "salary_band": "L6", "status": "active", "skills": ["Architecture", "Mentoring", "Agile"], "recent_perf_score": 4.4},
]

_TASKS = [
    {"id": "TSK001", "title": "Q2 Performance Reviews", "assignee": "Sneha Gupta", "dept": "HR", "priority": "high", "status": "in_progress", "due_date": "2026-06-15", "description": "Complete performance review cycle for all 12 employees. Collect 360 feedback, manager reviews, and self-assessments."},
    {"id": "TSK002", "title": "New Vendor Onboarding", "assignee": "Amit Verma", "dept": "Operations", "priority": "medium", "status": "pending", "due_date": "2026-06-10", "description": "Onboard 3 new logistics partners for faster last-mile delivery in Tier-2 cities."},
    {"id": "TSK003", "title": "Invoice Reconciliation Q1", "assignee": "Karan Joshi", "dept": "Finance", "priority": "high", "status": "in_progress", "due_date": "2026-06-05", "description": "Reconcile pending vendor invoices against POs. 15 invoices pending verification with GST portal."},
    {"id": "TSK004", "title": "Lead Scoring Model Update", "assignee": "Ananya Rao", "dept": "Sales", "priority": "medium", "status": "pending", "due_date": "2026-06-20", "description": "Update BANT scoring weights based on last quarter's conversion data. Increase weight for budget signals."},
    {"id": "TSK005", "title": "API Rate Limiter Implementation", "assignee": "Priya Sharma", "dept": "Engineering", "priority": "high", "status": "in_progress", "due_date": "2026-06-08", "description": "Implement token bucket rate limiter for external API calls. Add circuit breaker pattern."},
    {"id": "TSK006", "title": "Recruitment Drive - Engineers", "assignee": "Sneha Gupta", "dept": "HR", "priority": "high", "status": "in_progress", "due_date": "2026-06-30", "description": "Hire 3 senior engineers. Screen 50+ candidates, schedule 15 interviews, coordinate with Engineering managers."},
    {"id": "TSK007", "title": "Monthly Financial Close", "assignee": "Karan Joshi", "dept": "Finance", "priority": "high", "status": "completed", "due_date": "2026-05-31", "description": "Complete May month-end closing. Verify all entries, reconcile bank statements, generate P&L."},
    {"id": "TSK008", "title": "Warehouse Capacity Planning", "assignee": "Amit Verma", "dept": "Operations", "priority": "medium", "status": "pending", "due_date": "2026-06-25", "description": "Forecast Q3 warehouse capacity needs. Current utilization at 78%. Plan for seasonal surge."},
]

_REVIEWS = [
    {"id": "REV001", "employee": "Priya Sharma", "reviewer": "Rahul Mehta", "period": "2026-Q1", "overall_score": 4.2, "strengths": ["Technical leadership", "Mentoring junior devs", "Delivery velocity"], "improvements": ["Cross-team communication", "Documentation"], "status": "completed"},
    {"id": "REV002", "employee": "Arjun Patel", "reviewer": "Neha Kapoor", "period": "2026-Q1", "overall_score": 3.8, "strengths": ["Stakeholder management", "PRD quality"], "improvements": ["Data-driven decisions", "Timeline estimation"], "status": "completed"},
    {"id": "REV003", "employee": "Meera Iyer", "reviewer": "Vikram Reddy", "period": "2026-Q1", "overall_score": 4.6, "strengths": ["Consistently exceeds quota", "Team motivation", "Pipeline building"], "improvements": ["CRM hygiene"], "status": "completed"},
    {"id": "REV004", "employee": "Karan Joshi", "reviewer": "Anita Desai", "period": "2026-Q1", "overall_score": 3.5, "improvements": ["Attention to detail", "Proactive communication", "GST knowledge"], "status": "completed"},
    {"id": "REV005", "employee": "Divya Menon", "reviewer": "Priya Sharma", "period": "2026-Q1", "overall_score": 3.2, "strengths": ["Fast learner", "Positive attitude"], "improvements": ["Code quality", "Testing practices", "Async programming"], "status": "completed"},
    {"id": "REV006", "employee": "Ananya Rao", "reviewer": "Meera Iyer", "period": "2026-Q2", "overall_score": 0, "status": "pending", "due_date": "2026-06-15"},
    {"id": "REV007", "employee": "Rohan Das", "reviewer": "Neha Kapoor", "period": "2026-Q2", "overall_score": 0, "status": "pending", "due_date": "2026-06-15"},
    {"id": "REV008", "employee": "Vikram Singh", "reviewer": "Rahul Mehta", "period": "2026-Q2", "overall_score": 0, "status": "pending", "due_date": "2026-06-15"},
]

_LEAVES = [
    {"id": "LEAVE001", "employee": "Ananya Rao", "type": "annual", "start": "2026-05-20", "end": "2026-06-05", "status": "approved", "days": 16},
    {"id": "LEAVE002", "employee": "Amit Verma", "type": "sick", "start": "2026-06-01", "end": "2026-06-02", "status": "pending", "days": 2},
    {"id": "LEAVE003", "employee": "Divya Menon", "type": "annual", "start": "2026-06-20", "end": "2026-06-25", "status": "pending", "days": 5},
    {"id": "LEAVE004", "employee": "Karan Joshi", "type": "annual", "start": "2026-07-01", "end": "2026-07-03", "status": "approved", "days": 3},
]

_DEPARTMENTS = [
    {"name": "Engineering", "head": "Rahul Mehta", "headcount": 4, "open_roles": 3, "avg_perf_score": 4.0},
    {"name": "Product", "head": "Neha Kapoor", "headcount": 2, "open_roles": 1, "avg_perf_score": 4.3},
    {"name": "Sales", "head": "Meera Iyer", "headcount": 2, "open_roles": 0, "avg_perf_score": 4.35},
    {"name": "Finance", "head": "Anita Desai", "headcount": 1, "open_roles": 0, "avg_perf_score": 3.5},
    {"name": "HR", "head": "Sneha Gupta", "headcount": 1, "open_roles": 1, "avg_perf_score": 4.0},
    {"name": "Operations", "head": "Amit Verma", "headcount": 1, "open_roles": 0, "avg_perf_score": 4.3},
    {"name": "Marketing", "head": "Neha Kapoor", "headcount": 1, "open_roles": 1, "avg_perf_score": 3.9},
]


def get_employees(dept: Optional[str] = None, status: Optional[str] = None) -> list[dict]:
    result = copy.deepcopy(_EMPLOYEES)
    if dept:
        result = [e for e in result if e["dept"].lower() == dept.lower()]
    if status:
        result = [e for e in result if e["status"] == status]
    return result


def get_tasks(assignee: Optional[str] = None, dept: Optional[str] = None, status: Optional[str] = None) -> list[dict]:
    result = copy.deepcopy(_TASKS)
    if assignee:
        result = [t for t in result if assignee.lower() in t["assignee"].lower()]
    if dept:
        result = [t for t in result if t["dept"].lower() == dept.lower()]
    if status:
        result = [t for t in result if t["status"] == status]
    return result


def get_reviews(employee: Optional[str] = None, status: Optional[str] = None) -> list[dict]:
    result = copy.deepcopy(_REVIEWS)
    if employee:
        result = [r for r in result if employee.lower() in r["employee"].lower()]
    if status:
        result = [r for r in result if r["status"] == status]
    return result


def get_leaves(employee: Optional[str] = None, status: Optional[str] = None) -> list[dict]:
    result = copy.deepcopy(_LEAVES)
    if employee:
        result = [l for l in result if employee.lower() in l["employee"].lower()]
    if status:
        result = [l for l in result if l["status"] == status]
    return result


def get_departments() -> list[dict]:
    return copy.deepcopy(_DEPARTMENTS)


def hr_context_summary() -> str:
    """Build a concise context string for injection into HR domain prompts."""
    lines = []
    lines.append("=== EMPLOYEES ===")
    for e in _EMPLOYEES:
        lines.append(f"  {e['id']} | {e['name']} | {e['role']} | {e['dept']} | Perf: {e['recent_perf_score']} | Status: {e['status']}")
    lines.append("")
    lines.append("=== ACTIVE TASKS ===")
    for t in _TASKS:
        lines.append(f"  {t['id']} | '{t['title']}' | Assignee: {t['assignee']} | Priority: {t['priority']} | Status: {t['status']} | Due: {t['due_date']}")
    lines.append("")
    lines.append("=== PERFORMANCE REVIEWS ===")
    for r in _REVIEWS:
        s = f"  {r['id']} | {r['employee']} | {r['period']} | Score: {r['overall_score']} | Status: {r['status']}"
        if r.get("strengths"):
            s += f" | Strengths: {r['strengths']}"
        if r.get("improvements"):
            s += f" | Improvements: {r['improvements']}"
        lines.append(s)
    lines.append("")
    lines.append("=== LEAVE REQUESTS ===")
    for l in _LEAVES:
        lines.append(f"  {l['id']} | {l['employee']} | {l['type']} | {l['start']} to {l['end']} | Days: {l['days']} | Status: {l['status']}")
    lines.append("")
    lines.append("=== DEPARTMENTS ===")
    for d in _DEPARTMENTS:
        lines.append(f"  {d['name']} | Head: {d['head']} | Headcount: {d['headcount']} | Open Roles: {d['open_roles']} | Avg Perf: {d['avg_perf_score']}")
    return "\n".join(lines)
