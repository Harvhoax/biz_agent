import { useState, useEffect, memo } from 'react';
import { db, updateTaskStatus, seedDB } from '../db/local-db';
import type { BizTask as Task, TaskStatus } from '../types';

const columns: { key: TaskStatus; label: string; color: string }[] = [
  { key: 'pending', label: 'To Do', color: 'border-t-white/10' },
  { key: 'in_progress', label: 'In Progress', color: 'border-t-blue-400' },
  { key: 'completed', label: 'Done', color: 'border-t-emerald-400' },
  { key: 'blocked', label: 'Blocked', color: 'border-t-rose-400' },
];

const priorityBadge: Record<string, string> = {
  high: 'bg-rose-400/10 text-rose-300',
  medium: 'bg-amber-400/10 text-amber-300',
  low: 'bg-white/5 text-white/30',
};

export default memo(function TaskBoard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [dragId, setDragId] = useState<string | null>(null);

  useEffect(() => { seedDB().then(() => db.tasks.toArray().then((ts) => setTasks(ts as Task[]))); }, []);

  const handleDrop = async (status: TaskStatus) => {
    if (!dragId) return;
    await updateTaskStatus(dragId, status);
    setTasks((prev) => prev.map((t) => (t.id === dragId ? { ...t, status } : t)));
    setDragId(null);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      {columns.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.key);
        return (
          <div
            key={col.key}
            className={`glass rounded-2xl border-t-2 ${col.color} min-h-[200px] p-3`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(col.key)}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider">{col.label}</h3>
              <span className="text-[10px] text-white/20 bg-white/5 px-2 py-0.5 rounded-full">{colTasks.length}</span>
            </div>
            <div className="space-y-2">
              {colTasks.map((t) => (
                <div
                  key={t.id}
                  draggable
                  onDragStart={() => setDragId(t.id)}
                  className="rounded-xl p-3 bg-white/[0.03] border border-white/5 cursor-grab active:cursor-grabbing hover:border-white/10 hover:bg-white/[0.05] transition-all"
                >
                  <div className="text-xs font-medium text-white/70 mb-1.5">{t.title}</div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] text-white/30">{t.assignee}</span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium ${priorityBadge[t.priority]}`}>{t.priority}</span>
                    <span className="text-[10px] text-white/20 ml-auto">{t.due}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
});
