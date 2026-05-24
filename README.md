# 🧠 BizAgent — Business AI Agent System

**LangGraph + DeepSeek powered multi-domain AI agent** for business operations management. Intelligent automation across Operations, Finance, Sales, and HR with a real-time React glassmorphism dashboard.

<p align="center">
  <img src="https://img.shields.io/badge/state%20of%20the%20art-June%202026-blue" alt="State of the Art"/>
  <img src="https://img.shields.io/badge/agents-4%20domains-cyan" alt="4 Domain Agents"/>
  <img src="https://img.shields.io/badge/LLM-DeepSeek%20Chat-violet" alt="DeepSeek"/>
  <img src="https://img.shields.io/badge/frontend-React%2019%20%2B%20Three.js-black" alt="React 19"/>
</p>

---

## 📸 Demo

```
🚀 Backend:  http://localhost:8000  (FastAPI + LangGraph + DeepSeek)
🎨 Frontend: http://localhost:5173  (React 19 + Three.js + D3 + Glassmorphism)
```

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────┐
│             React 19 Glassmorphism UI            │
│  Home │ Graph │ Query │ Tasks │ Timeline │ ...  │
└──────────────────────┬──────────────────────────┘
                       │ REST + WebSocket
┌──────────────────────▼──────────────────────────┐
│             FastAPI Gateway                      │
│   /query  /session  /ws  /token  /health        │
└──────────────────────┬──────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────┐
│          LangGraph Orchestrator                  │
│  ┌─────────┐  ┌──────────┐  ┌────────────────┐ │
│  │ Router  │→ │ Domain   │→ │   Synthesis    │ │
│  │ (LLM)   │  │ Nodes    │  │   + HITL Gate  │ │
│  └─────────┘  │ (4 crews)│  └────────────────┘ │
│               └──────────┘                      │
└──────────────────────┬──────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────┐
│              DeepSeek Chat API                   │
│       (deepseek-chat via LangChain OpenAI)       │
└─────────────────────────────────────────────────┘
```

### Domain Agents

| Domain | Capabilities | Mock Data |
|---|---|---|
| **Operations** | Inventory, shipping, reorder alerts, supplier mgmt | 18 low SKUs, 3 delayed shipments |
| **Finance** | Invoice processing, PO matching, GST, payments | 15 invoices, 3 overdue |
| **Sales** | Lead scoring (BANT), CRM pipeline, deal tracking | 34 deals, 23 new leads |
| **HR** | Performance reviews, task assignment, leave mgmt | 12 employees, 8 tasks, 7 depts |

### Agent Pipeline
```
User Query → Intent Router (DeepSeek) → Domain Node(s) (DeepSeek) → Synthesis (DeepSeek) → Response
```

---

## 🎨 Frontend Features

| Feature | Description |
|---|---|
| **3D Particle Background** | Three.js floating particles |
| **Force-Directed Graph** | D3.js interactive agent network with zoom, drag, click-to-inspect |
| **AI Query Console** | Chat-style queries with domain streaming, 10+ scenario presets |
| **Kanban Task Board** | Drag-drop tasks (To Do / In Progress / Done / Blocked) |
| **Employee Directory** | Search + filter by department, performance scores |
| **Org Chart** | Hierarchical reporting tree (CEO → VP → Manager → IC) |
| **Timeline View** | Upcoming deadlines, reviews, leave schedules |
| **Alert Inbox** | Domain alerts with severity, mark-read, dismiss |
| **Analytics** | Bar charts + department breakdown table |
| **Global Search** | `cmd+k` command palette across employees, tasks, pages |
| **HITL Approvals** | Sidebar panel for pending payment/email/offer approvals |
| **Collapsible Sidebar** | Icon-only mode with tooltips |
| **IndexedDB Persistence** | Tasks, alerts, query history stored locally |

---

## 🚀 Quick Start

### Prerequisites
- **Python 3.11+**
- **Node.js 20+**
- **DeepSeek API Key** (get from [platform.deepseek.com](https://platform.deepseek.com))

### 1. Clone & Setup Backend

```bash
git clone https://github.com/Harvhoax/biz_agent.git
cd biz_agent

# Create virtual environment
python -m venv .venv
.venv\Scripts\activate  # Windows
# source .venv/bin/activate  # Mac/Linux

# Install Python deps
pip install -e .

# Configure API key
cp .env.example .env
# Edit .env → paste your DEEPSEEK_API_KEY
```

### 2. Start Backend Server

```bash
python -m uvicorn bizagent.gateway.main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Setup & Start Frontend

```bash
cd dashboard-react
npm install --legacy-peer-deps
npm run dev
```

### 4. Open Dashboard
Visit **http://localhost:5173** — click any scenario button or type a custom query.

---

## 🧪 Example Queries

| Query | Domains |
|---|---|
| "Check inventory levels and flag items below reorder point" | OPS |
| "Review pending vendor invoices and overdue payments" | FIN |
| "Score and enrich new inbound leads from the contact form" | SALES |
| "Show all pending Q2 performance reviews and deadlines" | HR |
| "Who is overloaded with tasks right now?" | HR |
| "Full business health check across all domains" | ALL |
| "We plan to hire 3 engineers — budget impact + interviews" | HR+FIN |

---

## 📁 Project Structure

```
biz_agent/
├── src/bizagent/          # Python backend
│   ├── graph/             # LangGraph nodes, router, build
│   ├── gateway/           # FastAPI + WebSocket
│   ├── crews/             # CrewAI domain agents
│   ├── llm/               # DeepSeek client + rate limiter
│   ├── memory/            # Episodic, working, LTM
│   ├── data/              # Mock employee/task data
│   ├── tools/             # Mock tool stubs (30+)
│   ├── scheduler/         # Cron sweep scheduler
│   └── config.py          # Pydantic settings
├── dashboard-react/       # React 19 frontend
│   ├── src/
│   │   ├── components/    # Sidebar, DomainCards, TaskBoard, etc.
│   │   ├── components/3d/ # Three.js particles + D3 force graph
│   │   ├── pages/         # Home, Graph, Query, Tasks, People, etc.
│   │   ├── store/         # Zustand state management
│   │   ├── db/            # IndexedDB (Dexie.js)
│   │   ├── api/           # Gateway REST + WS client
│   │   └── data/          # Mock data
│   └── package.json
├── dashboard/             # Legacy HTML demo
├── tests/                 # Python test suite
└── BizAgent_Architecture_Plan.md
```

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Orchestration** | LangGraph v1.x (StateGraph + MemorySaver) |
| **Domain Agents** | CrewAI (crew definitions) + direct LLM prompts |
| **LLM** | DeepSeek Chat (deepseek-chat via LangChain OpenAI) |
| **Gateway** | FastAPI + WebSocket + JWT |
| **Frontend** | React 19 + TypeScript + Tailwind CSS |
| **3D / Graph** | Three.js (@react-three/fiber) + D3.js |
| **State** | Zustand |
| **Local DB** | Dexie.js (IndexedDB) |
| **Build** | Vite 6 |

---

## 👤 Author

**Tushar Singh**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-blue?style=flat-square&logo=linkedin)](https://www.linkedin.com/in/tushar-singh-81a08b330/)

---

## 📄 License

MIT © 2026 Tushar Singh
