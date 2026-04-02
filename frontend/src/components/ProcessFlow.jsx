import React, { useCallback, useMemo } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  MarkerType,
  useNodesState,
  useEdgesState,
  addEdge,
} from 'reactflow';

const statusColors = {
  blocked: { bg: '#fef2f2', border: '#ef4444', text: '#dc2626' },
  'in-progress': { bg: '#eff6ff', border: '#3b82f6', text: '#2563eb' },
  done: { bg: '#f0fdf4', border: '#22c55e', text: '#16a34a' },
};

const priorityDots = {
  low: '#94a3b8',
  medium: '#3b82f6',
  high: '#f59e0b',
  critical: '#ef4444',
};

// Custom node component
function WorkItemNode({ data }) {
  const colors = statusColors[data.status] || statusColors['in-progress'];
  const priorityColor = priorityDots[data.priority] || priorityDots.medium;

  return (
    <div
      className="rounded-xl shadow-md min-w-[200px] max-w-[240px]"
      style={{
        background: colors.bg,
        border: `2px solid ${colors.border}`,
        padding: '10px 14px',
        fontFamily: 'sans-serif',
      }}
    >
      {/* Title row */}
      <div className="flex items-center gap-1.5 mb-1">
        <div
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ background: priorityColor }}
          title={`Priority: ${data.priority}`}
        />
        <span
          className="font-semibold text-sm leading-tight truncate"
          style={{ color: colors.text }}
          title={data.title}
        >
          {data.title}
        </span>
      </div>

      {/* Status badge */}
      <div className="mb-2">
        <span
          className="text-xs font-medium px-2 py-0.5 rounded-full"
          style={{ background: colors.border + '22', color: colors.text }}
        >
          {data.status === 'in-progress' ? 'In Progress' : data.status.charAt(0).toUpperCase() + data.status.slice(1)}
        </span>
      </div>

      {/* Progress bar */}
      <div className="mb-2">
        <div className="flex justify-between text-xs mb-0.5" style={{ color: '#64748b' }}>
          <span>Progress</span>
          <span style={{ fontWeight: 600 }}>{data.progress}%</span>
        </div>
        <div style={{ background: '#e2e8f0', borderRadius: '9999px', height: '5px' }}>
          <div
            style={{
              width: `${data.progress}%`,
              background: colors.border,
              height: '5px',
              borderRadius: '9999px',
              transition: 'width 0.3s',
            }}
          />
        </div>
      </div>

      {/* Assignee */}
      {data.assignee && (
        <div className="text-xs" style={{ color: '#64748b' }}>
          <span>👤 {data.assignee}</span>
        </div>
      )}
    </div>
  );
}

const nodeTypes = { workItem: WorkItemNode };

// Auto-layout nodes in a DAG-like fashion
function layoutNodes(items, deps) {
  if (items.length === 0) return [];

  // Build adjacency for level assignment
  const inDegree = new Map();
  const adj = new Map();

  items.forEach(item => {
    inDegree.set(item.id, 0);
    adj.set(item.id, []);
  });

  deps.forEach(dep => {
    if (adj.has(dep.predecessor_id) && inDegree.has(dep.successor_id)) {
      adj.get(dep.predecessor_id).push(dep.successor_id);
      inDegree.set(dep.successor_id, (inDegree.get(dep.successor_id) || 0) + 1);
    }
  });

  // BFS to assign levels
  const levels = new Map();
  const queue = [];

  inDegree.forEach((deg, id) => {
    if (deg === 0) {
      queue.push(id);
      levels.set(id, 0);
    }
  });

  while (queue.length > 0) {
    const current = queue.shift();
    const currentLevel = levels.get(current) || 0;
    (adj.get(current) || []).forEach(next => {
      const nextLevel = Math.max(levels.get(next) || 0, currentLevel + 1);
      levels.set(next, nextLevel);
      queue.push(next);
    });
  }

  // Group items by level
  const levelGroups = new Map();
  items.forEach(item => {
    const level = levels.get(item.id) || 0;
    if (!levelGroups.has(level)) levelGroups.set(level, []);
    levelGroups.get(level).push(item);
  });

  // Position nodes
  const NODE_WIDTH = 260;
  const NODE_HEIGHT = 140;
  const H_GAP = 60;
  const V_GAP = 80;

  const nodes = [];
  levelGroups.forEach((groupItems, level) => {
    const totalHeight = groupItems.length * NODE_HEIGHT + (groupItems.length - 1) * V_GAP;
    const startY = -totalHeight / 2;

    groupItems.forEach((item, idx) => {
      nodes.push({
        id: String(item.id),
        type: 'workItem',
        position: {
          x: level * (NODE_WIDTH + H_GAP),
          y: startY + idx * (NODE_HEIGHT + V_GAP),
        },
        data: {
          title: item.title,
          status: item.status,
          priority: item.priority,
          progress: item.progress,
          assignee: item.assignee_username,
        },
      });
    });
  });

  return nodes;
}

export default function ProcessFlow({ workItems = [], dependencies = [] }) {
  const initialNodes = useMemo(
    () => layoutNodes(workItems, dependencies),
    [workItems, dependencies]
  );

  const initialEdges = useMemo(() =>
    dependencies.map(dep => ({
      id: `dep-${dep.id}`,
      source: String(dep.predecessor_id),
      target: String(dep.successor_id),
      label: dep.type === 'full' ? 'Full (100%)' : `Partial (${dep.threshold}%)`,
      labelStyle: { fontSize: 10, fill: '#64748b' },
      labelBgStyle: { fill: '#f8fafc', fillOpacity: 0.9 },
      labelBgPadding: [4, 2],
      style: {
        stroke: dep.type === 'full' ? '#6366f1' : '#f59e0b',
        strokeWidth: 2,
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: dep.type === 'full' ? '#6366f1' : '#f59e0b',
      },
      animated: dep.type === 'partial',
    })),
    [dependencies]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Update when props change
  React.useEffect(() => {
    setNodes(layoutNodes(workItems, dependencies));
  }, [workItems, dependencies]);

  React.useEffect(() => {
    setEdges(initialEdges);
  }, [initialEdges]);

  if (workItems.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-slate-50 rounded-xl border border-slate-200 text-slate-400">
        No work items to display
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Legend */}
      <div className="flex items-center gap-6 mb-3 px-1 flex-wrap">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Legend:</span>
        {Object.entries(statusColors).map(([status, colors]) => (
          <div key={status} className="flex items-center gap-1.5">
            <div
              className="w-4 h-4 rounded border-2"
              style={{ background: colors.bg, borderColor: colors.border }}
            />
            <span className="text-xs text-slate-600 capitalize">
              {status === 'in-progress' ? 'In Progress' : status.charAt(0).toUpperCase() + status.slice(1)}
            </span>
          </div>
        ))}
        <div className="flex items-center gap-3 ml-2 border-l pl-3 border-slate-200">
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-0.5 bg-indigo-500" />
            <span className="text-xs text-slate-600">Full dep</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-0.5 bg-amber-400 border-dashed" style={{ borderTop: '2px dashed #f59e0b' }} />
            <span className="text-xs text-slate-600">Partial dep</span>
          </div>
        </div>
        <div className="flex items-center gap-3 ml-2 border-l pl-3 border-slate-200">
          <span className="text-xs text-slate-500 font-semibold">Priority:</span>
          {Object.entries(priorityDots).map(([p, color]) => (
            <div key={p} className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
              <span className="text-xs text-slate-600 capitalize">{p}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Flow */}
      <div className="flex-1 rounded-xl border border-slate-200 overflow-hidden bg-white" style={{ minHeight: 400 }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.3}
          maxZoom={2}
          attributionPosition="bottom-right"
        >
          <Background color="#e2e8f0" gap={20} />
          <Controls />
          <MiniMap
            nodeColor={(node) => {
              const colors = statusColors[node.data?.status] || statusColors['in-progress'];
              return colors.border;
            }}
            maskColor="rgba(248, 250, 252, 0.8)"
          />
        </ReactFlow>
      </div>
    </div>
  );
}
