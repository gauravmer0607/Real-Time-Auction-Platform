import logger from "../utils/logger.js";
import {
  trackRoomOccupancy,
  getAuctionCacheMetrics,
} from "../services/redisService.js";
import { mountBidSocketHandlers } from './bidSocket.js';

export const handleAuctionSockets = (io) => {
  io.on("connection", (socket) => {
    logger.info(`Socket connected: ${socket.user.id} (${socket.id})`);

    mountBidSocketHandlers(io, socket);

    // Join an auction room
    socket.on("joinAuction", async ({ auctionId }) => {
      if (!auctionId) return;

      const room = `auction_room:${auctionId}`;
      socket.join(room);

      const participantCount = await trackRoomOccupancy(auctionId, 1);
      const metrics = await getAuctionCacheMetrics(auctionId);

      // Sync room data with all connected participants
      io.to(room).emit("roomMetricsUpdated", {
        auctionId,
        participantCount,
        currentBid: metrics?.currentBid || "0",
      });

      logger.debug(
        `${socket.user.name} joined auction ${auctionId} (${participantCount} participants)`,
      );
    });

    // Leave an auction room
    socket.on("leaveAuction", async ({ auctionId }) => {
      if (!auctionId) return;

      const room = `auction_room:${auctionId}`;
      socket.leave(room);

      const participantCount = await trackRoomOccupancy(auctionId, -1);

      io.to(room).emit("roomMetricsUpdated", {
        auctionId,
        participantCount,
      });

      logger.debug(
        `${socket.user.name} left auction ${auctionId} (${participantCount} participants)`,
      );
    });

    socket.on("disconnect", () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });
};
