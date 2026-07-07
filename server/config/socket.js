import { Server } from 'socket.io';
import logger from '../utils/logger.js';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

let io;

// Initialize Socket.IO and configure authentication.
export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: true,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Authenticate every incoming socket connection
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth.token ||
        socket.handshake.headers['x-auth-token'];

      if (!token) {
        return next(new Error('Authentication required'));
      }

      // Remove "Bearer " prefix if present
      const cleanToken = token.startsWith('Bearer ')
        ? token.split(' ')[1]
        : token;

      const decoded = jwt.verify(cleanToken, process.env.JWT_SECRET);

      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return next(new Error('User not found'));
      }

      // Make authenticated user available in socket events
      socket.user = {
        id: user._id.toString(),
        name: user.name,
        role: user.role,
      };

      next();
    } catch (err) {
      logger.error(`Socket auth failed: ${err.message}`);
      next(new Error('Invalid or expired token'));
    }
  });

  return io;
};


// Returns the initialized Socket.IO instance.
export const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO has not been initialized.');
  }

  return io;
};