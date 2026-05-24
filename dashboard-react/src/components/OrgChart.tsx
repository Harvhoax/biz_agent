import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { EMPLOYEES } from '../data/mock-data';
import type { OrgNode } from '../types';

function buildOrgTree(): OrgNode {
  const ceo: OrgNode = { name: 'CEO', role: 'Chief Executive Officer', dept: 'Executive', perf: 5, children: [] };
  const cto: OrgNode = { name: 'CTO', role: 'Chief Technology Officer', dept: 'Executive', perf: 5, children: [] };
  ceo.children?.push({ name: 'Neha Kapoor', role: 'VP Product', dept: 'Product', perf: 4.8, children: [
    { name: 'Arjun Patel', role: 'Product Manager', dept: 'Product', perf: 3.8 },
    { name: 'Rohan Das', role: 'Marketing Specialist', dept: 'Marketing', perf: 3.9 },
  ]});
  ceo.children?.push({ name: 'Meera Iyer', role: 'Sales Lead', dept: 'Sales', perf: 4.6, children: [
    { name: 'Ananya Rao', role: 'Account Executive', dept: 'Sales', perf: 4.1 },
  ]});
  ceo.children?.push({ name: 'Anita Desai', role: 'Finance Head', dept: 'Finance', perf: 4.0, children: [
    { name: 'Karan Joshi', role: 'Finance Analyst', dept: 'Finance', perf: 3.5 },
  ]});
  ceo.children?.push({ name: 'Rajesh Kumar', role: 'HR Head', dept: 'HR', perf: 4.0, children: [
    { name: 'Sneha Gupta', role: 'HR Business Partner', dept: 'HR', perf: 4.0 },
  ]});
  ceo.children?.push({ name: 'Suresh Nair', role: 'Ops Head', dept: 'Operations', perf: 4.2, children: [
    { name: 'Amit Verma', role: 'Operations Manager', dept: 'Operations', perf: 4.3 },
  ]});
  cto.children?.push({ name: 'Rahul Mehta', role: 'Engineering Manager', dept: 'Engineering', perf: 4.4, children: [
    { name: 'Priya Sharma', role: 'Sr Software Engineer', dept: 'Engineering', perf: 4.2 },
    { name: 'Vikram Singh', role: 'DevOps Engineer', dept: 'Engineering', perf: 4.5 },
    { name: 'Divya Menon', role: 'Junior Engineer', dept: 'Engineering', perf: 3.2 },
  ]});
  const root: OrgNode = { name: 'Board', role: 'Board of Directors', dept: 'Executive', perf: 5, children: [ceo, cto] };
  return root;
}

export default function OrgChart() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.innerHTML = '';

    const root = d3.hierarchy<OrgNode>(buildOrgTree());
    const w = el.clientWidth;
    const h = 500;
    const dx = 30, dy = 180;

    const svg = d3.select(el).append('svg')
      .attr('viewBox', `0 0 ${w} ${h}`)
      .attr('width', w).attr('height', h);

    const g = svg.append('g').attr('transform', `translate(${w / 2},40)`);

    const tree = d3.tree<OrgNode>().size([w - 100, h - 100]);
    const treeData = tree(root);

    const link = g.append('g').attr('fill', 'none').attr('stroke', '#334155').attr('stroke-width', 1.5)
      .selectAll('path').data(treeData.links()).join('path')
      .attr('d', d3.linkVertical<d3.HierarchyPointLink<OrgNode>, d3.HierarchyPointNode<OrgNode>>()
        .x((d) => d.x).y((d) => d.y));

    const node = g.append('g').selectAll('g').data(treeData.descendants()).join('g')
      .attr('transform', (d) => `translate(${d.x},${d.y})`);

    node.append('rect')
      .attr('x', -60).attr('y', -20).attr('width', 120).attr('height', 50)
      .attr('rx', 8)
      .attr('fill', '#1e293b')
      .attr('stroke', (d) => d.depth <= 1 ? '#3b82f6' : '#334155')
      .attr('stroke-width', (d) => d.depth <= 1 ? 1.5 : 0.5);

    node.append('text').text((d) => d.data.name).attr('text-anchor', 'middle').attr('dy', '-5')
      .attr('fill', (d) => d.depth <= 1 ? '#93c5fd' : '#e2e8f0').attr('font-size', '11px').attr('font-weight', '500');

    node.append('text').text((d) => d.data.role).attr('text-anchor', 'middle').attr('dy', '10')
      .attr('fill', '#64748b').attr('font-size', '9px');

    node.append('title').text((d) => `${d.data.name}\n${d.data.role}\n${d.data.dept}\nPerf: ${d.data.perf}`);

  }, []);

  return <div ref={containerRef} className="w-full overflow-x-auto bg-slate-900/30 rounded-xl border border-slate-800 p-4" />;
}
