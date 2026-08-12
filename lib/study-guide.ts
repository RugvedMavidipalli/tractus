import type { ChatMessage, ChatNode, ChatTree } from './types';

const MAX_MESSAGES_FULL = 6;
const MAX_CONTENT_CHARS = 1200;
const MESSAGE_TRUNCATE = 400;

export function flattenNodes(tree: ChatTree): ChatNode[] {
  return Object.values(tree.nodes).sort((a, b) => b.updatedAt - a.updatedAt);
}

const truncate = (text: string, max: number) => {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > max ? `${clean.slice(0, max).trim()}…` : clean;
};

const roleLabel = (role: ChatMessage['role']) => (role === 'user' ? 'User' : 'Assistant');

export function renderMessages(messages: ChatMessage[]): string[] {
  if (messages.length === 0) return [];
  const totalChars = messages.reduce((sum, m) => sum + m.content.length, 0);
  const isLong = messages.length > MAX_MESSAGES_FULL || totalChars > MAX_CONTENT_CHARS;
  if (!isLong) {
    return messages.map(m => `**${roleLabel(m.role)}:** ${truncate(m.content, MESSAGE_TRUNCATE)}`);
  }
  const first = messages[0];
  const last = messages[messages.length - 1];
  const omitted = messages.length - 2;
  const lines = [`**${roleLabel(first.role)}:** ${truncate(first.content, MESSAGE_TRUNCATE)}`];
  if (omitted > 0) lines.push(`*…${omitted} more message${omitted === 1 ? '' : 's'} omitted…*`);
  if (last !== first) lines.push(`**${roleLabel(last.role)}:** ${truncate(last.content, MESSAGE_TRUNCATE)}`);
  return lines;
}

function nodeSection(node: ChatNode, depth: number): string[] {
  const level = Math.min(depth + 2, 6);
  const lines = [`${'#'.repeat(level)} ${node.title || 'Untitled branch'}`];
  if (node.excerpt) lines.push('', `> ${node.excerpt}`);
  const messageLines = renderMessages(node.messages);
  if (messageLines.length) lines.push('', ...messageLines);
  else if (!node.excerpt) lines.push('', '_No messages yet._');
  return lines;
}

export function generateStudyGuide(tree: ChatTree, title = 'Study Guide', generatedAt = Date.now()): string {
  const lines = [`# ${title}`, '', `_Exported ${new Date(generatedAt).toLocaleString()}_`, ''];
  const visited = new Set<string>();
  const walk = (id: string, depth: number) => {
    const node = tree.nodes[id];
    if (!node || visited.has(id)) return;
    visited.add(id);
    lines.push(...nodeSection(node, depth), '');
    node.children.forEach(childId => walk(childId, depth + 1));
  };
  walk(tree.rootId, 0);
  Object.keys(tree.nodes).forEach(id => walk(id, 0));
  return `${lines.join('\n').trim()}\n`;
}
