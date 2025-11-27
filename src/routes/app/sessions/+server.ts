import { json, error } from '@sveltejs/kit';
import { getPrisma } from '$lib/prisma';
import { unsignSession, signSession } from '$lib/session';

const SESSION_DAYS = 7;

export async function GET({ locals }) {
  // locals.user populated by hooks.server.ts
  if (!locals.user) {
    throw error(401, 'Not authenticated');
  }

  const prisma = getPrisma();
  const sessions = await prisma.session.findMany({
    where: { userId: locals.user.id },
    orderBy: { createdAt: 'desc' }
  });

  return json(sessions.map((s) => ({ id: s.id, createdAt: s.createdAt, expiresAt: s.expiresAt })));
}

export async function DELETE({ request, locals }) {
  if (!locals.user) {
    throw error(401, 'Not authenticated');
  }

  const body = await request.json();
  const idToDelete = body?.id;
  if (!idToDelete) {
    throw error(400, 'Missing session id');
  }

  const prisma = getPrisma();
  const session = await prisma.session.findUnique({ where: { id: idToDelete } });
  if (!session || session.userId !== locals.user.id) {
    throw error(404, 'Session not found');
  }

  await prisma.session.delete({ where: { id: idToDelete } });
  return json({ ok: true });
}

export async function POST({ request, cookies, locals }) {
  // Rotate session (create new session and set cookie), requires current signed cookie
  if (!locals.user) {
    throw error(401, 'Not authenticated');
  }

  const prisma = getPrisma();

  // create a new session
  const { id: userId } = locals.user;
  const newSessionId = cryptoRandomUUID();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({ data: { id: newSessionId, userId, expiresAt } });

  // delete current session if present
  const signed = cookies.get('session');
  const current = unsignSession(signed);
  if (current) {
    try {
      await prisma.session.delete({ where: { id: current } });
    } catch (e) {
      // ignore
    }
  }

  // set signed cookie
  const isProd = process.env.NODE_ENV === 'production';
  const signedNew = signSession(newSessionId);
  cookies.set('session', signedNew, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: SESSION_DAYS * 24 * 60 * 60
  });

  return json({ ok: true });
}

function cryptoRandomUUID() {
  // Node 14+ has crypto.randomUUID; fallback if not available
  try {
    // @ts-ignore
    return (globalThis as any).crypto?.randomUUID?.() ?? require('crypto').randomUUID();
  } catch (e) {
    return require('crypto').randomBytes(16).toString('hex');
  }
}
