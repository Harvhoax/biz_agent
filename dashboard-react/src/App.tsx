import Sidebar from './components/Sidebar';
import StatusBar from './components/StatusBar';
import ParticleBackground from './components/3d/ParticleBackground';
import CommandPalette from './components/CommandPalette';
import Home from './pages/Home';
import Graph from './pages/Graph';
import Query from './pages/Query';
import Tasks from './pages/Tasks';
import People from './pages/People';
import Analytics from './pages/Analytics';
import Alerts from './pages/Alerts';
import Timeline from './pages/Timeline';
import { useAppStore } from './store/useAppStore';
import { useEffect } from 'react';
import { seedDB } from './db/local-db';
import { checkHealth } from './api/gateway';

export default function App() {
  const view = useAppStore((s) => s.view);
  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed);

  useEffect(() => {
    seedDB();
    checkHealth();
  }, []);

  const pages: Record<string, React.ReactNode> = {
    home: <Home />,
    graph: <Graph />,
    query: <Query />,
    tasks: <Tasks />,
    timeline: <Timeline />,
    people: <People />,
    analytics: <Analytics />,
    alerts: <Alerts />,
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-300 font-sans">
      <ParticleBackground />
      <Sidebar />
      <StatusBar />
      <CommandPalette />
      <main className={`relative z-10 min-h-screen transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-[68px]' : 'lg:ml-64'} p-6 lg:p-8`}>
        <div className="max-w-7xl mx-auto">
          {pages[view] || <Home />}
        </div>
      </main>
    </div>
  );
}
