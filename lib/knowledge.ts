import type { ChatNode } from './types';

export const normalizeTag = (tag: string) => tag.trim().toLocaleLowerCase().replace(/^#/, '');

export function parseWikiLinks(text: string): string[] {
  const links = [...text.matchAll(/\[\[([^\[\]]+?)\]\]/g)]
    .map(match => match[1].trim())
    .filter(Boolean);
  return [...new Set(links)];
}

export function backlinksFor(node: ChatNode, nodes: Record<string, ChatNode>): ChatNode[] {
  const title = node.title.toLocaleLowerCase();
  return Object.values(nodes).filter(candidate => candidate.id !== node.id && (
    candidate.links?.includes(node.id) ||
    candidate.blocks?.some(block => parseWikiLinks(block.content).some(link => link.toLocaleLowerCase() === title))
  ));
}

export function searchNodes(nodes: Record<string, ChatNode>, query: string, tag?: string): ChatNode[] {
  const needle = query.trim().toLocaleLowerCase();
  const normalizedTag = tag ? normalizeTag(tag) : '';
  return Object.values(nodes)
    .filter(node => !normalizedTag || node.tags?.includes(normalizedTag))
    .filter(node => !needle || [node.title, node.excerpt, ...node.messages.map(m => m.content), ...(node.blocks?.map(b => b.content) ?? [])]
      .some(value => value?.toLocaleLowerCase().includes(needle)))
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt - a.updatedAt);
}

export const localDateKey = (date = new Date()) => {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};
