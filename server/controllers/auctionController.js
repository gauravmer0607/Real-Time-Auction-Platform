import Auction from '../models/Auction.js';
import ErrorResponse from '../utils/errorResponse.js';
import { uploadMultipleImages } from '../utils/imageUpload.js';
import { validateCreateAuction, validateUpdateAuction } from '../validations/auctionValidation.js';

// @desc    Create new item auction listing
// @route   POST /api/v1/auctions
// @access  Private/Seller
export const createAuction = async (req, res, next) => {
  try {
    const { error } = validateCreateAuction(req.body);
    if (error) return next(new ErrorResponse(error.details[0].message, 400));

    if (!req.files || req.files.length === 0) {
      return next(new ErrorResponse('Please upload at least one product asset image', 400));
    }

    // Pass buffers directly across Cloudinary streams
    const imageUrls = await uploadMultipleImages(req.files);

    const auctionData = {
      ...req.body,
      images: imageUrls,
      seller: req.user.id,
      // Transition state automatically to live if start parameter is left empty
      status: req.body.startTime ? 'pending' : 'live'
    };

    const auction = await Auction.create(auctionData);

    res.status(201).json({ success: true, data: auction });
  } catch (err) {
    next(err);
  }
};

// @desc    Deep multi-param query marketplace marketplace search engine
// @route   GET /api/v1/auctions
// @access  Public
export const getAllAuctions = async (req, res, next) => {
  try {
    const { search, category, minPrice, maxPrice, status, sort, page = 1, limit = 10 } = req.query;
    const query = {};

    // Dynamic pattern match search filter mapping across text parameters
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    if (category) query.category = category;
    if (status) query.status = status;

    // Price query configuration checks
    if (minPrice || maxPrice) {
      query.currentBid = {};
      if (minPrice) query.currentBid.$gte = Number(minPrice);
      if (maxPrice) query.currentBid.$lte = Number(maxPrice);
    }

    // Sorting definition strategies
    let sortStrategy = { createdAt: -1 };
    if (sort === 'endingSoon') sortStrategy = { endTime: 1 };
    if (sort === 'highestBid') sortStrategy = { currentBid: -1 };
    if (sort === 'lowestBid') sortStrategy = { currentBid: 1 };

    const skipIndex = (Number(page) - 1) * Number(limit);
    const totalEntities = await Auction.countDocuments(query);

    const auctions = await Auction.find(query)
      .populate('seller', 'name email')
      .sort(sortStrategy)
      .skip(skipIndex)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: auctions.length,
      pagination: {
        totalItems: totalEntities,
        currentPage: Number(page),
        totalPages: Math.ceil(totalEntities / limit)
      },
      data: auctions
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Fetch isolated record profile by Unique ID string
// @route   GET /api/v1/auctions/:id
// @access  Public
export const getAuctionById = async (req, res, next) => {
  try {
    const auction = await Auction.findById(req.params.id)
      .populate('seller', 'name email')
      .populate('highestBidder', 'name');

    if (!auction) return next(new ErrorResponse('Requested auction asset does not exist', 404));

    res.status(200).json({ success: true, data: auction });
  } catch (err) {
    next(err);
  }
};

// @desc    Modify auction details parameters
// @route   PUT /api/v1/auctions/:id
// @access  Private/Seller
export const updateAuction = async (req, res, next) => {
  try {
    const { error } = validateUpdateAuction(req.body);
    if (error) return next(new ErrorResponse(error.details[0].message, 400));

    let auction = await Auction.findById(req.params.id);
    if (!auction) return next(new ErrorResponse('Target auction profile not verified', 404));

    if (auction.seller.toString() !== req.user.id && req.user.role !== 'admin') {
      return next(new ErrorResponse('Unauthorized to modify this resource listing', 403));
    }

    if (auction.status !== 'pending') {
      return next(new ErrorResponse('Active or completed auctions cannot be altered', 400));
    }

    auction = await Auction.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({ success: true, data: auction });
  } catch (err) {
    next(err);
  }
};

// @desc    Terminate active auction instance
// @route   DELETE /api/v1/auctions/:id
// @access  Private/Seller
export const cancelAuction = async (req, res, next) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) return next(new ErrorResponse('Target auction profile not verified', 404));

    if (auction.seller.toString() !== req.user.id && req.user.role !== 'admin') {
      return next(new ErrorResponse('Access denied. Identity validation structural failure', 403));
    }

    if (auction.totalBidsCount > 0) {
      return next(new ErrorResponse('Auctions with active bids cannot be cancelled', 400));
    }

    auction.status = 'cancelled';
    await auction.save();

    res.status(200).json({ success: true, message: 'Auction asset listing cancelled successfully' });
  } catch (err) {
    next(err);
  }
};