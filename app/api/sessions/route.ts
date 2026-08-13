import { z } from 'zod';
import { prisma } from '@/lib/db';
import { getUserIdFromRequest } from '@/lib/auth/dal';
import { createSessionWithRoot } from '@/lib/tree-db';

export async function GET(req: Request) {
  const userId = await getUserIdFromRequest(req);
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const sessions = await prisma.session.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } });
  return Response.json(sessions.map(s => ({ id: s.id, title: s.title, createdAt: s.createdAt.getTime(), updatedAt: s.updatedAt.getTime() })));
}

const createSchema = z.object({ title: z.string().trim().min(1).max(200).optional() });

export async function POST(req: Request) {
  const userId = await getUserIdFromRequest(req);
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const body: unknown = await req.json().catch(() => ({}));
  const parsed = createSchema.safeParse(body ?? {});
  if (!parsed.success) return Response.json({ error: 'Invalid session title.' }, { status: 400 });
  const session = await createSessionWithRoot(userId, parsed.data.title ?? 'New session');
  return Response.json(session, { status: 201 });
}
