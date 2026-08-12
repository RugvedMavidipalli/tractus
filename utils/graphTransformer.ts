import { MarkerType, Position, type Edge, type Node } from '@xyflow/react';
import type { ThreadCategory, ThreadNode } from '@/types/chat';

export interface KnowledgeNodeData extends Record<string, unknown> {
  label: string;
  category: ThreadCategory;
  messageCount: number;
  isRoot: boolean;
}

export interface GraphLayoutOptions {
  horizontalGap?: number;
  verticalGap?: number;
  nodeWidth?: number;
  nodeHeight?: number;
}

export interface FlowGraph { nodes: Node<KnowledgeNodeData>[]; edges: Edge[] }

const defaults: Required<GraphLayoutOptions> = {
  horizontalGap: 112, verticalGap: 36, nodeWidth: 224, nodeHeight: 92,
};

/** Convert a flat collection into a deterministic, non-overlapping forest. */
export function graphTransformer(threads: readonly ThreadNode[], options: GraphLayoutOptions = {}): FlowGraph {
  const layout = { ...defaults, ...options };
  const byId = new Map(threads.map((thread) => [thread.id, thread]));
  const inputIndex = new Map(threads.map((thread, index) => [thread.id, index]));
  const children = new Map<string, ThreadNode[]>();
  const roots: ThreadNode[] = [];

  for (const thread of threads) {
    if (thread.parentId && byId.has(thread.parentId) && thread.parentId !== thread.id) {
      const siblings = children.get(thread.parentId) ?? [];
      siblings.push(thread);
      children.set(thread.parentId, siblings);
    } else roots.push(thread);
  }
  const byInput = (a: ThreadNode, b: ThreadNode) => (inputIndex.get(a.id) ?? 0) - (inputIndex.get(b.id) ?? 0);
  roots.sort(byInput);
  children.forEach((siblings) => siblings.sort(byInput));

  const unit = layout.nodeHeight + layout.verticalGap;
  const visiting = new Set<string>();
  const measured = new Map<string, number>();
  const measure = (id: string): number => {
    const known = measured.get(id);
    if (known !== undefined) return known;
    if (visiting.has(id)) return 1;
    visiting.add(id);
    const height = Math.max(1, (children.get(id) ?? []).filter((child) => !visiting.has(child.id)).reduce((sum, child) => sum + measure(child.id), 0));
    visiting.delete(id);
    measured.set(id, height);
    return height;
  };

  const nodes: Node<KnowledgeNodeData>[] = [];
  const edges: Edge[] = [];
  const placed = new Set<string>();
  const place = (thread: ThreadNode, depth: number, top: number, ancestors: Set<string>) => {
    if (placed.has(thread.id)) return;
    placed.add(thread.id);
    const span = measure(thread.id);
    nodes.push({
      id: thread.id, type: 'knowledge', sourcePosition: Position.Right, targetPosition: Position.Left,
      position: { x: depth * (layout.nodeWidth + layout.horizontalGap), y: top * unit + ((span - 1) * unit) / 2 },
      width: layout.nodeWidth,
      data: { label: thread.highlightedText.trim() || 'Untitled thread', category: thread.category, messageCount: thread.messages.length, isRoot: !thread.parentId || !byId.has(thread.parentId) },
    });
    let childTop = top;
    const nextAncestors = new Set(ancestors).add(thread.id);
    for (const child of children.get(thread.id) ?? []) {
      if (nextAncestors.has(child.id)) continue;
      edges.push({ id: `${thread.id}→${child.id}`, source: thread.id, target: child.id, type: 'smoothstep', markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14 } });
      place(child, depth + 1, childTop, nextAncestors);
      childTop += measure(child.id);
    }
  };

  let forestTop = 0;
  for (const root of roots) { place(root, 0, forestTop, new Set()); forestTop += measure(root.id) + 1; }
  for (const thread of threads) {
    if (!placed.has(thread.id)) { place(thread, 0, forestTop, new Set()); forestTop += measure(thread.id) + 1; }
  }
  return { nodes, edges };
}

export const treeToFlow = graphTransformer;
