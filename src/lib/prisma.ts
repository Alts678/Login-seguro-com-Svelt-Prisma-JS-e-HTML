import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { __prisma?: PrismaClient };

export function getPrisma(): PrismaClient {
	if (!globalForPrisma.__prisma) {
		globalForPrisma.__prisma = new PrismaClient();
	}
	return globalForPrisma.__prisma;
}
