'use client';
import {useEffect,useMemo,useState} from 'react'; import {ChevronRight,GitFork,Maximize2,Network,PanelRightClose,RotateCcw,X} from 'lucide-react'; import {useTreeStore} from '@/store/tree-store'; import {Button} from './ui/button'; import {ChatPanel} from './chat-panel'; import {GlossaryView,CodeView,TimelineView} from './dynamic-views'; import {KnowledgeGraph} from './knowledge-graph'; import {ThemeToggle} from './theme-toggle'; import type {ChatNode,DynamicView} from '@/lib/types';
import {KnowledgePanel} from './knowledge-panel';

interface Crumb{id:string;title:string}
function chainOf(node:ChatNode|undefined,nodes:Record<string,ChatNode>):Crumb[]{const chain:Crumb[]=[];let n=node;while(n){chain.unshift({id:n.id,title:n.title});n=n.parentId?nodes[n.parentId]:undefined}return chain}

export function Workspace(){
  const store=useTreeStore();
  const [graph,setGraph]=useState(false);
  const [inspector,setInspector]=useState(true);
  const [mainId,setMainId]=useState(store.activeId);
  const [panelId,setPanelId]=useState<string|null>(null);
  const [syncedHydration,setSyncedHydration]=useState(false);
  useEffect(()=>{useTreeStore.persist.rehydrate()},[]);
  if(store.hydrated&&!syncedHydration){setSyncedHydration(true);setMainId(store.activeId)}

  const node=store.nodes[mainId]||store.nodes[store.rootId];
  const panelNode=panelId?store.nodes[panelId]:null;
  const crumbs=useMemo(()=>chainOf(node,store.nodes),[node,store.nodes]);
  const panelCrumbs=useMemo(()=>panelNode?chainOf(panelNode,store.nodes):[],[panelNode,store.nodes]);

  const goTo=(id:string)=>{store.setActive(id);setMainId(id);setPanelId(null)};
  const dismissPanel=()=>{setPanelId(null);store.setActive(mainId)};

  if(!node)return null;
  const View=node.view==='glossary'?GlossaryView:node.view==='code'?CodeView:node.view==='timeline'?TimelineView:null;

  return <main className="h-dvh overflow-hidden bg-background p-0 sm:p-3"><div className="flex h-full flex-col overflow-hidden border-border bg-surface shadow-sm sm:rounded-2xl sm:border">
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4 sm:px-6">
      <button onClick={()=>goTo(store.rootId)} className="group flex items-center gap-2.5" aria-label="Open root thread"><span className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-accent-foreground shadow-sm transition-transform group-hover:-rotate-6"><GitFork className="h-4 w-4"/></span><span><span className="block text-lg font-semibold leading-none text-foreground">Tractus</span><span className="hidden text-[9px] font-semibold uppercase tracking-wider text-muted sm:block">Connected thinking</span></span></button>
      <nav className="absolute left-1/2 top-[4.75rem] z-10 flex max-w-[65vw] -translate-x-1/2 items-center rounded-full border border-border bg-surface px-3 py-1.5 shadow-sm sm:static sm:max-w-none sm:translate-x-0 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">{crumbs.map((c,i)=><span key={c.id} className="flex min-w-0 items-center text-xs text-muted">{i>0&&<ChevronRight className="mx-1 h-3 w-3 sm:mx-2"/>}<button className="max-w-24 truncate font-medium text-foreground hover:text-accent-text sm:max-w-40" onClick={()=>goTo(c.id)}>{c.title}</button></span>)}</nav>
      <div className="flex items-center gap-1.5"><ThemeToggle/><Button variant="ghost" className="hidden h-9 px-3 xl:inline-flex" onClick={()=>setInspector(v=>!v)} aria-label="Toggle inspector"><PanelRightClose className="h-4 w-4"/></Button><Button variant="outline" className="h-9" onClick={()=>setGraph(true)}><Network className="h-4 w-4"/><span className="hidden sm:inline">Map</span></Button></div>
    </header>
    <div className="relative flex min-h-0 flex-1 overflow-hidden">
      <aside className="relative hidden w-64 shrink-0 border-r border-border bg-surface-2/40 p-4 lg:block"><p className="mb-3 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted">Conversation tree</p><Tree id={store.rootId} depth={0} activeId={mainId} onSelect={goTo}/><button onClick={()=>{store.reset();setMainId(store.rootId);setPanelId(null)}} className="absolute bottom-5 flex items-center gap-2 px-2 text-xs text-muted hover:text-foreground"><RotateCcw className="h-3 w-3"/>Reset workspace</button></aside>
      <section className="min-w-0 flex-1 bg-background"><ChatPanel key={node.id} node={node} onBranch={setPanelId}/></section>
      {inspector&&<aside className="hidden w-[360px] shrink-0 overflow-y-auto border-l border-border bg-surface-2/30 p-6 xl:block"><div className="mb-6"><span className="text-[10px] font-semibold uppercase tracking-wider text-accent-text">Branch lens</span><h2 className="mt-2 text-2xl font-semibold leading-tight text-foreground">{node.title}</h2>{node.excerpt&&<blockquote className="mt-4 rounded-lg border border-border bg-surface p-4 text-sm italic leading-6 text-muted">&ldquo;{node.excerpt}&rdquo;</blockquote>}</div><div className="mb-6 grid grid-cols-4 gap-1 rounded-lg bg-surface-2 p-1">{(['chat','glossary','code','timeline'] as DynamicView[]).map(v=><button key={v} onClick={()=>store.setView(node.id,v)} className={`rounded-md px-1 py-2 text-[10px] font-semibold uppercase tracking-wide transition ${node.view===v?'bg-surface text-accent-text shadow-sm':'text-muted hover:text-foreground'}`}>{v}</button>)}</div>{View&&<div className="mb-6"><View node={node}/></div>}<KnowledgePanel node={node}/></aside>}
      {panelNode&&<BranchPanel node={panelNode} crumbs={panelCrumbs} onExpand={()=>goTo(panelNode.id)} onDismiss={dismissPanel} onBranch={setPanelId}/>}
    </div>
  </div>
  {graph&&<div className="fixed inset-0 z-50 bg-background" role="dialog" aria-modal="true" aria-label="Knowledge map"><div className="absolute left-5 top-5 z-10 rounded-xl border border-border bg-surface px-5 py-3 shadow-lg sm:left-8 sm:top-8"><span className="text-[9px] font-semibold uppercase tracking-wider text-accent-text">Knowledge map</span><h2 className="text-xl font-semibold text-foreground sm:text-2xl">Your branching atlas</h2></div><Button aria-label="Close knowledge map" className="absolute right-5 top-5 z-10 h-11 w-11 p-0 sm:right-8 sm:top-8" onClick={()=>setGraph(false)}><X/></Button><KnowledgeGraph tree={{rootId:store.rootId,nodes:store.nodes}} onClose={()=>setGraph(false)} onSelect={id=>{goTo(id);setGraph(false)}}/></div>}</main>;
}

function BranchPanel({node,crumbs,onExpand,onDismiss,onBranch}:{node:ChatNode;crumbs:Crumb[];onExpand:()=>void;onDismiss:()=>void;onBranch:(id:string)=>void}){
  return <div className="side-panel-in absolute inset-y-0 right-0 z-30 flex w-[380px] max-w-[85%] flex-col overflow-hidden border-l border-border bg-surface shadow-2xl" role="dialog" aria-label={`Branch preview: ${node.title}`}>
    <div className="flex shrink-0 items-start justify-between gap-2 border-b border-border px-4 py-3">
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-1 text-[10px] text-muted">{crumbs.map((c,i)=><span key={c.id} className="flex min-w-0 items-center gap-1"><span className="truncate">{c.title}</span>{i<crumbs.length-1&&<ChevronRight className="h-2.5 w-2.5 shrink-0"/>}</span>)}</div>
        <h3 className="mt-1 truncate text-sm font-semibold text-foreground">{node.title}</h3>
        {node.excerpt&&<blockquote className="mt-2 line-clamp-2 rounded-md border border-border bg-surface-2 px-2.5 py-1.5 text-xs italic leading-4 text-muted">&ldquo;{node.excerpt}&rdquo;</blockquote>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button onClick={onExpand} aria-label="Expand to main view" title="Expand to main view" className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-foreground"><Maximize2 className="h-3.5 w-3.5"/></button>
        <button onClick={onDismiss} aria-label="Dismiss branch panel" title="Dismiss" className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-foreground"><X className="h-3.5 w-3.5"/></button>
      </div>
    </div>
    <div className="min-h-0 flex-1"><ChatPanel key={node.id} node={node} onBranch={onBranch} compact/></div>
  </div>;
}

function Tree({id,depth,activeId,onSelect}:{id:string;depth:number;activeId:string;onSelect:(id:string)=>void}){const n=useTreeStore(s=>s.nodes[id]);if(!n)return null;return <div><button onClick={()=>onSelect(id)} style={{paddingLeft:9+depth*14}} className={`mb-1 w-full truncate rounded-lg py-2.5 pr-2 text-left text-sm transition ${activeId===id?'bg-surface font-semibold text-accent-text shadow-sm ring-1 ring-border':'text-muted hover:bg-surface/70 hover:text-foreground'}`}>{n.title}</button>{n.children.map(c=><Tree key={c} id={c} depth={depth+1} activeId={activeId} onSelect={onSelect}/>)}</div>}
