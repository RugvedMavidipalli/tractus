'use client';

import { FormEvent, useMemo, useRef, useState } from 'react';
import { ArrowUp, ChevronRight, GitBranch, X } from 'lucide-react';
import type { UIMessage } from 'ai';
import { FloatingBranchButton } from '@/components/FloatingBranchButton';
import { TrajectoryViewSelector } from '@/components/TrajectoryViewSelector';
import { useTextSelection } from '@/hooks/useTextSelection';
import { useChatStore } from '@/store/useChatStore';
import type { ThreadNode } from '@/types/chat';

function findNode(nodes: ThreadNode[], id: string | null): ThreadNode | null {
  if (!id) return null;
  for (const node of nodes) {
    if (node.id === id) return node;
    const descendant = findNode(node.children, id);
    if (descendant) return descendant;
  }
  return null;
}

function pathTo(nodes: ThreadNode[], id: string | null, path: ThreadNode[] = []): ThreadNode[] {
  if (!id) return [];
  for (const node of nodes) {
    const next = [...path, node];
    if (node.id === id) return next;
    const descendantPath = pathTo(node.children, id, next);
    if (descendantPath.length) return descendantPath;
  }
  return [];
}

function messageText(message: UIMessage) {
  return message.parts
    .filter((part): part is Extract<UIMessage['parts'][number], { type: 'text' }> => part.type === 'text')
    .map((part) => part.text)
    .join('\n');
}

function userMessage(text: string): UIMessage {
  return { id: crypto.randomUUID(), role: 'user', parts: [{ type: 'text', text }] };
}

export function MainSheet() {
  const { nodes, activeNodeId, addNode, updateMessages, setActiveNodeId } = useChatStore();
  const node = findNode(nodes, activeNodeId);
  const breadcrumbs = useMemo(() => pathTo(nodes, activeNodeId), [nodes, activeNodeId]);

  const submit = (text: string) => {
    if (node) updateMessages(node.id, [...node.messages, userMessage(text)]);
    else {
      const id = addNode(null, text);
      // addNode intentionally only creates the branch; the store update follows once mounted.
      queueMicrotask(() => {
        const created = findNode(useChatStore.getState().nodes, id);
        if (created) useChatStore.getState().updateMessages(id, [userMessage(text)]);
      });
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <header className="flex min-h-14 items-center border-b border-stone-200 px-4">
        <button type="button" className="shrink-0 font-serif text-lg" onClick={() => setActiveNodeId(null)}>Main sheet</button>
        {breadcrumbs.length > 0 && <ChevronRight className="mx-2 size-3.5 shrink-0 text-stone-400" />}
        <nav aria-label="Trajectory breadcrumbs" className="flex min-w-0 items-center overflow-hidden">
          {breadcrumbs.map((crumb, index) => <span className="flex min-w-0 items-center" key={crumb.id}>{index > 0 && <ChevronRight className="mx-1 size-3 shrink-0 text-stone-400" />}<button type="button" className="max-w-36 truncate text-xs text-stone-600 hover:text-stone-950" onClick={() => setActiveNodeId(crumb.id)}>{crumb.highlightedText}</button></span>)}
        </nav>
      </header>
      {node ? <NestedSheet key={node.id} node={node} onSubmit={submit} onClose={() => setActiveNodeId(node.parentId)} /> : <EmptyMainSheet onSubmit={submit} />}
    </div>
  );
}

interface NestedSheetProps {
  node: ThreadNode;
  onSubmit?: (text: string) => void;
  onClose?: () => void;
}

export function NestedSheet({ node, onSubmit, onClose }: NestedSheetProps) {
  const transcriptRef = useRef<HTMLDivElement>(null);
  const { selection, clearSelection } = useTextSelection(transcriptRef);
  const { addNode, setActiveNodeId, updateMessages } = useChatStore();
  const submit = onSubmit ?? ((text: string) => updateMessages(node.id, [...node.messages, userMessage(text)]));

  const branch = (text: string) => {
    const id = addNode(node.id, text);
    clearSelection();
    setActiveNodeId(id);
  };

  return <section className="relative flex min-h-0 flex-1 flex-col" aria-label={`Trajectory: ${node.highlightedText}`}>
    <div className="flex items-start justify-between border-b border-stone-100 px-5 py-4">
      <div className="min-w-0"><p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-amber-700"><GitBranch className="size-3" />Nested sheet</p><h1 className="mt-1 truncate font-serif text-2xl">{node.highlightedText}</h1></div>
      {onClose && <button type="button" aria-label="Close nested sheet" className="rounded-full p-2 text-stone-500 hover:bg-stone-100" onClick={onClose}><X className="size-4" /></button>}
    </div>
    <div ref={transcriptRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
      <TrajectoryViewSelector category={node.category} highlightedText={node.highlightedText} />
      <div className="mx-auto mt-6 max-w-2xl space-y-5">
        {node.messages.map((message) => <article key={message.id} className={message.role === 'user' ? 'ml-auto max-w-[85%] rounded-2xl bg-stone-100 px-4 py-3' : 'max-w-none text-stone-800'}><span className="sr-only">{message.role}: </span><p className="whitespace-pre-wrap text-sm leading-7">{messageText(message)}</p></article>)}
      </div>
    </div>
    <FloatingBranchButton selection={selection} onBranch={branch} />
    <Composer onSubmit={submit} />
  </section>;
}

function EmptyMainSheet({ onSubmit }: { onSubmit: (text: string) => void }) {
  return <div className="flex flex-1 flex-col items-center justify-center px-5"><div className="mb-8 max-w-xl text-center"><p className="text-xs font-semibold uppercase tracking-[.2em] text-amber-700">Start at the trunk</p><h1 className="mt-3 font-serif text-4xl text-stone-950">What would you like to explore?</h1><p className="mt-3 text-sm leading-6 text-stone-500">Ask a question, then select any passage in the response to grow a nested trajectory.</p></div><div className="w-full max-w-2xl"><Composer onSubmit={onSubmit} /></div></div>;
}

function Composer({ onSubmit }: { onSubmit: (text: string) => void }) {
  const [text, setText] = useState('');
  const handleSubmit = (event: FormEvent) => { event.preventDefault(); const value = text.trim(); if (!value) return; onSubmit(value); setText(''); };
  return <form className="border-t border-stone-200 bg-white p-4" onSubmit={handleSubmit}><div className="mx-auto flex max-w-2xl items-end gap-2 rounded-2xl border border-stone-300 bg-white p-2 shadow-sm focus-within:border-stone-500"><textarea aria-label="Message" rows={1} value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder="Continue this trajectory…" className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none" /><button type="submit" disabled={!text.trim()} aria-label="Send message" className="grid size-9 place-items-center rounded-full bg-stone-950 text-white disabled:opacity-30"><ArrowUp className="size-4" /></button></div></form>;
}
