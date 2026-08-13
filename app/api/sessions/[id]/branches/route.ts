import { z } from 'zod';
import { getUserIdFromRequest } from '@/lib/auth/dal';
import { branchExistsInSession, createBranch, findOwnedSession } from '@/lib/tree-db';

const schema = z.object({
  id: z.string().trim().min(1),
  parentId: z.string().trim().min(1),
  title: z.string().trim().min(1).max(200).optional(),
  excerpt: z.string().optional(),
  view: z.enum(['chat', 'glossary', 'code', 'timeline']).optional(),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
});

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await getUserIdFromRequest(req);
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { id: sessionId } = await ctx.params;
  const session = await findOwnedSession(sessionId, userId);
  if (!session) return Response.json({ error: 'Session not found.' }, { status: 404 });

  const body: unknown = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return Response.json({ error: 'Invalid branch payload.' }, { status: 400 });

  const { id, parentId, ...input } = parsed.data;
  if (!(await branchExistsInSession(parentId, sessionId))) {
    return Response.json({ error: 'parentId must reference a branch in this session.' }, { status: 400 });
  }

  const node = await createBranch(sessionId, id, parentId, input);
  return Response.json(node, { status: 201 });
}
