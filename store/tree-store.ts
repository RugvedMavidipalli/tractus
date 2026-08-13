'use client';
import { create } from 'zustand';
import type { ChatMessage, ChatNode, ChatTree } from '@/lib/types';
import { classifyText } from '@/lib/classify';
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
  sessionId: string | null;
  sessions: SessionSummary[];
  init(): Promise<void>;
  loadSessions(): Promise<void>;
  switchSession(id: string): Promise<void>;
  createSession(title?: string): Promise<string>;
  renameSession(id: string, title: string): Promise<void>;
  deleteSession(id: string): Promise<void>;
  setHydrated(v: boolean): void;
  setActive(id: string): void;
  addMessage(id: string, message: ChatMessage): void;
  replaceMessages(id: string, messages: ChatMessage[]): void;
  createBranch(parentId: string, excerpt: string): string;
  setConcept(id: string, concept: string | null): void;
  openConceptBranch(name: string, description?: string): string;
}

export const useTreeStore = create<TreeState>()((set, get) => ({
  rootId: '', nodes: {}, activeId: '', hydrated: false, sessionId: null, sessions: [],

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
  renameSession: async (id, title) => {
    const updated = await api.renameSessionApi(id, title);
    set(s => ({ sessions: s.sessions.map(sess => sess.id === id ? { ...sess, title: updated.title } : sess) }));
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
    const view = classifyText(excerpt);
    const node: ChatNode = { id, parentId, title, excerpt, concept: null, messages: [], children: [], view, createdAt: t, updatedAt: t };
    set(s => ({ activeId: id, nodes: { ...s.nodes, [id]: node, [parentId]: { ...parent, children: [...parent.children, id], updatedAt: t } } }));
    const sessionId = get().sessionId;
    if (sessionId) void api.createBranchApi(sessionId, { id, parentId, title, excerpt, view }).catch(err => console.error(`Failed to save branch ${id}`, err));
    void refineConcept(id, excerpt);
    return id;
  },
  setConcept: (id, concept) => {
    set(s => ({ nodes: { ...s.nodes, [id]: { ...s.nodes[id], concept } } }));
    persistPatch(id, { concept });
  },

  // Finds an existing branch tagged with this concept in the current session, or creates a new
  // one under the root with the concept already set — skipping the classify LLM call since the
  // syllabus extraction already gave us an authoritative concept name.
  openConceptBranch: (name, description) => {
    const key = name.trim().toLocaleLowerCase();
    const existing = Object.values(get().nodes).find(n => n.concept?.trim().toLocaleLowerCase() === key);
    if (existing) {
      set({ activeId: existing.id });
      return existing.id;
    }
    const id = uid();
    const parentId = get().rootId;
    const parent = get().nodes[parentId];
    const t = Date.now();
    const node: ChatNode = { id, parentId, title: name, excerpt: description, concept: name, messages: [], children: [], view: 'chat', createdAt: t, updatedAt: t };
    set(s => ({ activeId: id, nodes: { ...s.nodes, [id]: node, [parentId]: { ...parent, children: [...parent.children, id], updatedAt: t } } }));
    const sessionId = get().sessionId;
    if (sessionId) void api.createBranchApi(sessionId, { id, parentId, title: name, excerpt: description, view: 'chat', concept: name }).catch(err => console.error(`Failed to save branch ${id}`, err));
    return id;
  },
}));
