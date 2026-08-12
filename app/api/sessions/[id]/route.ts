import { z } from 'zod';
import { prisma } from '@/lib/db';
import { getUserIdFromRequest } from '@/lib/auth/dal';
import { findOwnedSession, loadSessionTree } from '@/lib/tree-db';

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await getUserIdFromRequest(req);
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const session = await findOwnedSession(id, userId);
  if (!session) return Response.json({ error: 'Session not found.' }, { status: 404 });
  const tree = await loadSessionTree(id);
  return Response.json({ id: session.id, title: session.title, ...tree });
}

const patchSchema = z.object({ title: z.string().trim().min(1).max(200) });

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await getUserIdFromRequest(req);
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const session = await findOwnedSession(id, userId);
  if (!session) return Response.json({ error: 'Session not found.' }, { status: 404 });
  const body: unknown = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: 'A valid title is required.' }, { status: 400 });
  const updated = await prisma.session.update({ where: { id }, data: { title: parsed.data.title } });
  return Response.json({ id: updated.id, title: updated.title });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await getUserIdFromRequest(req);
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const session = await findOwnedSession(id, userId);
  if (!session) return Response.json({ error: 'Session not found.' }, { status: 404 });
  await prisma.session.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
