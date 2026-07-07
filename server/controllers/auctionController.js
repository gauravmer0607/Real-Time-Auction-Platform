import Auction from "../models/Auction.js";
import ErrorResponse from "../utils/errorResponse.js";
import { uploadMultipleImages } from "../utils/imageUpload.js";
import {
  validateCreateAuction,
  validateUpdateAuction,
} from "../validations/auctionValidation.js";

// @desc    Create a new auction
// @route   POST /api/v1/auctions
// @access  Private (Seller)
export const createAuction = async (req, res, next) => {
  try {
    const { error } = validateCreateAuction(req.body);
    if (error) return next(new ErrorResponse(error.details[0].message, 400));

    if (!req.files || req.files.length === 0) {
      return next(new ErrorResponse("Please upload at least one image", 400));
    }

    // Upload images to Cloudinary
    const imageUrls = await uploadMultipleImages(req.files);

    const auctionData = {
      ...req.body,
      images: imageUrls,
      seller: req.user.id,
      // Start immediately if no start time is provided
      status: req.body.startTime ? "pending" : "live",
    };

    const auction = await Auction.create(auctionData);

    res.status(201).json({
      success: true,
      data: auction,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all auctions
// @route   GET /api/v1/auctions
// @access  Public
export const getAllAuctions = async (req, res, next) => {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      status,
      sort,
      page = 1,
      limit = 10,
    } = req.query;

    const query = {};

    // Search by title or description
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    if (category) query.category = category;
    if (status) query.status = status;

    // Apply price filters
    if (minPrice || maxPrice) {
      query.currentBid = {};

      if (minPrice) query.currentBid.$gte = Number(minPrice);
      if (maxPrice) query.currentBid.$lte = Number(maxPrice);
    }

    // Apply sorting
    let sortOptions = { createdAt: -1 };

    if (sort === "endingSoon") sortOptions = { endTime: 1 };
    if (sort === "highestBid") sortOptions = { currentBid: -1 };
    if (sort === "lowestBid") sortOptions = { currentBid: 1 };

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Auction.countDocuments(query);

    const auctions = await Auction.find(query)
      .populate("seller", "name email")
      .sort(sortOptions)
      .skip(skip)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: auctions.length,
      pagination: {
        totalItems: total,
        currentPage: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
      },
      data: auctions,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get auction by ID
// @route   GET /api/v1/auctions/:id
// @access  Public
export const getAuctionById = async (req, res, next) => {
  try {
    const auction = await Auction.findById(req.params.id)
      .populate("seller", "name email")
      .populate("highestBidder", "name");

    if (!auction) {
      return next(new ErrorResponse("Auction not found", 404));
    }

    res.status(200).json({
      success: true,
      data: auction,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update an auction
// @route   PUT /api/v1/auctions/:id
// @access  Private (Seller)
export const updateAuction = async (req, res, next) => {
  try {
    const { error } = validateUpdateAuction(req.body);

    if (error) {
      return next(new ErrorResponse(error.details[0].message, 400));
    }

    let auction = await Auction.findById(req.params.id);

    if (!auction) {
      return next(new ErrorResponse("Auction not found", 404));
    }

    if (
      auction.seller.toString() !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return next(
        new ErrorResponse("You are not authorized to update this auction", 403),
      );
    }

    if (auction.status !== "pending") {
      return next(
        new ErrorResponse(
          "Active or completed auctions cannot be updated",
          400,
        ),
      );
    }

    auction = await Auction.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      data: auction,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Cancel an auction
// @route   DELETE /api/v1/auctions/:id
// @access  Private (Seller)
export const cancelAuction = async (req, res, next) => {
  try {
    const auction = await Auction.findById(req.params.id);

    if (!auction) {
      return next(new ErrorResponse("Auction not found", 404));
    }

    if (
      auction.seller.toString() !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return next(
        new ErrorResponse("You are not authorized to cancel this auction", 403),
      );
    }

    if (auction.totalBidsCount > 0) {
      return next(
        new ErrorResponse("Auctions with active bids cannot be cancelled", 400),
      );
    }

    auction.status = "cancelled";
    await auction.save();

    res.status(200).json({
      success: true,
      message: "Auction cancelled successfully",
    });
  } catch (err) {
    next(err);
  }
};
