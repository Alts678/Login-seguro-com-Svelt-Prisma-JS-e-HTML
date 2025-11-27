import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: './prisma/schema.prisma',
  // Datasource moved here (Prisma v7+):
  datasource: {
    url: 'file:./dev.db'
  }
});