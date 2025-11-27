import { createHmac, timingSafeEqual } from 'crypto';

const SECRET = process.env.SESSION_SECRET || 'dev-secret-change-me';

function hmac(data: string) {
  return createHmac('sha256', SECRET).update(data).digest('hex');
}

export function signSession(sessionId: string): string {
  const sig = hmac(sessionId);
  return `${sessionId}.${sig}`;
}

export function unsignSession(signed: string | undefined | null): string | null {
  if (!signed) return null;
  const parts = signed.split('.');
  if (parts.length !== 2) return null;
  const [id, sig] = parts;
  const expected = hmac(id);
  try {
    const a = Buffer.from(sig, 'hex');
    const b = Buffer.from(expected, 'hex');
    if (a.length !== b.length) return null;
    if (timingSafeEqual(a, b)) return id;
  } catch (e) {
    return null;
  }
  return null;
}
