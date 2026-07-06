import { createClient } from "redis";
import logger from "../utils/logger.js";

const redisClient = createClient({
  url: process.env.REDIS_URL,
});

redisClient.on('connect', () => logger.info('Redis Node Initializing...'));
redisClient.on('ready', () => logger.info('Redis Client Securely Tied to Memory Mesh.'));
redisClient.on('error', (err) => logger.error(`Redis Operational Exception: ${err.message}`));
redisClient.on('end', () => logger.warn('Redis Connection Disconnected.'));

const connectRedis = async () => {
  try {
    await redisClient.connect();
  } catch (error) {
    logger.error(`Could not establish Redis baseline connectivity: ${error.message}`);
  }
};

export { redisClient, connectRedis };
