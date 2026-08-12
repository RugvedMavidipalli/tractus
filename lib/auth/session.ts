import { SignJWT, jwtVerify } from 'jose';

const encoder = new TextEncoder();

function secretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (secret) return encoder.encode(secret);
  if (process.env.NODE_ENV === 'production') throw new Error('AUTH_SECRET is not configured.');
  return encoder.encode('tractus-dev-secret-do-not-use-in-production');
}

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export async function createSessionToken(userId: string): Promise<string> {
  return new SignJWT({ userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secretKey());
}

export async function verifySessionToken(token: string): Promise<{ userId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    return typeof payload.userId === 'string' ? { userId: payload.userId } : null;
  } catch {
    return null;
  }
}
