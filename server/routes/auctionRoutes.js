import express from 'express';
import {
  createAuction,
  getAllAuctions,
  getAuctionById,
  updateAuction,
  cancelAuction
} from '../controllers/auctionController.js';
import { protect, authorize } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

// Publicly reachable pathways
router.get('/', getAllAuctions);
router.get('/:id', getAuctionById);

// Protected functional paths
router.post('/', protect, authorize('seller', 'admin'), upload.array('images', 5), createAuction);
router.put('/:id', protect, authorize('seller', 'admin'), updateAuction);
router.delete('/:id', protect, authorize('seller', 'admin'), cancelAuction);

export default router;