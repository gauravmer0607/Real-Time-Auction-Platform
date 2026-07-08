import mongoose from 'mongoose';

const AutoBidSchema = new mongoose.Schema(
  {
    auction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Auction',
      required: true,
      index: true,
    },

    bidder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    maxBudget: {
      type: Number,
      required: [true, 'Maximum bid amount is required.'],
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// One auto-bid per user per auction
AutoBidSchema.index(
  { auction: 1, bidder: 1 },
  { unique: true }
);

export default mongoose.model('AutoBid', AutoBidSchema);