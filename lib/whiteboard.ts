import type { Edge, Node, XYPosition } from '@xyflow/react';
import type { ChatNode, ChatTree, DynamicView } from './types';
import { graphTransformer } from './graph-transformer';

export interface BoardEdge { id:string; source:string; target:string; kind:'tree'|'link' }
export type BoardPositions = Record<string, XYPosition>;

export function mergeBoardPositions(tree:ChatTree, saved:BoardPositions={}):Node[]{
  return graphTransformer(tree).nodes.map(node=>({...node,position:saved[node.id]??tree.nodes[node.id].position??node.position}));
}

export function treeEdges(tree:ChatTree):BoardEdge[]{
  return Object.values(tree.nodes).filter(node=>node.parentId&&tree.nodes[node.parentId]).map(node=>({id:`tree:${node.parentId}:${node.id}`,source:node.parentId!,target:node.id,kind:'tree'}));
}

export function addBoardEdge(edges:BoardEdge[],source:string,target:string):BoardEdge[]{
  if(source===target||edges.some(edge=>(edge.source===source&&edge.target===target)||(edge.source===target&&edge.target===source)))return edges;
  return [...edges,{id:`link:${source}:${target}`,source,target,kind:'link'}];
}

export function linkEdges(tree:ChatTree):BoardEdge[]{return Object.values(tree.nodes).flatMap(node=>(node.links??[]).filter(target=>tree.nodes[target]).map(target=>({id:`link:${node.id}:${target}`,source:node.id,target,kind:'link' as const})))}
export function visibleEdges(tree:ChatTree,links:BoardEdge[]=linkEdges(tree)):Edge[]{
  const ids=new Set(Object.keys(tree.nodes));
  return [...treeEdges(tree),...links.filter(edge=>edge.kind==='link'&&ids.has(edge.source)&&ids.has(edge.target))].map(edge=>({id:edge.id,source:edge.source,target:edge.target,type:'smoothstep',animated:edge.kind==='link',className:`board-edge board-edge--${edge.kind}`}));
}

export const categoryColor:Record<DynamicView,string>={chat:'#6366f1',glossary:'#d97706',code:'#7c3aed',timeline:'#e11d48'};

export function removeSubtree(tree:ChatTree,ids:string[]):Record<string,ChatNode>{
  const remove=new Set<string>();
  const collect=(id:string)=>{if(id===tree.rootId||remove.has(id)||!tree.nodes[id])return;remove.add(id);tree.nodes[id].children.forEach(collect)};
  ids.forEach(collect);
  return Object.fromEntries(Object.entries(tree.nodes).filter(([id])=>!remove.has(id)).map(([id,n])=>[id,{...n,children:n.children.filter(c=>!remove.has(c)),links:(n.links??[]).filter(c=>!remove.has(c))}]));
}
