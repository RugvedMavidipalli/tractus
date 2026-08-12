import { z } from 'zod';
import { getUserIdFromRequest } from '@/lib/auth/dal';
import { deleteBranchSubtree, findOwnedBranch, updateBranch } from '@/lib/tree-db';

const messageSchema = z.object({ id: z.string(), role: z.enum(['user', 'assistant']), content: z.string(), createdAt: z.number() });
const sourceSchema = z.object({ url: z.string().optional(), title: z.string().optional(), author: z.string().optional(), capturedAt: z.number().optional() });
const highlightSchema = z.object({ id: z.string(), text: z.string(), sourceUrl: z.string().optional(), createdAt: z.number() });
const blockSchema = z.object({ id: z.string(), type: z.enum(['paragraph', 'heading', 'checklist', 'code', 'quote']), content: z.string(), checked: z.boolean().optional() });

const patchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  excerpt: z.string().nullable().optional(),
  view: z.enum(['chat', 'glossary', 'code', 'timeline']).optional(),
  concept: z.string().nullable().optional(),
  messages: z.array(messageSchema).optional(),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
  blocks: z.array(blockSchema).optional(),
  tags: z.array(z.string()).optional(),
  favorite: z.boolean().optional(),
  pinned: z.boolean().optional(),
  links: z.array(z.string()).optional(),
  sources: z.array(sourceSchema).optional(),
  highlights: z.array(highlightSchema).optional(),
  journalDate: z.string().optional(),
  inbox: z.boolean().optional(),
});

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await getUserIdFromRequest(req);
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const branch = await findOwnedBranch(id, userId);
  if (!branch) return Response.json({ error: 'Branch not found.' }, { status: 404 });

  const body: unknown = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: 'Invalid branch patch.' }, { status: 400 });

  const node = await updateBranch(id, parsed.data);
  return Response.json(node);
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await getUserIdFromRequest(req);
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const branch = await findOwnedBranch(id, userId);
  if (!branch) return Response.json({ error: 'Branch not found.' }, { status: 404 });
  if (!branch.parentId) return Response.json({ error: 'Cannot delete the root branch of a session.' }, { status: 400 });

  await deleteBranchSubtree(branch.sessionId, id);
  return new Response(null, { status: 204 });
}
