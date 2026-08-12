'use client';
import {useCallback,useEffect,useMemo,useState} from 'react';
import {applyNodeChanges,Background,Controls,Handle,MiniMap,NodeToolbar,Position,ReactFlow,SelectionMode,type Node,type NodeProps,type OnNodesChange} from '@xyflow/react';
import {GitBranch,Link2,Plus,Tag} from 'lucide-react'; import '@xyflow/react/dist/style.css';
import Card from '@mui/material/Card'; import CardContent from '@mui/material/CardContent'; import IconButton from '@mui/material/IconButton'; import Chip from '@mui/material/Chip'; import Stack from '@mui/material/Stack'; import Typography from '@mui/material/Typography'; import InputBase from '@mui/material/InputBase'; import Paper from '@mui/material/Paper';
import type {ChatTree,DynamicView} from '@/lib/types'; import {categoryColor,mergeBoardPositions,visibleEdges} from '@/lib/whiteboard'; import {useTreeStore} from '@/store/tree-store';

interface BoardCardData extends Record<string,unknown>{title:string;excerpt?:string;category:DynamicView;tags:string[];onTitle(title:string):void;onBranch(text:string):void;onSibling():void;onConnect():void;connecting:boolean}
type BoardCardNode=Node<BoardCardData,'boardCard'>;

function BoardCard({data,selected}:NodeProps<BoardCardNode>){const [selectedText,setSelectedText]=useState('');const capture=()=>{const selection=window.getSelection();const text=selection?.toString().replace(/\s+/g,' ').trim()??'';setSelectedText(text)};
  return <Card variant="outlined" onMouseUp={capture} sx={{width:250,borderTop:4,borderTopColor:categoryColor[data.category],borderColor:selected?'primary.main':'divider',...(selected&&{boxShadow:4})}}>
  <NodeToolbar isVisible={selected||Boolean(selectedText)}>
    <Paper variant="outlined" sx={{display:'flex',gap:.5,p:.5,borderRadius:2}}>
      <IconButton size="small" title="Create child branch" aria-label="Create child branch" onClick={()=>data.onBranch(selectedText||'New child branch')}><GitBranch size={14}/></IconButton>
      <IconButton size="small" title="Create sibling branch" aria-label="Create sibling branch" onClick={data.onSibling}><Plus size={14}/></IconButton>
      <IconButton size="small" title="Connect to another card" aria-label="Connect to another card" color={data.connecting?'primary':'default'} onClick={data.onConnect}><Link2 size={14}/></IconButton>
      {selectedText&&<IconButton size="small" onClick={()=>data.onBranch(selectedText)}><Typography variant="caption" color="primary" sx={{fontWeight:700}}>Branch</Typography></IconButton>}
    </Paper>
  </NodeToolbar>
  <Handle type="target" position={Position.Left} style={{width:8,height:8,border:0,background:'var(--tractus-palette-divider)'}}/>
  <CardContent sx={{p:2,'&:last-child':{pb:2}}}>
    <Typography variant="overline" sx={{color:categoryColor[data.category],lineHeight:1,fontSize:'0.65rem'}}>{data.category==='chat'?'note':data.category}</Typography>
    <InputBase fullWidth value={data.title} onChange={e=>data.onTitle(e.target.value)} onKeyDown={e=>e.stopPropagation()} sx={{mt:.5,fontWeight:700,fontSize:'1rem',display:'block'}}/>
    {data.excerpt&&<Typography variant="body2" color="text.secondary" sx={{mt:1,display:'-webkit-box',WebkitLineClamp:3,WebkitBoxOrient:'vertical',overflow:'hidden'}}>{data.excerpt}</Typography>}
    {data.tags.length>0&&<Stack direction="row" sx={{flexWrap:'wrap',gap:.5,mt:1.5}}>{data.tags.map(tag=><Chip key={tag} size="small" icon={<Tag size={11}/>} label={tag}/>)}</Stack>}
  </CardContent>
  <Handle type="source" position={Position.Right} style={{width:8,height:8,border:0,background:'var(--tractus-palette-primary-main)'}}/>
</Card>}

const nodeTypes={boardCard:BoardCard};
export const treeToFlow=mergeBoardPositions;
export function KnowledgeGraph({tree,onSelect,onClose}:{tree:ChatTree;onSelect:(id:string)=>void;onClose:()=>void}){const updateNode=useTreeStore(s=>s.updateNode),createBranch=useTreeStore(s=>s.createBranch),connectNodes=useTreeStore(s=>s.connectNodes),disconnectNodes=useTreeStore(s=>s.disconnectNodes),removeNodes=useTreeStore(s=>s.removeNodes);const [connecting,setConnecting]=useState<string|null>(null);const makeNodes=useCallback(()=>mergeBoardPositions(tree).map(node=>({...node,type:'boardCard',data:{title:tree.nodes[node.id].title,excerpt:tree.nodes[node.id].excerpt,category:tree.nodes[node.id].view,tags:tree.nodes[node.id].tags??[],onTitle:(title:string)=>updateNode(node.id,{title}),onBranch:(text:string)=>createBranch(node.id,text),onSibling:()=>createBranch(tree.nodes[node.id].parentId??tree.rootId,'New sibling branch'),onConnect:()=>setConnecting(current=>current===node.id?null:node.id),connecting:connecting===node.id}} as BoardCardNode)),[tree,updateNode,createBranch,connecting]);const [nodes,setNodes]=useState<BoardCardNode[]>(makeNodes);useEffect(()=>{let active=true;queueMicrotask(()=>{if(active)setNodes(makeNodes())});return()=>{active=false}},[makeNodes]);const edges=useMemo(()=>visibleEdges(tree),[tree]);const onNodesChange:OnNodesChange<BoardCardNode>=changes=>setNodes(current=>applyNodeChanges(changes,current));useEffect(()=>{const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){if(connecting)setConnecting(null);else onClose()}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[connecting,onClose]);
return <ReactFlow<BoardCardNode> nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onNodeDragStop={(_,node)=>updateNode(node.id,{position:node.position})} onNodeClick={(_,node)=>{if(connecting&&connecting!==node.id){connectNodes(connecting,node.id);setConnecting(null)}else onSelect(node.id)}} onNodesDelete={deleted=>removeNodes(deleted.map(node=>node.id))} onEdgesDelete={deleted=>deleted.filter(edge=>edge.id.startsWith('link:')).forEach(edge=>disconnectNodes(edge.source,edge.target))} fitView fitViewOptions={{padding:.22}} minZoom={.2} maxZoom={2} panOnScroll selectionOnDrag panOnDrag={[1,2]} selectionMode={SelectionMode.Partial} multiSelectionKeyCode={['Meta','Control']} deleteKeyCode={['Backspace','Delete']} proOptions={{hideAttribution:true}}><Background color="var(--tractus-palette-divider)" gap={24}/><MiniMap pannable zoomable nodeColor={node=>categoryColor[(node.data.category as DynamicView)??'chat']} maskColor="var(--tractus-palette-background-default)"/><Controls showInteractive/>
  <Paper variant="outlined" sx={{position:'absolute',bottom:20,left:'50%',transform:'translateX(-50%)',zIndex:10,px:1.5,py:1,borderRadius:5}}>
    <Typography variant="caption" color="text.secondary" sx={{display:'flex',alignItems:'center',gap:.5}}><Plus size={12}/> Drag cards · Shift-drag to select · {connecting?'Choose a destination':'Link from the card toolbar'}</Typography>
  </Paper>
</ReactFlow>}
