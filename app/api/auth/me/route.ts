import { prisma } from '@/lib/db';
import { getUserIdFromRequest } from '@/lib/auth/dal';

export async function GET(req: Request) {
  const userId = await getUserIdFromRequest(req);
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true } });
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  return Response.json({ user });
}
