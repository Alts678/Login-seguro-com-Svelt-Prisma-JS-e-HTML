import { fail, redirect } from '@sveltejs/kit';
import { getPrisma } from '$lib/prisma';
import argon2 from 'argon2';

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const email = data.get('email');
    const password = data.get('password');

    if (!email || !password) {
      return fail(400, { error: 'Email e senha são obrigatórios.' });
    }

    const prisma = getPrisma();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return fail(400, { error: 'Usuário já existe.' });
    }

    const hash = await argon2.hash(password.toString());
    await prisma.user.create({ data: { email: String(email), passwordHash: hash } });
    throw redirect(303, '/login');
  }
};
