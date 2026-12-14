import Redis from 'ioredis';

let redisClient = null;
let loggedRedisWarning = false;

// Returns a shared Redis client when REDIS_URL is configured, or null if caching is disabled.
export function getRedisClient() {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    return null;
  }

  if (!redisClient) {
    const usesTls =
      redisUrl.startsWith('rediss://') || redisUrl.includes('upstash.io');

    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      enableReadyCheck: true,
      enableOfflineQueue: false,
      lazyConnect: true,
      tls: usesTls ? {} : undefined,
    });

    redisClient.on('error', (err) => {
      if (!loggedRedisWarning) {
        console.warn('Redis unavailable, falling back to PostgreSQL:', err.message);
        loggedRedisWarning = true;
      }
    });

    redisClient.on('ready', () => {
      loggedRedisWarning = false;
    });
  }

  return redisClient;
}

// Ensures the lazy Redis client is connected and ready before issuing commands.
export async function getReadyRedisClient() {
  const client = getRedisClient();
  if (!client) return null;

  if (client.status === 'ready') {
    return client;
  }

  if (client.status === 'wait') {
    try {
      await client.connect();
      return client.status === 'ready' ? client : null;
    } catch {
      return null;
    }
  }

  return null;
}

// Gracefully closes the Redis connection if one was opened.
export async function closeRedis() {
  if (redisClient) {
    await redisClient.quit().catch(() => redisClient.disconnect());
    redisClient = null;
  }
}
