'use client';
import { create } from 'zustand';
import type { ChatMessage, ChatNode, ChatTree, DynamicView, NoteBlock, SourceMetadata } from '@/lib/types';
import { classifyText } from '@/lib/classify';
import { localDateKey, normalizeTag, parseWikiLinks } from '@/lib/knowledge';
import { removeSubtree } from '@/lib/whiteboard';
import * as api from '@/lib/api-client';
import type { SessionSummary } from '@/lib/api-client';

const uid = () => crypto.randomUUID();

// Best-effort write-through to the backend. Local state is already updated
// synchronously by the caller, so failures here are logged, not surfaced —
// the UI stays responsive even if a save momentarily fails.
function persistPatch(id: string, patch: api.BranchPatch) {
  void api.patchBranchApi(id, patch).catch(err => console.error(`Failed to save branch ${id}`, err));
}

async function refineConcept(id: string, excerpt: string) {
  try {
    const res = await fetch('/api/classify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: excerpt }) });
    if (!res.ok) return;
    const data: unknown = await res.json().catch(() => null);
    if (!data || typeof data !== 'object') return;
    const concept = (data as { concept?: unknown }).concept;
    if (typeof concept !== 'string' || !concept.trim()) return;
    const current = useTreeStore.getState().nodes[id];
    if (current) useTreeStore.getState().setConcept(id, concept.trim());
  } catch {
    // network error, timeout, or no AI_API_KEY configured — leave concept null
  }
}

interface TreeState extends ChatTree {
  activeId: string;
  hydrated: boolean;
  tutorMode: boolean;
  sessionId: string | null;
  sessions: SessionSummary[];
  init(): Promise<void>;
  loadSessions(): Promise<void>;
  switchSession(id: string): Promise<void>;
  createSession(title?: string): Promise<string>;
  deleteSession(id: string): Promise<void>;
  setHydrated(v: boolean): void;
  setActive(id: string): void;
  toggleTutorMode(): void;
  addMessage(id: string, message: ChatMessage): void;
  replaceMessages(id: string, messages: ChatMessage[]): void;
  createBranch(parentId: string, excerpt: string): string;
  setView(id: string, view: DynamicView): void;
  setConcept(id: string, concept: string | null): void;
  updateNode(id: string, patch: Partial<Pick<ChatNode, 'title' | 'position' | 'tags'>>): void;
  connectNodes(source: string, target: string): void;
  disconnectNodes(source: string, target: string): void;
  removeNodes(ids: string[]): void;
  updateBlocks(id: string, blocks: NoteBlock[]): void;
  setTags(id: string, tags: string[]): void;
  toggleFavorite(id: string): void;
  togglePinned(id: string): void;
  setSources(id: string, sources: SourceMetadata[]): void;
  setLinks(id: string, links: string[]): void;
  getOrCreateDailyNote(date?: string): string;
  createInboxNote(title?: string): string;
}

export const useTreeStore = create<TreeState>()((set, get) => ({
  rootId: '', nodes: {}, activeId: '', hydrated: false, tutorMode: false, sessionId: null, sessions: [],

  init: async () => {
    if (get().hydrated) return;
    let sessions = await api.listSessions();
    if (sessions.length === 0) {
      await api.createSessionApi();
      sessions = await api.listSessions();
    }
    set({ sessions });
    await get().switchSession(sessions[0].id);
    set({ hydrated: true });
  },
  loadSessions: async () => set({ sessions: await api.listSessions() }),
  switchSession: async (id) => {
    const tree = await api.getSessionTree(id);
    set({ sessionId: id, rootId: tree.rootId, nodes: tree.nodes, activeId: tree.rootId });
  },
  createSession: async (title) => {
    const created = await api.createSessionApi(title);
    await get().switchSession(created.id);
    await get().loadSessions();
    return created.id;
  },
  deleteSession: async (id) => {
    await api.deleteSessionApi(id);
    const remaining = get().sessions.filter(s => s.id !== id);
    if (get().sessionId === id) {
      const next = remaining[0] ?? (await api.createSessionApi());
      await get().switchSession(next.id);
    }
    await get().loadSessions();
  },

  setHydrated: (hydrated) => set({ hydrated }),
  setActive: (activeId) => set({ activeId }),
  toggleTutorMode: () => set(s => ({ tutorMode: !s.tutorMode })),

  addMessage: (id, message) => {
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], messages: [...s.nodes[id].messages, message], updatedAt: Date.now() } } }));
    persistPatch(id, { messages: get().nodes[id].messages });
  },
  replaceMessages: (id, messages) => {
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], messages, updatedAt: Date.now() } } }));
    persistPatch(id, { messages });
  },
  createBranch: (parentId, excerpt) => {
    const id = uid();
    const parent = get().nodes[parentId];
    const t = Date.now();
    const title = excerpt.trim().replace(/\s+/g, ' ').slice(0, 42) || 'New branch';
    const position = { x: (parent.position?.x ?? 0) + 300, y: (parent.position?.y ?? 0) + parent.children.length * 130 };
    const view = classifyText(excerpt);
    const node: ChatNode = { id, parentId, title, excerpt, concept: null, messages: [], children: [], view, createdAt: t, updatedAt: t, position, blocks: [], tags: [], links: [], sources: [], highlights: [] };
    set(s => ({ activeId: id, nodes: { ...s.nodes, [id]: node, [parentId]: { ...parent, children: [...parent.children, id], updatedAt: t } } }));
    const sessionId = get().sessionId;
    if (sessionId) void api.createBranchApi(sessionId, { id, parentId, title, excerpt, view, position }).catch(err => console.error(`Failed to save branch ${id}`, err));
    void refineConcept(id, excerpt);
    return id;
  },
  setView: (id, view) => {
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], view } } }));
    persistPatch(id, { view });
  },
  setConcept: (id, concept) => {
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], concept } } }));
    persistPatch(id, { concept });
  },
  updateNode: (id, patch) => {
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], ...patch, updatedAt: Date.now() } } }));
    persistPatch(id, patch);
  },
  connectNodes: (source, target) => {
    if (source === target || (get().nodes[source].links ?? []).includes(target)) return;
    const links = [...(get().nodes[source].links ?? []), target];
    set(s => ({ nodes: { ...s.nodes, [source]: { ...s.nodes[source], links, updatedAt: Date.now() } } }));
    persistPatch(source, { links });
  },
  disconnectNodes: (source, target) => {
    const links = (get().nodes[source].links ?? []).filter(id => id !== target);
    set(s => ({ nodes: { ...s.nodes, [source]: { ...s.nodes[source], links, updatedAt: Date.now() } } }));
    persistPatch(source, { links });
  },
  removeNodes: (ids) => {
    set(s => { const nodes = removeSubtree({ rootId: s.rootId, nodes: s.nodes }, ids); return { nodes, activeId: nodes[s.activeId] ? s.activeId : s.rootId }; });
    for (const id of ids) if (id !== get().rootId) void api.deleteBranchApi(id).catch(err => console.error(`Failed to delete branch ${id}`, err));
  },
  updateBlocks: (id, blocks) => {
    const links = [...new Set(blocks.flatMap(b => parseWikiLinks(b.content)).map(title => Object.values(get().nodes).find(n => n.title.toLocaleLowerCase() === title.toLocaleLowerCase())?.id).filter((v): v is string => Boolean(v)))];
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], blocks, links, updatedAt: Date.now() } } }));
    persistPatch(id, { blocks, links });
  },
  setTags: (id, tags) => {
    const normalized = [...new Set(tags.map(normalizeTag).filter(Boolean))];
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], tags: normalized, updatedAt: Date.now() } } }));
    persistPatch(id, { tags: normalized });
  },
  toggleFavorite: (id) => {
    const favorite = !get().nodes[id].favorite;
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], favorite } } }));
    persistPatch(id, { favorite });
  },
  togglePinned: (id) => {
    const pinned = !get().nodes[id].pinned;
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], pinned } } }));
    persistPatch(id, { pinned });
  },
  setSources: (id, sources) => {
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], sources, updatedAt: Date.now() } } }));
    persistPatch(id, { sources });
  },
  setLinks: (id, links) => {
    const filtered = [...new Set(links.filter(link => link !== id && Boolean(get().nodes[link])))];
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], links: filtered, updatedAt: Date.now() } } }));
    persistPatch(id, { links: filtered });
  },
  getOrCreateDailyNote: (date = localDateKey()) => {
    const found = Object.values(get().nodes).find(n => n.journalDate === date);
    if (found) { set({ activeId: found.id }); return found.id; }
    const id = get().createBranch(get().rootId, `Journal ${date}`);
    const title = `Journal · ${date}`;
    const blocks: NoteBlock[] = [{ id: uid(), type: 'paragraph', content: '' }];
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], title, journalDate: date, blocks } } }));
    persistPatch(id, { title, journalDate: date, blocks });
    return id;
  },
  createInboxNote: (title = 'Inbox note') => {
    const id = get().createBranch(get().rootId, title);
    const blocks: NoteBlock[] = [{ id: uid(), type: 'paragraph', content: '' }];
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], title, inbox: true, blocks } } }));
    persistPatch(id, { title, inbox: true, blocks });
    return id;
  },
}));
