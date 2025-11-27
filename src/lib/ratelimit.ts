import { getRedis } from './redis';

const redis = getRedis();

export async function isBlockedKey(key: string, limit: number, windowSeconds: number) {
  try {
    const r = await redis.incr(key);
    if (r === 1) {
      await redis.expire(key, windowSeconds);
    }
    return r > limit ? r : 0;
  } catch (e) {
    console.error('RateLimit Redis error', e);
    // fail-open: if Redis unavailable, do not block
    return 0;
  }
}

export async function resetKey(key: string) {
  try {
    await redis.del(key);
  } catch (e) {
    console.error('RateLimit reset error', e);
  }
}
