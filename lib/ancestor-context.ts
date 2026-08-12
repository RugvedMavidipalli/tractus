import type { ChatNode } from './types';
const MAX_MESSAGE_CHARS = 400;
const MAX_SUMMARY_CHARS = 200;
const MAX_TOTAL_CHARS = 6000;
const VERBATIM_ANCESTORS = 2;
const truncate = (text: string, max: number) => text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
const label = (node: ChatNode) => `Branch "${node.title}"${node.excerpt ? ` (branched from: "${node.excerpt}")` : ''}`;
function summarizeNode(node: ChatNode, verbatim: boolean): string {
  if (node.messages.length === 0) return `${label(node)}: (no messages yet)`;
  const msgs = verbatim ? node.messages : [node.messages[0], node.messages[node.messages.length - 1]].filter((m, i, arr) => arr.findIndex(x => x.id === m.id) === i);
  const cap = verbatim ? MAX_MESSAGE_CHARS : MAX_SUMMARY_CHARS;
  const lines = msgs.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${truncate(m.content, cap)}`);
  return `${label(node)}\n${lines.join('\n')}`;
}
/** Walks parentId up to the root, building lineage context for the LLM. Nearest ancestors get fuller detail; distant ones are compacted so deep chains stay within budget. */
export function buildAncestorContext(nodes: Record<string, ChatNode>, parentId: string | null): string {
  const chain: ChatNode[] = [];
  let id = parentId;
  while (id) {
    const n = nodes[id];
    if (!n) break;
    chain.push(n);
    id = n.parentId;
  }
  if (chain.length === 0) return '';
  let budget = MAX_TOTAL_CHARS;
  const parts: string[] = [];
  for (let i = 0; i < chain.length && budget > 0; i++) {
    const summary = summarizeNode(chain[i], i < VERBATIM_ANCESTORS);
    const piece = summary.length > budget ? truncate(summary, budget) : summary;
    parts.push(piece);
    budget -= piece.length;
  }
  return parts.reverse().join('\n\n');
}
