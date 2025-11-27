import { redirect } from '@sveltejs/kit';
import { getPrisma } from '$lib/prisma';
import { unsignSession } from '$lib/session';

export const handle = async ({ event, resolve }) => {
  const signed = event.cookies.get('session');
  if (signed) {
    const sessionId = unsignSession(signed);
    if (sessionId) {
      const prisma = getPrisma();
      const session = await prisma.session.findUnique({
        where: { id: sessionId },
        include: { user: true }
      });
      if (session && new Date(session.expiresAt) > new Date()) {
        event.locals.user = { id: session.user.id, email: session.user.email };
      } else {
        // limpar cookie se inválida/expirada
        event.cookies.delete('session', { path: '/' });
        event.locals.user = null;
      }
    } else {
      // assinatura inválida
      event.cookies.delete('session', { path: '/' });
      event.locals.user = null;
    }
  } else {
    event.locals.user = null;
  }

  // Protege rotas /app
  if (event.url.pathname.startsWith('/app') && !event.locals.user) {
    throw redirect(303, '/login');
  }

  return resolve(event);
};
