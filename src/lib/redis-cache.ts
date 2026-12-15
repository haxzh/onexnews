import { Redis } from "@upstash/redis";

type CacheGlobal = typeof globalThis & { onexRedis?: Redis };
const cacheGlobal = globalThis as CacheGlobal;

function getRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  cacheGlobal.onexRedis ??= new Redis({ url, token });
  return cacheGlobal.onexRedis;
}

/**
 * Read-through cache. Redis is optional: when it is not configured or is
 * temporarily unavailable, MongoDB remains the source of truth.
 */
export async function withRedisCache<T>(key: string, ttlSeconds: number, loader: () => Promise<T>): Promise<T> {
  const redis = getRedis();
  if (!redis) return loader();

  try {
    const cached = await redis.get<T>(key);
    if (cached !== null && cached !== undefined) return cached;
  } catch (error) {
    console.warn("Redis cache read failed; using MongoDB:", error);
  }

  const value = await loader();
  try {
    await redis.set(key, value, { ex: ttlSeconds });
  } catch (error) {
    console.warn("Redis cache write failed; serving database result:", error);
  }
  return value;
}

export async function invalidateNewsroomCache() {
  const redis = getRedis();
  if (!redis) return;
  const categories = [
    "all", "latest-news", "education", "business", "real-estate", "real-state", "events",
    "assets", "photo-gallery", "corporate-news", "csr-activity",
  ];
  const keys = [
    "pressbox:home:published:v2",
    ...categories.map((category) => `pressbox:category:${category}:v1`),
  ];
  try {
    await redis.del(...keys);
  } catch (error) {
    console.warn("Redis newsroom cache invalidation failed:", error);
  }
}
