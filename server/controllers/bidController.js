import AutoBid from "../models/AutoBid.js";
import Auction from "../models/Auction.js";
import ErrorResponse from "../utils/errorResponse.js";
import { evaluateAndTriggerAutoBids } from "../services/autoBidService.js";

// @desc    Configure auto-bid
// @route   POST /api/v1/bids/auto
// @access  Private/Buyer
export const configureProxyAutoBid = async (req, res, next) => {
  try {
    const { auctionId, maxBudget } = req.body;
    const bidderId = req.user.id;

    if (!auctionId || !maxBudget) {
      return next(
        new ErrorResponse("Auction ID and maximum budget are required.", 400),
      );
    }

    const auction = await Auction.findById(auctionId);

    if (!auction || auction.status !== "live") {
      return next(new ErrorResponse("Auction is not active.", 400));
    }

    if (auction.seller.toString() === bidderId) {
      return next(
        new ErrorResponse(
          "You cannot enable auto-bid on your own auction.",
          400,
        ),
      );
    }

    if (Number(maxBudget) <= auction.currentBid) {
      return next(
        new ErrorResponse(
          "Maximum budget must be higher than the current bid.",
          400,
        ),
      );
    }

    // Create or update the user's auto-bid
    const autoBidConfig = await AutoBid.findOneAndUpdate(
      {
        auction: auctionId,
        bidder: bidderId,
      },
      {
        maxBudget: Number(maxBudget),
        isActive: true,
      },
      {
        new: true,
        upsert: true,
      },
    );

    res.status(200).json({
      success: true,
      message: "Auto-bid configured successfully.",
      data: autoBidConfig,
    });

    // Start auto-bid evaluation
    process.nextTick(() => {
      evaluateAndTriggerAutoBids(auctionId);
    });
  } catch (err) {
    next(err);
  }
};
