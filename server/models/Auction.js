import mongoose from 'mongoose';

const AuctionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'An auction item title heading must be declared'],
      trim: true,
      maxlength: [100, 'Title cannot stretch past a 100 character threshold'],
    },
    description: {
      type: String,
      required: [true, 'Please supply item condition details and description text'],
      maxlength: [2000, 'Description bound locked to 2000 characters maximum'],
    },
    category: {
      type: String,
      required: [true, 'An inventory taxonomy category assignment is mandatory'],
      index: true,
    },
    images: {
      type: [String],
      validate: [
        (val) => val.length > 0,
        'Provide at least one media asset visual link representation for buyers',
      ],
    },
    startingPrice: {
      type: Number,
      required: [true, 'Set base starting auction entry price threshold valuation'],
      min: [0, 'Base evaluation matrix starting prices cannot drop below zero'],
    },
    reservePrice: {
      type: Number,
      default: 0, // The minimum price a seller will accept. If not met, auction fails.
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
      required: [true, 'Declare when live network bidding window begins'],
      default: Date.now,
    },
    endTime: {
      type: Date,
      required: [true, 'A strict conclusion final close timestamp must be recorded'],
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

// Compound indexing targeting compound lookups safely
AuctionSchema.index({ status: 1, endTime: 1 });

export default mongoose.model('Auction', AuctionSchema);