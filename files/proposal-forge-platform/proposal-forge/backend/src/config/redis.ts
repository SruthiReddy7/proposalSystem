import Redis from 'ioredis';
import { logger } from '../utils/logger';

let redisClient: Redis;

export async function connectRedis(): Promise<Redis> {
  redisClient = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    lazyConnect: true,
  });

  redisClient.on('connect', () => logger.info('✅ Redis connected'));
  redisClient.on('error', (err) => logger.error('Redis error', err));
  redisClient.on('close', () => logger.warn('Redis connection closed'));

  await redisClient.connect();
  return redisClient;
}

export function getRedis(): Redis {
  if (!redisClient) throw new Error('Redis not initialized');
  return redisClient;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const val = await getRedis().get(key);
  return val ? JSON.parse(val) : null;
}

export async function cacheSet(key: string, value: unknown, ttlSeconds = 3600): Promise<void> {
  await getRedis().setex(key, ttlSeconds, JSON.stringify(value));
}

export async function cacheDel(key: string): Promise<void> {
  await getRedis().del(key);
}
