export type Role = 'user' | 'assistant';
export type DynamicView = 'chat' | 'glossary' | 'code' | 'timeline';
export interface ChatMessage { id: string; role: Role; content: string; createdAt: number }
export type NoteBlockType = 'paragraph' | 'heading' | 'checklist' | 'code' | 'quote';
export interface NoteBlock { id: string; type: NoteBlockType; content: string; checked?: boolean }
export interface SourceMetadata { url?: string; title?: string; author?: string; capturedAt?: number }
export interface HighlightMetadata { id: string; text: string; sourceUrl?: string; createdAt: number }
export interface ChatNode {
  id: string; parentId: string | null; title: string; excerpt?: string;
  messages: ChatMessage[]; children: string[]; view: DynamicView; createdAt: number; updatedAt: number;
  // Free-text concept/topic label populated by the concept-extraction LLM call (nullable until classified).
  concept?: string | null;
  position?: {x:number;y:number}; blocks?: NoteBlock[]; tags?: string[]; favorite?: boolean; pinned?: boolean;
  links?: string[]; sources?: SourceMetadata[]; highlights?: HighlightMetadata[]; journalDate?: string; inbox?: boolean;
}
export interface ChatTree { rootId: string; nodes: Record<string, ChatNode> }
export const isChatNode = (value: unknown): value is ChatNode => {
  if (!value || typeof value !== 'object') return false;
  const n = value as ChatNode;
  return typeof n.id === 'string' && (n.parentId === null || typeof n.parentId === 'string') && Array.isArray(n.messages) && Array.isArray(n.children);
};
