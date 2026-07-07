import mongoose from 'mongoose';

const AuctionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required.'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters.'],
    },

    description: {
      type: String,
      required: [true, 'Description is required.'],
      maxlength: [2000, 'Description cannot exceed 2000 characters.'],
    },

    category: {
      type: String,
      required: [true, 'Category is required.'],
      index: true,
    },

    images: {
      type: [String],
      validate: [
        (val) => val.length > 0,
        'At least one image is required.',
      ],
    },

    startingPrice: {
      type: Number,
      required: [true, 'Starting price is required.'],
      min: [0, 'Starting price cannot be negative.'],
    },

    reservePrice: {
      type: Number,
      default: 0, // Minimum price the seller is willing to accept
    },

    currentBid: {
      type: Number,
      default: function () {
        return this.startingPrice;
      },
    },

    highestBidder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    startTime: {
      type: Date,
      required: [true, 'Start time is required.'],
      default: Date.now,
    },

    endTime: {
      type: Date,
      required: [true, 'End time is required.'],
      index: true,
    },

    status: {
      type: String,
      enum: ['pending', 'live', 'completed', 'cancelled'],
      default: 'pending',
      index: true,
    },

    totalBidsCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Optimize queries for active and ending auctions
AuctionSchema.index({ status: 1, endTime: 1 });

export default mongoose.model('Auction', AuctionSchema);