import { redisClient } from '../config/redis.js';
import logger from '../utils/logger.js';


//Creates the Redis cache for an auction if it doesn't already exist.
export const initializeAuctionCache = async (auctionId, startingPrice) => {
  const key = `auction:${auctionId}`;

  try {
    // Don't overwrite an existing cache
    const exists = await redisClient.exists(key);

    if (!exists) {
      await redisClient.hSet(key, {
        currentBid: startingPrice.toString(),
        highestBidder: 'none',
        participantCount: '0',
      });

      // Remove stale auction data after 24 hours
      await redisClient.expire(key, 86400);

      logger.debug(`Auction cache initialized: ${auctionId}`);
    }
  } catch (error) {
    logger.error(`Failed to initialize auction cache: ${error.message}`);
  }
};

//Updates the latest bid information in Redis.
export const updateAuctionBidCache = async (auctionId, price, bidderId) => {
  const key = `auction:${auctionId}`;

  try {
    await redisClient.hSet(key, {
      currentBid: price.toString(),
      highestBidder: bidderId.toString(),
    });
  } catch (error) {
    logger.error(`Failed to update auction bid cache: ${error.message}`);
  }
};


//Updates the number of active participants in an auction room.
export const trackRoomOccupancy = async (auctionId, variance) => {
  const key = `auction:${auctionId}`;

  try {
    const participantCount = await redisClient.hIncrBy(
      key,
      'participantCount',
      variance
    );

    // Prevent participant count from going below zero
    if (participantCount < 0) {
      await redisClient.hSet(key, 'participantCount', '0');
      return 0;
    }

    return participantCount;
  } catch (error) {
    logger.error(`Failed to update participant count: ${error.message}`);
    return 0;
  }
};

//Returns the cached data for an auction.
export const getAuctionCacheMetrics = async (auctionId) => {
  const key = `auction:${auctionId}`;

  try {
    return await redisClient.hGetAll(key);
  } catch (error) {
    logger.error(`Failed to fetch auction cache: ${error.message}`);
    return null;
  }
};