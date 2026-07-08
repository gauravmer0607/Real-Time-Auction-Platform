import express from 'express';
import { configureProxyAutoBid } from '../controllers/bidController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/auto', protect, authorize('buyer'), configureProxyAutoBid);

export default router;