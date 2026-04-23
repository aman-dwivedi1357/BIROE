import Redis from 'ioredis';
import logger from './logger.js';
import dotenv from 'dotenv';

dotenv.config();

const redis = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

redis.on('connect', () => logger.info('Redis Connected'));
redis.on('error', (err) => logger.error(`Redis Error: ${err.message}`));

export default redis;
