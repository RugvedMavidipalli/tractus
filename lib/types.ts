export type Role = 'user' | 'assistant';
export type DynamicView = 'chat' | 'glossary' | 'code' | 'timeline';
export type ContentBlock =
  | { id:string; type:'paragraph'|'heading'|'code'|'quote'; content:string }
  | { id:string; type:'checklist'; content:string; checked:boolean };
export interface NodeSource { id:string; title:string; url?:string }
export interface NodeHighlight { id:string; text:string; sourceId?:string }
export interface ChatMessage { id: string; role: Role; content: string; createdAt: number }
export interface ChatNode {
  id: string; parentId: string | null; title: string; excerpt?: string;
  messages: ChatMessage[]; children: string[]; view: DynamicView; createdAt: number; updatedAt: number;
  position?: {x:number;y:number}; tags:string[]; blocks:ContentBlock[]; sources:NodeSource[]; highlights:NodeHighlight[]; links:string[];
}
export interface ChatTree { rootId: string; nodes: Record<string, ChatNode> }
export const isChatNode = (value: unknown): value is ChatNode => {
  if (!value || typeof value !== 'object') return false;
  const n = value as ChatNode;
  return typeof n.id === 'string' && (n.parentId === null || typeof n.parentId === 'string') && Array.isArray(n.messages) && Array.isArray(n.children);
};
