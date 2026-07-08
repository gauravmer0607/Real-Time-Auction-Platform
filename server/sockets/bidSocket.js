import { processBidPlacement } from "../services/bidService.js";
import logger from "../utils/logger.js";

export const mountBidSocketHandlers = (io, socket) => {
  // Handle bid placement
  socket.on("placeBid", async ({ auctionId, amount }) => {
    try {
      if (!auctionId || !amount) {
        return socket.emit("bidExecutionError", {
          message: "Invalid bid data.",
        });
      }

      const bidAmount = Number(amount);
      const userId = socket.user.id;

      // Process the bid
      const result = await processBidPlacement(auctionId, userId, bidAmount);

      // Broadcast updated auction data
      io.to(`auction_room:${auctionId}`).emit("bidAccepted", {
        auctionId,
        currentBid: result.auction.currentBid,
        highestBidderName: socket.user.name,
        totalBidsCount: result.auction.totalBidsCount,
        endTime: result.auction.endTime,
      });

      // Notify clients if the auction was extended
      if (result.isClockExtended) {
        io.to(`auction_room:${auctionId}`).emit("auctionTimerExtended", {
          auctionId,
          newEndTime: result.auction.endTime,
        });
      }

      logger.debug(`Bid of ₹${bidAmount} placed for auction ${auctionId}.`);
    } catch (error) {
      logger.error(`Bid processing failed: ${error.message}`);

      socket.emit("bidExecutionError", {
        message: error.message || "Failed to process bid.",
      });
    }
  });
};
