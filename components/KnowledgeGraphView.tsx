'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Background, Controls, Handle, MiniMap, ReactFlow, type Node, type NodeProps, type NodeTypes, Position } from '@xyflow/react';
import { X } from 'lucide-react';
import '@xyflow/react/dist/style.css';
import type { ThreadNode } from '@/types/chat';
import { graphTransformer, type KnowledgeNodeData } from '@/utils/graphTransformer';
import styles from './KnowledgeGraphView.module.css';

export interface KnowledgeGraphViewProps { threads: readonly ThreadNode[]; onNodeSelect: (nodeId: string) => void; onClose: () => void; selectedNodeId?: string }

function KnowledgeNode({ data, selected }: NodeProps<Node<KnowledgeNodeData>>) {
  return <article className={`${styles.node} ${data.isRoot ? styles.root : ''} ${selected ? styles.selected : ''}`}>
    <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
    <span className={`${styles.badge} ${styles[data.category]}`}>{data.category}</span>
    <strong className={styles.label}>{data.label}</strong>
    <small className={styles.meta}>{data.messageCount} {data.messageCount === 1 ? 'message' : 'messages'}</small>
    <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
  </article>;
}
const nodeTypes: NodeTypes = { knowledge: KnowledgeNode };

export function KnowledgeGraphView({ threads, onNodeSelect, onClose, selectedNodeId }: KnowledgeGraphViewProps) {
  const graph = useMemo(() => graphTransformer(threads), [threads]);
  const [localSelected, setLocalSelected] = useState<string>();
  useEffect(() => { const close = (event: KeyboardEvent) => event.key === 'Escape' && onClose(); window.addEventListener('keydown', close); return () => window.removeEventListener('keydown', close); }, [onClose]);
  const select = useCallback((id: string) => { setLocalSelected(id); onNodeSelect(id); }, [onNodeSelect]);
  const selected = selectedNodeId ?? localSelected;
  const nodes = graph.nodes.map((node) => ({ ...node, selected: node.id === selected }));
  return <section className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="knowledge-map-title">
    <header className={styles.header}><div><span className={styles.eyebrow}>Knowledge map</span><h2 className={styles.heading} id="knowledge-map-title">Your branching atlas</h2></div><button type="button" className={styles.close} onClick={onClose} aria-label="Close knowledge map"><X size={19} /></button></header>
    <ReactFlow className={styles.flow} nodes={nodes} edges={graph.edges} nodeTypes={nodeTypes} onNodeClick={(_, node) => select(node.id)} onNodeDoubleClick={(_, node) => { select(node.id); onClose(); }} fitView fitViewOptions={{ padding: .22 }} minZoom={.25} maxZoom={1.6} nodesDraggable={false} proOptions={{ hideAttribution: true }}>
      <Background color="#d8d2c2" gap={28} /><MiniMap pannable zoomable nodeColor={(node) => node.data.isRoot ? '#1c1c19' : '#bd4528'} maskColor="#f4f1e8bb" /><Controls showInteractive={false} />
    </ReactFlow>
  </section>;
}
