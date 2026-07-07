import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';

// Load environmental parameters
dotenv.config();

import errorHandler from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import auctionRoutes from './routes/auctionRoutes.js';

const app = express();

// Security Hardening Layer 
app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10kb' }));


// Primary Diagnostic Probe Check
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ success: true, message: 'Server systems operating nominally.' });
});

// Bind Active Authentication Endpoints
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/auctions', auctionRoutes);

app.use(errorHandler);

export default app;