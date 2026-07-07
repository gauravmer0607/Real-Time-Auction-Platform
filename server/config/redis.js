import { createClient } from "redis";
import logger from "../utils/logger.js";

const redisClient = createClient({
  url: process.env.REDIS_URL,
});

redisClient.on("connect", () => {
  logger.info("Connecting to Redis...");
});

redisClient.on("ready", () => {
  logger.info("Redis connection established.");
});

redisClient.on("error", (err) => {
  logger.error(`Redis error: ${err.message}`);
});

redisClient.on("end", () => {
  logger.warn("Redis connection closed.");
});

const connectRedis = async () => {
  try {
    await redisClient.connect();
  } catch (error) {
    logger.error(`Failed to connect to Redis: ${error.message}`);
  }
};

export { redisClient, connectRedis };
