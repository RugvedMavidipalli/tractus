'use client';
import type { ChatNode, ChatTree } from '@/lib/types';

export interface SessionSummary { id: string; title: string; createdAt: number; updatedAt: number }
export interface SessionTree extends ChatTree { id: string; title: string }
export type BranchPatch = Partial<Omit<ChatNode, 'id' | 'parentId' | 'children'>>;
export interface NewBranchInput { id: string; parentId: string; title?: string; excerpt?: string; view?: ChatNode['view']; concept?: string }

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } });
  if (!res.ok) {
    const body: unknown = await res.json().catch(() => null);
    throw new Error((body as { error?: string })?.error ?? `Request to ${path} failed with ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const listSessions = () => api<SessionSummary[]>('/api/sessions');
export const createSessionApi = (title?: string) => api<{ id: string; title: string }>('/api/sessions', { method: 'POST', body: JSON.stringify({ title }) });
export const getSessionTree = (id: string) => api<SessionTree>(`/api/sessions/${id}`);
export const renameSessionApi = (id: string, title: string) => api<{ id: string; title: string }>(`/api/sessions/${id}`, { method: 'PATCH', body: JSON.stringify({ title }) });
export const deleteSessionApi = (id: string) => api<void>(`/api/sessions/${id}`, { method: 'DELETE' });
export const createBranchApi = (sessionId: string, input: NewBranchInput) => api<ChatNode>(`/api/sessions/${sessionId}/branches`, { method: 'POST', body: JSON.stringify(input) });
export const patchBranchApi = (id: string, patch: BranchPatch) => api<ChatNode>(`/api/branches/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
export const logoutApi = () => api<void>('/api/auth/logout', { method: 'POST' });
