import { getReadyRedisClient } from '../config/redis.js';

export const REPORT_CACHE_TTL_SECONDS = 300;

export function buildReportCacheKey(userId, selectedDate) {
  return `reports:${userId}:${selectedDate}`;
}

// Reads and parses a cached JSON value; returns null on miss or Redis error.
export async function getCachedJson(key) {
  const client = await getReadyRedisClient();
  if (!client) return null;

  try {
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Stores a JSON value in Redis with a TTL; silently skips on Redis error.
export async function setCachedJson(
  key,
  value,
  ttlSeconds = REPORT_CACHE_TTL_SECONDS
) {
  const client = await getReadyRedisClient();
  if (!client) return;

  try {
    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch {
    // Ignore cache write failures so Postgres remains the source of truth.
  }
}

// Removes all cached report keys for a user whenever their readings change.
export async function clearUserReportCache(userId) {
  const client = await getReadyRedisClient();
  if (!client) return;

  const pattern = `reports:${userId}:*`;
  let cursor = '0';

  try {
    do {
      const [nextCursor, keys] = await client.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100
      );
      cursor = nextCursor;

      if (keys.length > 0) {
        await client.del(...keys);
      }
    } while (cursor !== '0');
  } catch {
    // Ignore cache invalidation failures so reading mutations still succeed.
  }
}
