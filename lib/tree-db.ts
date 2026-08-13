import { prisma } from '@/lib/db';
import type { Branch } from '@/lib/generated/prisma/client';
import type { ChatNode, ChatTree, DynamicView } from '@/lib/types';

const EXTRA_KEYS = ['position', 'blocks', 'tags', 'favorite', 'pinned', 'links', 'sources', 'highlights', 'journalDate', 'inbox'] as const;
type ExtraKey = (typeof EXTRA_KEYS)[number];
type ExtraFields = Pick<ChatNode, ExtraKey>;

const DEFAULT_ROOT_TITLE = 'New thread';

function parseJson<T>(text: string, fallback: T): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

function branchToNode(branch: Branch): ChatNode {
  const extra = parseJson<Partial<ExtraFields>>(branch.extra, {});
  return {
    id: branch.id,
    parentId: branch.parentId,
    title: branch.title,
    excerpt: branch.excerpt ?? undefined,
    concept: branch.concept,
    view: branch.view as DynamicView,
    messages: parseJson(branch.messages, []),
    children: [],
    createdAt: branch.createdAt.getTime(),
    updatedAt: branch.updatedAt.getTime(),
    ...extra,
  };
}

export async function createSessionWithRoot(userId: string, title: string): Promise<{ id: string; title: string }> {
  const session = await prisma.session.create({
    data: {
      userId,
      title,
      branches: { create: { title: DEFAULT_ROOT_TITLE, view: 'chat', messages: '[]', extra: '{}' } },
    },
  });
  return { id: session.id, title: session.title };
}

export async function loadSessionTree(sessionId: string): Promise<ChatTree> {
  const branches = await prisma.branch.findMany({ where: { sessionId } });
  const nodes: Record<string, ChatNode> = {};
  for (const branch of branches) nodes[branch.id] = branchToNode(branch);
  let rootId = '';
  for (const node of Object.values(nodes)) {
    if (node.parentId && nodes[node.parentId]) nodes[node.parentId].children.push(node.id);
    else if (!node.parentId) rootId = node.id;
  }
  return { rootId, nodes };
}

export async function findOwnedSession(sessionId: string, userId: string) {
  return prisma.session.findFirst({ where: { id: sessionId, userId } });
}

export async function findOwnedBranch(branchId: string, userId: string) {
  return prisma.branch.findFirst({ where: { id: branchId, session: { userId } } });
}

// A branch's parentId must reference another branch in the *same* session —
// otherwise a deleted mismatched parent (parentId is ON DELETE SET NULL)
// leaves a second, unreachable null-parent node in the tree.
export async function branchExistsInSession(branchId: string, sessionId: string): Promise<boolean> {
  const branch = await prisma.branch.findFirst({ where: { id: branchId, sessionId }, select: { id: true } });
  return Boolean(branch);
}

// Server-authoritative fields the client may send when creating or patching a branch.
export interface BranchInput {
  title?: string;
  excerpt?: string | null;
  view?: DynamicView;
  concept?: string | null;
  messages?: ChatNode['messages'];
  position?: ChatNode['position'];
  blocks?: ChatNode['blocks'];
  tags?: ChatNode['tags'];
  favorite?: ChatNode['favorite'];
  pinned?: ChatNode['pinned'];
  links?: ChatNode['links'];
  sources?: ChatNode['sources'];
  highlights?: ChatNode['highlights'];
  journalDate?: ChatNode['journalDate'];
  inbox?: ChatNode['inbox'];
}

function splitInput(input: BranchInput) {
  const { title, excerpt, view, concept, messages, ...rest } = input;
  const extraPatch: Partial<ExtraFields> = {};
  for (const key of EXTRA_KEYS) if (key in rest) (extraPatch as Record<ExtraKey, unknown>)[key] = rest[key];
  return { title, excerpt, view, concept, messages, extraPatch };
}

export async function createBranch(sessionId: string, id: string, parentId: string, input: BranchInput): Promise<ChatNode> {
  const { title, excerpt, view, concept, messages, extraPatch } = splitInput(input);
  const [created] = await prisma.$transaction([
    prisma.branch.create({
      data: {
        id,
        sessionId,
        parentId,
        title: title ?? 'New branch',
        excerpt: excerpt ?? undefined,
        view: view ?? 'chat',
        concept: concept ?? undefined,
        messages: JSON.stringify(messages ?? []),
        extra: JSON.stringify(extraPatch),
      },
    }),
    prisma.session.update({ where: { id: sessionId }, data: { updatedAt: new Date() } }),
  ]);
  return branchToNode(created);
}

export async function updateBranch(branchId: string, input: BranchInput): Promise<ChatNode> {
  const { title, excerpt, view, concept, messages, extraPatch } = splitInput(input);
  const existing = await prisma.branch.findUniqueOrThrow({ where: { id: branchId } });
  const mergedExtra = { ...parseJson<Partial<ExtraFields>>(existing.extra, {}), ...extraPatch };
  const [updated] = await prisma.$transaction([
    prisma.branch.update({
      where: { id: branchId },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(excerpt !== undefined ? { excerpt } : {}),
        ...(view !== undefined ? { view } : {}),
        ...(concept !== undefined ? { concept } : {}),
        ...(messages !== undefined ? { messages: JSON.stringify(messages) } : {}),
        extra: JSON.stringify(mergedExtra),
      },
    }),
    prisma.session.update({ where: { id: existing.sessionId }, data: { updatedAt: new Date() } }),
  ]);
  return branchToNode(updated);
}

export async function deleteBranchSubtree(sessionId: string, branchId: string): Promise<void> {
  const branches = await prisma.branch.findMany({ where: { sessionId }, select: { id: true, parentId: true } });
  const childrenOf = new Map<string, string[]>();
  for (const b of branches) {
    if (!b.parentId) continue;
    childrenOf.set(b.parentId, [...(childrenOf.get(b.parentId) ?? []), b.id]);
  }
  const toDelete: string[] = [];
  const stack = [branchId];
  while (stack.length) {
    const id = stack.pop()!;
    toDelete.push(id);
    stack.push(...(childrenOf.get(id) ?? []));
  }
  await prisma.$transaction([
    prisma.branch.deleteMany({ where: { id: { in: toDelete } } }),
    prisma.session.update({ where: { id: sessionId }, data: { updatedAt: new Date() } }),
  ]);
}
