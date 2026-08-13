import { z } from 'zod';
import { prisma } from '@/lib/db';
import { verifyPassword } from '@/lib/auth/password';
import { createSessionToken, SESSION_MAX_AGE_SECONDS } from '@/lib/auth/session';
import { serializeCookie, SESSION_COOKIE } from '@/lib/auth/cookies';

const schema = z.object({ email: z.string().trim().email(), password: z.string().min(1) });

export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return Response.json({ error: 'Email and password are required.' }, { status: 400 });

  const email = parsed.data.email.toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return Response.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const token = await createSessionToken(user.id);
  return Response.json(
    { user: { id: user.id, email: user.email } },
    { headers: { 'Set-Cookie': serializeCookie(SESSION_COOKIE, token, SESSION_MAX_AGE_SECONDS) } },
  );
}
