import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { unsignSession, signSession } from '../lib/session.js';
import { randomUUID } from 'crypto';

const router = Router();
const SESSION_DAYS = 7;

router.get('/', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const sessions = await prisma.session.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' }
    });
    res.json(sessions.map((s) => ({ id: s.id, createdAt: s.createdAt, expiresAt: s.expiresAt })));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

 
router.delete('/:id', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const { id } = req.params;
    const session = await prisma.session.findUnique({ where: { id } });
    if (!session || session.userId !== req.user.id) {
      return res.status(404).json({ error: 'Session not found' });
    }

    await prisma.session.delete({ where: { id } });
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/sessions - rotacionar sessão
router.post('/', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const newSessionId = randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    await prisma.session.create({ data: { id: newSessionId, userId: req.user.id, expiresAt } });

     
    if (req.sessionId) {
      await prisma.session.delete({ where: { id: req.sessionId } }).catch(() => {});
    }

    
    const signed = signSession(newSessionId);
    res.setHeader('Set-Cookie', `session=${signed}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_DAYS * 24 * 60 * 60}`);
    res.json({ ok: true, sessionId: signed });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
