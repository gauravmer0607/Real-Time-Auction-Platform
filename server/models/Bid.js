import mongoose from "mongoose";

const BidSchema = new mongoose.Schema(
  {
    auction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Auction",
      required: true,
      index: true,
    },

    bidder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    amount: {
      type: Number,
      required: [true, "Bid amount is required."],
    },
  },
  {
    timestamps: true,
  },
);

// Optimize queries for auction bids
BidSchema.index({ auction: 1, amount: -1 });

export default mongoose.model("Bid", BidSchema);
