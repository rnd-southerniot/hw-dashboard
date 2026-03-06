const Redis = require('ioredis');
const logger = require('./logger');

let redis;

function getRedis() {
  if (!redis) {
    redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: true,
    });
    redis.on('error', (err) => logger.error('Redis error', { error: err.message }));
    redis.on('connect', () => logger.info('Redis connected'));
  }
  return redis;
}

/**
 * Get a cached value. Returns parsed JSON or null.
 * @param {string} key
 */
async function get(key) {
  try {
    const val = await getRedis().get(key);
    return val ? JSON.parse(val) : null;
  } catch (err) {
    logger.warn('Redis get failed', { key, error: err.message });
    return null;
  }
}

/**
 * Set a cached value with TTL in seconds.
 * @param {string} key
 * @param {*} value
 * @param {number} ttlSeconds
 */
async function set(key, value, ttlSeconds = 300) {
  try {
    await getRedis().setex(key, ttlSeconds, JSON.stringify(value));
  } catch (err) {
    logger.warn('Redis set failed', { key, error: err.message });
  }
}

async function del(key) {
  try {
    await getRedis().del(key);
  } catch (err) {
    logger.warn('Redis del failed', { key, error: err.message });
  }
}

module.exports = { get, set, del, getRedis };
