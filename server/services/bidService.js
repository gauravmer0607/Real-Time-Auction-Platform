import Auction from "../models/Auction.js";
import Bid from "../models/Bid.js";
import ErrorResponse from "../utils/errorResponse.js";
import { updateAuctionBidCache } from "./redisService.js";
import logger from "../utils/logger.js";
import { evaluateAndTriggerAutoBids } from "./autoBidService.js";

// Process a bid and update the auction.
export const processBidPlacement = async (auctionId, bidderId, amount) => {
  // Find the auction
  const auction = await Auction.findById(auctionId);

  if (!auction) {
    throw new ErrorResponse("Auction not found.", 404);
  }

  // Validate the bid
  if (auction.status !== "live" || auction.endTime < new Date()) {
    throw new ErrorResponse("Auction is no longer active.", 400);
  }

  if (auction.seller.toString() === bidderId) {
    throw new ErrorResponse("You cannot bid on your own auction.", 400);
  }

  if (amount <= auction.currentBid) {
    throw new ErrorResponse(
      `Bid must be greater than ₹${auction.currentBid}.`,
      400,
    );
  }

  // Atomically update the auction to prevent race conditions
  const updatedAuction = await Auction.findOneAndUpdate(
    {
      _id: auctionId,
      status: "live",
      currentBid: { $lt: amount },
    },
    {
      $set: {
        currentBid: amount,
        highestBidder: bidderId,
      },
      $inc: {
        totalBidsCount: 1,
      },
    },
    { new: true },
  );

  if (!updatedAuction) {
    throw new ErrorResponse("A higher bid has already been placed.", 409);
  }

  // Save the bid
  const bid = await Bid.create({
    auction: auctionId,
    bidder: bidderId,
    amount,
  });

  // Extend the auction if a bid is placed in the last 30 seconds
  let isClockExtended = false;

  const timeRemaining = updatedAuction.endTime.getTime() - Date.now();

  if (timeRemaining > 0 && timeRemaining <= 30000) {
    updatedAuction.endTime = new Date(
      updatedAuction.endTime.getTime() + 2 * 60 * 1000,
    );

    await updatedAuction.save();

    isClockExtended = true;

    logger.info(`Auction ${auctionId} extended due to late bid.`);
  }

  // Update Redis cache
  await updateAuctionBidCache(auctionId, amount, bidderId);

  process.nextTick(async () => {
    await evaluateAndTriggerAutoBids(auctionId);
  });

  return {
    auction: updatedAuction,
    bid,
    isClockExtended,
  };
};
