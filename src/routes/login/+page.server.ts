
import { fail, redirect } from '@sveltejs/kit';
import { getPrisma } from '$lib/prisma';
import argon2 from 'argon2';
import { randomUUID } from 'crypto';
import { signSession } from '$lib/session';
import { isBlockedKey, resetKey } from '$lib/ratelimit';

const MAX_ATTEMPTS = 5;
const BLOCK_TIME = 10 * 60 * 1000; // 10 minutos
const SESSION_DAYS = 7;

export const actions = {
  default: async ({ request, cookies }) => {
    const data = await request.formData();
    const email = data.get('email');
    const password = data.get('password');

    if (!email || !password) {
      return fail(400, { error: 'Email e senha são obrigatórios.' });
    }

    // Brute force protection (server-side via Redis)
    const ip = (await import('svelte-kit/headers')).headers?.() ? '' : '';
    // fallback key by email
    const key = `login:email:${String(email)}`;
    const blocked = await isBlockedKey(key, 5, 10 * 60); // 5 attempts per 10 minutes
    if (blocked) {
      return fail(429, { error: 'Muitas tentativas. Tente novamente em alguns minutos.' });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { email: String(email) } });
    if (!user || !(await argon2.verify(user.passwordHash, password.toString()))) {
      // failed login; Redis counter already incremented by isBlockedKey
      return fail(400, { error: 'Credenciais inválidas.' });
    }

    // successful login: reset brute-force counters
    await resetKey(key);

    // Criar sessão server-side
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    await prisma.session.create({ data: { id: sessionId, userId: user.id, expiresAt } });

    // Reset brute-force counter
    cookies.set(key, '0', { path: '/', httpOnly: true });

    // Cookie seguro e assinado
    const isProd = process.env.NODE_ENV === 'production';
    const signed = signSession(sessionId);
    cookies.set('session', signed, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      maxAge: SESSION_DAYS * 24 * 60 * 60
    });

    throw redirect(303, '/app');
  }
};
