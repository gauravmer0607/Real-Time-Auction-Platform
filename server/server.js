import app from './app.js';
import connectDB from './config/db.js';
import { connectRedis } from './config/redis.js';
import logger from './utils/logger.js';

const startServer = async () => {
  // Fire connectivity engines
  await connectDB();
  await connectRedis();

  const PORT = process.env.PORT || 5000;

  const server = app.listen(PORT, () => {
    logger.info(`BidStorm Core Online. Listening on Port ${PORT} inside [${process.env.NODE_ENV}] environment`);
  });

  // Handle unhandled asynchronous runtime promise rejections gracefully
  process.on('unhandledRejection', (err) => {
    logger.error(`Critical Execution Gap (Unhandled Rejection): ${err.message}`);
    server.close(() => process.exit(1));
  });
};

startServer();