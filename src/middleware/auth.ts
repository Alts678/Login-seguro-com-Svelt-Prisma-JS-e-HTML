import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { unsignSession } from '../lib/session.js';

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string };
      sessionId?: string;
    }
  }
}

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const signed = req.headers.cookie
    ?.split('; ')
    .find((c) => c.startsWith('session='))
    ?.slice(8);

  if (signed) {
    const sessionId = unsignSession(signed);
    if (sessionId) {
      const session = await prisma.session.findUnique({
        where: { id: sessionId },
        include: { user: true }
      });
      if (session && new Date(session.expiresAt) > new Date()) {
        req.user = { id: session.user.id, email: session.user.email };
        req.sessionId = sessionId;
      }
    }
  }

  next();
}
