import { redirect } from '@sveltejs/kit';
import { getPrisma } from '$lib/prisma';
import { unsignSession } from '$lib/session';

export const actions = {
  default: async ({ cookies }) => {
    const sessionId = cookies.get('session');
    if (sessionId) {
      const prisma = getPrisma();
      const parsed = unsignSession(sessionId);
      if (parsed) {
        try {
          await prisma.session.delete({ where: { id: parsed } });
        } catch (e) {
          // ignore if not found
        }
      }
    }
    cookies.delete('session', { path: '/' });
    throw redirect(303, '/login');
  }
};
