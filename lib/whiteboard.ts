import type { Edge, Node, XYPosition } from '@xyflow/react';
import type { ChatTree, DynamicView } from './types';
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

export const categoryColor:Record<DynamicView,string>={chat:'#164839',glossary:'#a15c22',code:'#52527a',timeline:'#8b3f55'};
