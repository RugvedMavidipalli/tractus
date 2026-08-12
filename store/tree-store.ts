'use client';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { ChatMessage, ChatNode, ChatTree, DynamicView, NoteBlock, SourceMetadata } from '@/lib/types';
import { classifyText } from '@/lib/classify';
import { localDateKey, normalizeTag, parseWikiLinks } from '@/lib/knowledge';

const now = Date.now();
const root: ChatNode = { id:'root', parentId:null, title:'The shape of knowledge', view:'chat', createdAt:now, updatedAt:now, children:['systems'], messages:[
  {id:'welcome-u',role:'user',content:'How do complex systems stay resilient?',createdAt:now},
  {id:'welcome-a',role:'assistant',content:'Resilient systems combine diversity, feedback loops, redundancy, and graceful degradation. Select any phrase to branch into a focused line of inquiry.',createdAt:now+1}
]};
const systems: ChatNode = {id:'systems',parentId:'root',title:'Feedback loops',excerpt:'feedback loops',view:'timeline',createdAt:now+2,updatedAt:now+2,children:[],messages:[{id:'seed',role:'assistant',content:'A feedback loop returns part of a system’s output as input. Negative loops stabilize; positive loops amplify change.',createdAt:now+2}]};
const initial: ChatTree = {rootId:'root',nodes:{root,systems}};
interface TreeState extends ChatTree { activeId:string; hydrated:boolean; tutorMode:boolean; setHydrated(v:boolean):void; setActive(id:string):void; toggleTutorMode():void; addMessage(id:string,message:ChatMessage):void; replaceMessages(id:string,messages:ChatMessage[]):void; createBranch(parentId:string,excerpt:string):string; setView(id:string,view:DynamicView):void; updateNode(id:string,patch:Partial<Pick<ChatNode,'title'|'position'|'tags'>>):void; connectNodes(source:string,target:string):void; disconnectNodes(source:string,target:string):void; removeNodes(ids:string[]):void; updateBlocks(id:string,blocks:NoteBlock[]):void; setTags(id:string,tags:string[]):void; toggleFavorite(id:string):void; togglePinned(id:string):void; setSources(id:string,sources:SourceMetadata[]):void; setLinks(id:string,links:string[]):void; getOrCreateDailyNote(date?:string):string; createInboxNote(title?:string):string; reset():void }
const uid = () => crypto.randomUUID();
const validViews: DynamicView[] = ['chat', 'glossary', 'code', 'timeline'];
async function refineView(id: string, excerpt: string) {
  try {
    const res = await fetch('/api/classify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: excerpt }) });
    if (!res.ok) return;
    const data: unknown = await res.json().catch(() => null);
    if (!data || typeof data !== 'object') return;
    const view = (data as { view?: unknown }).view;
    if (typeof view !== 'string' || !validViews.includes(view as DynamicView)) return;
    const current = useTreeStore.getState().nodes[id];
    if (current && current.view !== view) useTreeStore.getState().setView(id, view as DynamicView);
  } catch {
    // network error or timeout — keep the regex-based default
  }
}
export const useTreeStore = create<TreeState>()(persist((set,get)=>({
  ...initial, activeId:'root', hydrated:false, tutorMode:false, setHydrated:(hydrated)=>set({hydrated}),
  setActive:(activeId)=>set({activeId}),
  toggleTutorMode:()=>set(s=>({tutorMode:!s.tutorMode})),
  addMessage:(id,message)=>set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],messages:[...s.nodes[id].messages,message],updatedAt:Date.now()}}})),
  replaceMessages:(id,messages)=>set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],messages,updatedAt:Date.now()}}})),
  createBranch:(parentId,excerpt)=>{ const id=uid(); const parent=get().nodes[parentId]; const t=Date.now(); const title=excerpt.trim().replace(/\s+/g,' ').slice(0,42) || 'New branch'; const position={x:(parent.position?.x??0)+300,y:(parent.position?.y??0)+parent.children.length*130}; const node:ChatNode={id,parentId,title,excerpt,messages:[],children:[],view:classifyText(excerpt),createdAt:t,updatedAt:t,position,blocks:[],tags:[],links:[],sources:[],highlights:[]}; set(s=>({activeId:id,nodes:{...s.nodes,[id]:node,[parentId]:{...parent,children:[...parent.children,id],updatedAt:t}}})); void refineView(id,excerpt); return id; },
  setView:(id,view)=>set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],view}}})),
  updateNode:(id,patch)=>set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],...patch,updatedAt:Date.now()}}})),
  connectNodes:(source,target)=>set(s=>source===target||(s.nodes[source].links??[]).includes(target)?s:{nodes:{...s.nodes,[source]:{...s.nodes[source],links:[...(s.nodes[source].links??[]),target],updatedAt:Date.now()}}}),
  disconnectNodes:(source,target)=>set(s=>({nodes:{...s.nodes,[source]:{...s.nodes[source],links:(s.nodes[source].links??[]).filter(id=>id!==target),updatedAt:Date.now()}}})),
  removeNodes:(ids)=>set(s=>{const remove=new Set(ids.filter(id=>id!==s.rootId));const nodes=Object.fromEntries(Object.entries(s.nodes).filter(([id])=>!remove.has(id)).map(([id,n])=>[id,{...n,children:n.children.filter(c=>!remove.has(c)),links:(n.links??[]).filter(c=>!remove.has(c))}]));return{nodes,activeId:remove.has(s.activeId)?s.rootId:s.activeId}}),
  updateBlocks:(id,blocks)=>set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],blocks,links:[...new Set(blocks.flatMap(b=>parseWikiLinks(b.content)).map(title=>Object.values(s.nodes).find(n=>n.title.toLocaleLowerCase()===title.toLocaleLowerCase())?.id).filter((v):v is string=>Boolean(v)))],updatedAt:Date.now()}}})),
  setTags:(id,tags)=>set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],tags:[...new Set(tags.map(normalizeTag).filter(Boolean))],updatedAt:Date.now()}}})),
  toggleFavorite:(id)=>set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],favorite:!s.nodes[id].favorite}}})),
  togglePinned:(id)=>set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],pinned:!s.nodes[id].pinned}}})),
  setSources:(id,sources)=>set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],sources,updatedAt:Date.now()}}})),
  setLinks:(id,links)=>set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],links:[...new Set(links.filter(link=>link!==id&&Boolean(s.nodes[link])))],updatedAt:Date.now()}}})),
  getOrCreateDailyNote:(date=localDateKey())=>{const found=Object.values(get().nodes).find(n=>n.journalDate===date);if(found){set({activeId:found.id});return found.id}const id=get().createBranch(get().rootId,`Journal ${date}`);set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],title:`Journal · ${date}`,journalDate:date,blocks:[{id:uid(),type:'paragraph',content:''}]}}}));return id},
  createInboxNote:(title='Inbox note')=>{const id=get().createBranch(get().rootId,title);set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],title,inbox:true,blocks:[{id:uid(),type:'paragraph',content:''}]}}}));return id},
  reset:()=>set({...initial,activeId:'root'})
}),{name:'tractus-tree-v1',version:2,storage:createJSONStorage(()=>localStorage),migrate:(persisted)=>{const state=persisted as Partial<TreeState>;return {...state,tutorMode:state.tutorMode??false,nodes:Object.fromEntries(Object.entries(state.nodes??{}).map(([id,node])=>[id,{...node,blocks:node.blocks??[],tags:node.tags??[],links:node.links??[],sources:node.sources??[],highlights:node.highlights??[]}]))} as TreeState},partialize:({rootId,nodes,activeId,tutorMode})=>({rootId,nodes,activeId,tutorMode}),onRehydrateStorage:()=>state=>state?.setHydrated(true)}));
