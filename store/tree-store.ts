'use client';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { ChatMessage, ChatNode, ChatTree, DynamicView } from '@/lib/types';
import { classifyText } from '@/lib/classify';

const now = Date.now();
const root: ChatNode = { id:'root', parentId:null, title:'The shape of knowledge', view:'chat', createdAt:now, updatedAt:now, children:['systems'], messages:[
  {id:'welcome-u',role:'user',content:'How do complex systems stay resilient?',createdAt:now},
  {id:'welcome-a',role:'assistant',content:'Resilient systems combine diversity, feedback loops, redundancy, and graceful degradation. Select any phrase to branch into a focused line of inquiry.',createdAt:now+1}
]};
const systems: ChatNode = {id:'systems',parentId:'root',title:'Feedback loops',excerpt:'feedback loops',view:'timeline',createdAt:now+2,updatedAt:now+2,children:[],messages:[{id:'seed',role:'assistant',content:'A feedback loop returns part of a system’s output as input. Negative loops stabilize; positive loops amplify change.',createdAt:now+2}]};
const initial: ChatTree = {rootId:'root',nodes:{root,systems}};
interface TreeState extends ChatTree { activeId:string; hydrated:boolean; setHydrated(v:boolean):void; setActive(id:string):void; addMessage(id:string,message:ChatMessage):void; replaceMessages(id:string,messages:ChatMessage[]):void; createBranch(parentId:string,excerpt:string):string; setView(id:string,view:DynamicView):void; reset():void }
const uid = () => crypto.randomUUID();
export const useTreeStore = create<TreeState>()(persist((set,get)=>({
  ...initial, activeId:'root', hydrated:false, setHydrated:(hydrated)=>set({hydrated}),
  setActive:(activeId)=>set({activeId}),
  addMessage:(id,message)=>set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],messages:[...s.nodes[id].messages,message],updatedAt:Date.now()}}})),
  replaceMessages:(id,messages)=>set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],messages,updatedAt:Date.now()}}})),
  createBranch:(parentId,excerpt)=>{ const id=uid(); const parent=get().nodes[parentId]; const t=Date.now(); const title=excerpt.trim().replace(/\s+/g,' ').slice(0,42) || 'New branch'; const node:ChatNode={id,parentId,title,excerpt,messages:[],children:[],view:classifyText(excerpt),createdAt:t,updatedAt:t}; set(s=>({activeId:id,nodes:{...s.nodes,[id]:node,[parentId]:{...parent,children:[...parent.children,id],updatedAt:t}}})); return id; },
  setView:(id,view)=>set(s=>({nodes:{...s.nodes,[id]:{...s.nodes[id],view}}})), reset:()=>set({...initial,activeId:'root'})
}),{name:'tractus-tree-v1',storage:createJSONStorage(()=>localStorage),partialize:({rootId,nodes,activeId})=>({rootId,nodes,activeId}),onRehydrateStorage:()=>state=>state?.setHydrated(true)}));
