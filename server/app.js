import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';

// Load environmental parameters
dotenv.config();

import errorHandler from './middleware/errorHandler.js';

const app = express();

// Security Hardening Layer 
app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10kb' })); // Prevents large payload flooding

// Data Cleansing Layers (Protects against NoSQL injection and XSS scripts)
app.use(mongoSanitize());

// Primary Diagnostic Probe Check
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ success: true, message: 'Server systems operating nominally.' });
});

// Centralized Error Capturing Interface
app.use(errorHandler);

export default app;