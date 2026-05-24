import TaskBoard from '../components/TaskBoard';

export default function Tasks() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Task Board</h1>
          <p className="text-sm text-white/30 mt-1">Drag & drop tasks between columns</p>
        </div>
        <span className="text-[10px] px-3 py-1.5 rounded-xl bg-white/5 border border-white/5 text-white/30">
          8 tasks · 3 In Progress · 1 Blocked
        </span>
      </div>
      <TaskBoard />
    </div>
  );
}
