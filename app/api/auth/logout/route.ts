import { clearCookie, SESSION_COOKIE } from '@/lib/auth/cookies';

export async function POST() {
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': clearCookie(SESSION_COOKIE) } });
}
