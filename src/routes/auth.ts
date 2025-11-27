import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { signSession } from '../lib/session.js';
import { getRedis } from '../lib/redis.js';
import argon2 from 'argon2';
import { randomUUID } from 'crypto';
import { rateLimitLogin } from '../middleware/rateLimitLogin.js';

const router = Router();
const SESSION_DAYS = 7;

router.post('/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hash = await argon2.hash(password);
    const user = await prisma.user.create({ data: { email, passwordHash: hash } });

    res.status(201).json({ user: { id: user.id, email: user.email } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/login', rateLimitLogin, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await argon2.verify(user.passwordHash, password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Create session
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    await prisma.session.create({ data: { id: sessionId, userId: user.id, expiresAt } });

    // Reset rate-limit counter
    const redis = await getRedis();
    await redis.del(`login_attempts:${email}`);

    // Sign and return session
    const signed = signSession(sessionId);
    res.setHeader('Set-Cookie', `session=${signed}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_DAYS * 24 * 60 * 60}`);
    res.json({ user: { id: user.id, email: user.email }, sessionId: signed });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/logout', async (req, res) => {
  try {
    if (req.sessionId) {
      await prisma.session.delete({ where: { id: req.sessionId } }).catch(() => {});
    }
    res.setHeader('Set-Cookie', 'session=; HttpOnly; Path=/; Max-Age=0');
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
