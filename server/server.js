import http from 'http';

import app from './app.js';
import connectDB from './config/db.js';
import { connectRedis } from './config/redis.js';
import { initSocket } from './config/socket.js';
import initAuctionScheduler from './jobs/auctionScheduler.js';
import { handleAuctionSockets } from './sockets/auctionSocket.js';
import logger from './utils/logger.js';

const startServer = async () => {
  // Connect to database and Redis
  await connectDB();
  await connectRedis();

  // Start background jobs
  initAuctionScheduler();

  const server = http.createServer(app);

  const io = initSocket(server);
  handleAuctionSockets(io);

  const PORT = process.env.PORT || 5000;

  server.listen(PORT, () => {
    logger.info(
      `Server running on port ${PORT} (${process.env.NODE_ENV} mode)`
    );
  });

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (err) => {
    logger.error(`Unhandled Rejection: ${err.message}`);

    server.close(() => process.exit(1));
  });
};

startServer();