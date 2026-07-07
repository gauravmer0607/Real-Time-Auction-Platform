import cron from 'node-cron';
import {
  activatePendingAuctions,
  resolveExpiredAuctions,
} from '../services/auctionService.js';
import logger from '../utils/logger.js';

const initAuctionScheduler = () => {
  logger.info('Initializing auction scheduler...');

  // Run every minute
  cron.schedule('* * * * *', async () => {
    logger.debug('Running scheduled auction tasks...');

    await Promise.all([
      activatePendingAuctions(),
      resolveExpiredAuctions(),
    ]);
  });

  logger.info('Auction scheduler started.');
};

export default initAuctionScheduler;