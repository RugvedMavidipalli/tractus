import { getCookie, SESSION_COOKIE } from './cookies';
import { verifySessionToken } from './session';

export async function getUserIdFromRequest(req: Request): Promise<string | null> {
  const token = getCookie(req, SESSION_COOKIE);
  if (!token) return null;
  const payload = await verifySessionToken(token);
  return payload?.userId ?? null;
}
