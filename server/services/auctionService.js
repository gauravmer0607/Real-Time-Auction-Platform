import Auction from '../models/Auction.js';
import logger from '../utils/logger.js';


//Activates auctions whose start time has arrived.
export const activatePendingAuctions = async () => {
  try {
    const now = new Date();

    // Activate pending auctions
    const result = await Auction.updateMany(
      {
        status: 'pending',
        startTime: { $lte: now },
      },
      {
        $set: { status: 'live' },
      }
    );

    if (result.modifiedCount > 0) {
      logger.info(`Activated ${result.modifiedCount} auction(s).`);
    }
  } catch (error) {
    logger.error(`Failed to activate auctions: ${error.message}`);
  }
};

// Completes auctions that have reached their end time.
export const resolveExpiredAuctions = async () => {
  try {
    const now = new Date();

    const expiredAuctions = await Auction.find({
      status: 'live',
      endTime: { $lte: now },
    });

    if (expiredAuctions.length === 0) return;

    logger.info(`Processing ${expiredAuctions.length} expired auction(s).`);

    for (const auction of expiredAuctions) {
      // No bids were placed
      if (!auction.highestBidder) {
        auction.status = 'completed';
        await auction.save();

        logger.info(`Auction ${auction._id} ended with no bids.`);
        continue;
      }

      // Reserve price not met
      if (
        auction.reservePrice &&
        auction.currentBid < auction.reservePrice
      ) {
        auction.status = 'completed';

        logger.info(`Auction ${auction._id} ended below reserve price.`);
      } else {
        // Successful auction
        auction.status = 'completed';

        logger.info(
          `Auction ${auction._id} completed. Winner: ${auction.highestBidder}`
        );
      }

      await auction.save();

      // Future: notify the winner and seller
    }
  } catch (error) {
    logger.error(`Failed to resolve expired auctions: ${error.message}`);
  }
};