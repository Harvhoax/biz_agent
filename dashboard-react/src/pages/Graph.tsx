import ForceGraph from '../components/3d/ForceGraph';

export default function Graph() {
  return (
    <div className="space-y-4 h-[calc(100vh-8rem)] flex flex-col">
      <div>
        <h1 className="text-2xl font-bold text-white">Agent Operations Graph</h1>
        <p className="text-sm text-white/30 mt-1">Interactive force-directed network of BizAgent's domain agents, tasks &amp; alerts</p>
      </div>
      <div className="flex-1 min-h-0">
        <ForceGraph />
      </div>
    </div>
  );
}
