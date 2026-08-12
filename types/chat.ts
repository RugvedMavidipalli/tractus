import type { UIMessage } from "ai";

export const THREAD_CATEGORIES = ["default", "glossary", "code", "timeline"] as const;

export type ThreadCategory = (typeof THREAD_CATEGORIES)[number];

export interface ThreadNode {
  id: string;
  parentId: string | null;
  highlightedText: string;
  category: ThreadCategory;
  messages: UIMessage[];
  children: ThreadNode[];
}
