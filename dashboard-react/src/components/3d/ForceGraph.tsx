import { useEffect, useRef, useState, memo } from 'react';
import * as d3 from 'd3';
import { useAppStore } from '../../store/useAppStore';
import type { GraphNode, GraphLink, GraphLayout } from '../../types';

const domainColors: Record<string, string> = {
  ops: '#06b6d4', finance: '#8b5cf6', sales: '#f59e0b', hr: '#ec4899',
};

const domainDetails: Record<string, { subtitle: string; tasks: string[]; stats: string; count: string }> = {
  ops: { subtitle: 'Inventory & Logistics', tasks: ['Inventory Check', 'Vendor Onboarding'], stats: '18 SKUs low · 3 delayed shipments', count: '2 active tasks' },
  finance: { subtitle: 'Invoices & Payments', tasks: ['Invoice Match'], stats: '15 invoices pending · 3 overdue', count: '1 active task' },
  sales: { subtitle: 'Pipeline & Leads', tasks: ['Lead Scoring'], stats: '34 deals · 3 stale · 5 renewals', count: '1 active task' },
  hr: { subtitle: 'People & Reviews', tasks: ['Perf Reviews', 'Recruitment'], stats: '3 pending reviews · 2 leave requests', count: '2 active tasks' },
};

const alertDetails: Record<string, string> = {
  a1: 'SKU-8841 Wireless Mouse at 12 units — reorder level is 50. Immediate action required.',
  a2: 'TechParts Ltd INV-4456 duplicate detected. Both invoices for INR 32,000.',
  a3: 'AcmeCorp deal INR 15L — no activity in 21 days.',
  a4: 'Sneha Gupta overloaded with 2 high-priority tasks.',
};

const taskDetails: Record<string, string> = {
  t1: 'Scan 2,450 SKUs for items below reorder point.', t2: 'Match vendor invoices against POs. Verify GST.',
  t3: 'Score 23 new leads using BANT criteria.', t4: 'Complete Q2 performance reviews for 12 employees.',
  t5: 'Onboard 3 new logistics partners for Tier-2 expansion.', t6: 'Screen 50+ candidates for 3 senior engineer roles.',
};

const rmap: Record<string, number> = { core: 22, domain: 15, task: 9, alert: 7 };

function nodeColor(d: GraphNode, snMap: Record<string, string>): string {
  if (d.type === 'core') return '#3b82f6';
  if (d.domain) {
    const s = snMap[d.id];
    if (s === 'processing' || s === 'ok') return domainColors[d.domain] || '#64748b';
    if (s === 'warning') return '#f59e0b';
    if (s === 'critical' || s === 'error') return '#ef4444';
    return domainColors[d.domain] ? domainColors[d.domain] + '99' : '#64748b';
  }
  if (d.type === 'alert') return '#ef4444';
  return '#475569';
}

function nodeStroke(d: GraphNode, snMap: Record<string, string>): string {
  if (d.type === 'alert') return 'rgba(252,165,165,0.4)';
  if (d.domain && snMap[d.id] === 'processing') return '#60a5fa';
  return 'transparent';
}

let resizeTimer: any = null;

export default memo(function ForceGraph() {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const simRef = useRef<d3.Simulation<GraphNode, GraphLink> | null>(null);
  const nodeElRef = useRef<d3.Selection<SVGGElement, GraphNode, SVGGElement, unknown> | null>(null);
  const simNodesRef = useRef<GraphNode[]>([]);
  const nodes = useAppStore((s) => s.graphNodes);
  const links = useAppStore((s) => s.graphLinks);
  const layout = useAppStore((s) => s.graphLayout);
  const setGraphLayout = useAppStore((s) => s.setGraphLayout);
  const selectedNode = useAppStore((s) => s.selectedNode);
  const setSelectedNode = useAppStore((s) => s.setSelectedNode);
  const domainStatuses = useAppStore((s) => s.domainStatuses);
  const [dims, setDims] = useState({ w: 800, h: 600 });

  const statusRef = useRef<Record<string, string>>({});

  useEffect(() => {
    const map: Record<string, string> = {};
    domainStatuses.forEach((ds) => {
      const n = nodes.find((n2) => n2.domain === ds.domain);
      if (n) map[n.id] = ds.status;
    });
    statusRef.current = map;

    if (nodeElRef.current && simNodesRef.current.length > 0) {
      const sn = map;
      nodeElRef.current.selectAll<SVGCircleElement, GraphNode>('circle')
        .transition().duration(300)
        .attr('fill', (d) => nodeColor(d, sn))
        .attr('stroke', (d) => nodeStroke(d, sn))
        .attr('stroke-width', (d) => (d.type === 'alert' || (d.domain && sn[d.id] === 'processing')) ? 2 : 0);
    }
  }, [domainStatuses, nodes]);

  useEffect(() => {
    if (!containerRef.current) return;
    const obs = new ResizeObserver((entries) => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const { width, height } = entries[0].contentRect;
        setDims({ w: Math.max(width, 400), h: Math.max(height, 400) });
      }, 150);
    });
    obs.observe(containerRef.current);
    return () => { obs.disconnect(); clearTimeout(resizeTimer); };
  }, []);

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    const { w, h } = dims;
    svg.selectAll('*').remove();
    if (simRef.current) simRef.current.stop();

    const snMap = statusRef.current;

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.25, 4])
      .on('zoom', (e) => { g.attr('transform', e.transform); });
    // @ts-expect-error d3 zoom typing
    svg.call(zoom);
    svg.on('dblclick.zoom', null);

    const g = svg.append('g').attr('transform', `translate(${w / 2},${h / 2})`);

    const simNodes: GraphNode[] = nodes.map((n) => {
      const copy = { ...n };
      if (n.type === 'core') { copy.fx = 0; copy.fy = 0; }
      else {
        copy.fx = null as any; copy.fy = null as any;
        copy.x = (Math.random() - 0.5) * 250;
        copy.y = (Math.random() - 0.5) * 250;
      }
      return copy;
    });
    simNodesRef.current = simNodes;

    const simLinks: GraphLink[] = links.map((l) => ({
      source: l.source, target: l.target,
      active: (l as GraphLink).active, pulse: (l as GraphLink).pulse,
    }));

    if (layout === 'radial') {
      const dns = simNodes.filter((n) => n.type === 'domain');
      dns.forEach((d, i) => {
        const angle = (2 * Math.PI * i) / dns.length - Math.PI / 2;
        d.fx = Math.cos(angle) * 200; d.fy = Math.sin(angle) * 200;
      });
    }

    const sim = d3.forceSimulation<GraphNode>(simNodes)
      .force('charge', d3.forceManyBody().strength(-600))
      .force('link', d3.forceLink<GraphNode, GraphLink>(simLinks).id((d) => d.id).distance(140).strength(0.5))
      .force('center', d3.forceCenter(0, 0).strength(0.03))
      .force('collision', d3.forceCollide(35).strength(1.2))
      .alphaDecay(0.025);
    simRef.current = sim;

    const linkG = g.append('g').attr('class', 'links');
    linkG.selectAll<SVGLineElement, GraphLink>('line').data(simLinks).join('line')
      .attr('stroke', (d) => (d as GraphLink).active ? 'rgba(59,130,246,0.35)' : 'rgba(255,255,255,0.06)')
      .attr('stroke-width', (d) => (d as GraphLink).pulse ? 1.5 : 0.8)
      .attr('stroke-dasharray', (d) => (d as GraphLink).pulse ? '5 4' : 'none');

    const nodeG = g.append('g').attr('class', 'nodes');
    const nodeEl = nodeG.selectAll<SVGGElement, GraphNode>('g').data(simNodes).join('g')
      .style('cursor', 'pointer')
      .on('click', (_e: any, d: any) => { setSelectedNode(selectedNode?.id === d.id ? null : d); })
      .on('mouseenter', function (_e: any, d: any) {
        d3.select(this).select('circle').transition().duration(120)
          .attr('r', (d2: any) => (rmap[d2.type] || 8) * 1.4).attr('stroke', '#60a5fa').attr('stroke-width', 3);
      })
      .on('mouseleave', function (_e: any, d: any) {
        d3.select(this).select('circle').transition().duration(120)
          .attr('r', (d2: any) => rmap[d2.type] || 8)
          .attr('stroke', (d2: any) => nodeStroke(d2, snMap))
          .attr('stroke-width', (d2: any) => (d2.type === 'alert' || (d2.domain && snMap[d2.id] === 'processing')) ? 2 : 0);
      });

    nodeEl.call(d3.drag<SVGGElement, GraphNode>()
      .on('start', (e: any, d: any) => { if (!e.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
      .on('drag', (e: any, d: any) => { d.fx = e.x; d.fy = e.y; })
      .on('end', (e: any, d: any) => {
        if (!e.active) sim.alphaTarget(0);
        if (d.type !== 'core' && layout === 'force') { d.fx = null; d.fy = null; }
      }));

    nodeEl.append('circle')
      .attr('r', (d) => rmap[d.type])
      .attr('fill', (d) => nodeColor(d, snMap))
      .attr('stroke', (d) => nodeStroke(d, snMap))
      .attr('stroke-width', (d) => (d.type === 'alert' || (d.domain && snMap[d.id] === 'processing')) ? 2 : 0)
      .attr('style', (d) => {
        if (d.type === 'core') return 'filter: drop-shadow(0 0 8px rgba(59,130,246,0.5))';
        if (d.domain) return `filter: drop-shadow(0 0 4px ${domainColors[d.domain] || '#64748b'}44)`;
        return '';
      });

    nodeEl.append('text')
      .text((d) => d.label.length > 14 ? d.label.slice(0, 13) + '\u2026' : d.label)
      .attr('dy', (d) => rmap[d.type] + 16)
      .attr('text-anchor', 'middle')
      .attr('fill', 'rgba(255,255,255,0.3)')
      .attr('font-size', (d) => d.type === 'core' ? 13 : d.type === 'domain' ? 10 : 8)
      .attr('font-weight', (d) => d.type === 'core' ? 700 : 500)
      .attr('pointer-events', 'none');

    nodeElRef.current = nodeEl;

    sim.on('tick', () => {
      linkG.selectAll<SVGLineElement, GraphLink>('line')
        .attr('x1', (d) => (d.source as GraphNode).x!).attr('y1', (d) => (d.source as GraphNode).y!)
        .attr('x2', (d) => (d.target as GraphNode).x!).attr('y2', (d) => (d.target as GraphNode).y!);
      nodeEl.attr('transform', (d) => `translate(${d.x},${d.y})`);
    });

    return () => { sim.stop(); simRef.current = null; };
  }, [nodes, links, layout, dims, setSelectedNode, selectedNode]);

  const getNodeDetail = (d: GraphNode): string => {
    if (d.domain && domainDetails[d.domain]) return domainDetails[d.domain].subtitle;
    if (d.type === 'alert' && alertDetails[d.id]) return alertDetails[d.id];
    if (d.type === 'task' && taskDetails[d.id]) return taskDetails[d.id];
    return `${d.type} node`;
  };

  const detailNode = selectedNode;

  return (
    <div className="w-full h-full flex flex-col relative rounded-2xl border border-white/5 bg-black/30 backdrop-blur-sm overflow-hidden">
      <div className="flex items-center gap-3 p-3 border-b border-white/5 bg-black/20 shrink-0">
        <div className="flex bg-white/5 rounded-xl p-0.5">
          {(['force', 'radial'] as GraphLayout[]).map((l) => (
            <button key={l} onClick={() => setGraphLayout(l)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all duration-200 ${layout === l ? 'bg-blue-400/15 text-blue-300 shadow-[0_0_10px_rgba(59,130,246,0.1)]' : 'text-white/25 hover:text-white/50'}`}>
              {l === 'force' ? 'Force' : 'Radial'}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <span className="text-[10px] text-white/15">
          4 domains · {nodes.filter((n) => n.type === 'alert').length} alerts
        </span>
      </div>

      <div className="flex-1 flex relative min-h-0">
        <div ref={containerRef} className="flex-1 relative overflow-hidden">
          <svg ref={svgRef} className="w-full h-full" viewBox={`0 0 ${dims.w} ${dims.h}`} preserveAspectRatio="xMidYMid meet" />
        </div>

        {detailNode && detailNode.type !== 'core' && (
          <div className="w-72 shrink-0 border-l border-white/5 glass overflow-y-auto p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-3.5 h-3.5 rounded-full shadow-[0_0_8px_rgba(6,182,212,0.5)]" style={{ background: detailNode.domain ? domainColors[detailNode.domain] : detailNode.type === 'alert' ? '#ef4444' : '#64748b' }} />
                <span className="text-sm font-semibold text-white/80">{detailNode.label}</span>
              </div>
              <button onClick={() => setSelectedNode(null)} className="text-white/20 hover:text-white/60 transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            <p className="text-xs text-white/40 mb-3">{detailNode.type}</p>
            <p className="text-xs text-white/50">{getNodeDetail(detailNode)}</p>
          </div>
        )}
      </div>

      <div className="absolute bottom-3 left-3 glass rounded-xl px-3 py-1.5 flex gap-4 text-[10px] text-white/25">
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_6px_rgba(96,165,250,0.5)]"/> Core</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-cyan-400/70"/> Domain</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-white/20"/> Task</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.4)]"/> Alert</span>
      </div>
    </div>
  );
});
