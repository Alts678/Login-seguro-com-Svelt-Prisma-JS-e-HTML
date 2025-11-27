import { createClient } from 'redis';

let client: ReturnType<typeof createClient> | null = null;

export function getRedis() {
  if (!client) {
    const url = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
    client = createClient({ url });
    client.on('error', (err) => console.error('Redis Client Error', err));
    client.connect().catch((e) => console.error('Redis connect error', e));
  }
  return client;
}
