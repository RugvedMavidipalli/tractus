"use client";

import type { UIMessage } from "ai";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { ThreadNode } from "@/types/chat";

interface ChatState {
  nodes: ThreadNode[];
  activeNodeId: string | null;
  addNode: (parentId: string | null, highlightedText: string) => string;
  updateMessages: (nodeId: string, messages: UIMessage[]) => void;
  setActiveNodeId: (nodeId: string | null) => void;
}

function updateNode(
  nodes: ThreadNode[],
  nodeId: string,
  updater: (node: ThreadNode) => ThreadNode,
): ThreadNode[] {
  return nodes.map((node) => {
    if (node.id === nodeId) return updater(node);
    const children = updateNode(node.children, nodeId, updater);
    return children === node.children ? node : { ...node, children };
  });
}

function appendNode(nodes: ThreadNode[], parentId: string, child: ThreadNode): ThreadNode[] {
  return nodes.map((node) => {
    if (node.id === parentId) return { ...node, children: [...node.children, child] };
    const children = appendNode(node.children, parentId, child);
    return children === node.children ? node : { ...node, children };
  });
}

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      nodes: [],
      activeNodeId: null,
      addNode: (parentId, highlightedText) => {
        const id = crypto.randomUUID();
        const node: ThreadNode = {
          id,
          parentId,
          highlightedText,
          category: "default",
          messages: [],
          children: [],
        };

        set((state) => ({
          nodes: parentId === null ? [...state.nodes, node] : appendNode(state.nodes, parentId, node),
          activeNodeId: id,
        }));
        return id;
      },
      updateMessages: (nodeId, messages) =>
        set((state) => ({
          nodes: updateNode(state.nodes, nodeId, (node) => ({ ...node, messages })),
        })),
      setActiveNodeId: (activeNodeId) => set({ activeNodeId }),
    }),
    {
      name: "tractus-chat",
      storage: createJSONStorage(() => localStorage),
      partialize: ({ nodes, activeNodeId }) => ({ nodes, activeNodeId }),
    },
  ),
);
