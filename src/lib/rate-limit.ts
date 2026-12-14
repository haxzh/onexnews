import { createHash } from "node:crypto";
import { Redis } from "@upstash/redis";

type RateLimitResult = { allowed: boolean; retryAfterSeconds: number };
type MemoryBucket = { count: number; expiresAt: number };
type RateLimitGlobal = typeof globalThis & { onexRateLimitRedis?: Redis };

const globalForRateLimit = globalThis as RateLimitGlobal;
const memoryBuckets = new Map<string, MemoryBucket>();

function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  globalForRateLimit.onexRateLimitRedis ??= new Redis({ url, token });
  return globalForRateLimit.onexRateLimitRedis;
}

function getClientHash(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  return createHash("sha256").update(forwardedFor || realIp || "unknown").digest("hex");
}

function checkMemoryRateLimit(key: string, limit: number, windowMs: number, now: number): RateLimitResult {
  for (const [bucketKey, bucket] of memoryBuckets) {
    if (bucket.expiresAt <= now) memoryBuckets.delete(bucketKey);
  }

  const current = memoryBuckets.get(key);
  if (!current || current.expiresAt <= now) {
    memoryBuckets.set(key, { count: 1, expiresAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: Math.ceil(windowMs / 1000) };
  }

  current.count += 1;
  return {
    allowed: current.count <= limit,
    retryAfterSeconds: Math.max(1, Math.ceil((current.expiresAt - now) / 1000)),
  };
}

export async function checkPublicRateLimit(
  request: Request,
  name: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const clientHash = getClientHash(request);
  const window = Math.floor(now / windowMs);
  const key = `${name}:${clientHash}:${window}`;
  const redis = getRedis();

  if (redis) {
    try {
      const count = await redis.incr(`rate-limit:${key}`);
      await redis.expire(`rate-limit:${key}`, windowSeconds + 1);
      return {
        allowed: count <= limit,
        retryAfterSeconds: Math.max(1, Math.ceil(((window + 1) * windowMs - now) / 1000)),
      };
    } catch (error) {
      console.warn("Redis rate limit unavailable; using in-memory limit:", error);
    }
  }

  return checkMemoryRateLimit(key, limit, windowMs, now);
}
