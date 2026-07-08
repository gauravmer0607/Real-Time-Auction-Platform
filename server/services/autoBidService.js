import AutoBid from "../models/AutoBid.js";
import Auction from "../models/Auction.js";
import { processBidPlacement } from "./bidService.js";
import { getIO } from "../config/socket.js";
import logger from "../utils/logger.js";

const BID_INCREMENT_STEP = 1000; // Auto-bid increment


// Process auto-bids for an auction.
export const evaluateAndTriggerAutoBids = async (auctionId) => {
  logger.debug(`Checking auto-bids for auction ${auctionId}.`);

  // Get active auto-bids
  const configurations = await AutoBid.find({
    auction: auctionId,
    isActive: true,
  }).sort({ createdAt: 1 });

  if (configurations.length === 0) return;

  const io = getIO();

  const auction = await Auction.findById(auctionId);
  if (!auction || auction.status !== "live") return;

  // Ignore the current highest bidder
  const viableConfigs = configurations.filter(
    (config) => config.bidder.toString() !== auction.highestBidder?.toString(),
  );

  if (viableConfigs.length === 0) return;

  // Find the highest auto-bid limit
  const topTargetProxy = viableConfigs.reduce((prev, current) =>
    prev.maxBudget > current.maxBudget ? prev : current,
  );

  const prospectiveBidAmount = auction.currentBid + BID_INCREMENT_STEP;

  // Place the next auto-bid if it's within the user's budget
  if (prospectiveBidAmount <= topTargetProxy.maxBudget) {
    try {
      logger.info(
        `Auto-bid placed: ₹${prospectiveBidAmount} by user ${topTargetProxy.bidder}.`,
      );

      const resolution = await processBidPlacement(
        auctionId,
        topTargetProxy.bidder.toString(),
        prospectiveBidAmount,
      );

      // Broadcast the updated bid
      io.to(`auction_room:${auctionId}`).emit("bidAccepted", {
        auctionId,
        currentBid: resolution.auction.currentBid,
        highestBidderName: `AutoBidder_${topTargetProxy.bidder
          .toString()
          .substring(0, 4)}`,
        totalBidsCount: resolution.auction.totalBidsCount,
        endTime: resolution.auction.endTime,
      });

      // Continue checking for competing auto-bids
      process.nextTick(() => {
        evaluateAndTriggerAutoBids(auctionId);
      });
    } catch (error) {
      logger.error(`Auto-bid failed: ${error.message}`);
    }
  } else {
    // Disable auto-bid if the limit has been reached
    topTargetProxy.isActive = false;
    await topTargetProxy.save();

    logger.debug(`Auto-bid disabled for user ${topTargetProxy.bidder}.`);
  }
};
