import { z } from 'zod';
import { prisma } from '@/lib/db';
import { createSessionWithRoot } from '@/lib/tree-db';
import { hashPassword } from '@/lib/auth/password';
import { createSessionToken, SESSION_MAX_AGE_SECONDS } from '@/lib/auth/session';
import { serializeCookie, SESSION_COOKIE } from '@/lib/auth/cookies';

const schema = z.object({ email: z.string().trim().email(), password: z.string().min(8) });

export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return Response.json({ error: 'A valid email and a password of at least 8 characters are required.' }, { status: 400 });

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return Response.json({ error: 'An account with that email already exists.' }, { status: 409 });

  const passwordHash = hashPassword(parsed.data.password);
  const user = await prisma.user.create({ data: { email, passwordHash } });
  await createSessionWithRoot(user.id, 'My first session');

  const token = await createSessionToken(user.id);
  return Response.json(
    { user: { id: user.id, email: user.email } },
    { headers: { 'Set-Cookie': serializeCookie(SESSION_COOKIE, token, SESSION_MAX_AGE_SECONDS) } },
  );
}
