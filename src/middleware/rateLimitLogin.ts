import { Request, Response, NextFunction } from 'express';
import { getRedis } from '../lib/redis.js';

const MAX_ATTEMPTS = 5;
const BLOCK_TIME = 10 * 60; // 10 minutos em segundos

export async function rateLimitLogin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const email = req.body?.email;
  if (!email) {
    return res.status(400).json({ error: 'Email required' });
  }

  const redis = await getRedis();
  const key = `login_attempts:${email}`;
  const blockedKey = `${key}:blocked`;

  // Verificar se bloqueado
  const blocked = await redis.get(blockedKey);
  if (blocked) {
    return res.status(429).json({ error: 'Too many attempts. Try again later.' });
  }

  // Contar tentativas
  const attempts = await redis.incr(key);
  if (attempts === 1) {
    await redis.expire(key, BLOCK_TIME);
  }

  if (attempts >= MAX_ATTEMPTS) {
    await redis.setEx(blockedKey, BLOCK_TIME, '1');
    return res.status(429).json({ error: 'Too many attempts. Try again later.' });
  }

  next();
}
