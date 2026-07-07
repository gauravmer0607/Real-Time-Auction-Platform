import logger from "../utils/logger.js";
import ErrorResponse from "../utils/errorResponse.js";

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log the error stack
  logger.error(err.stack);

  // Invalid MongoDB ObjectId
  if (err.name === "CastError") {
    error = new ErrorResponse("Resource not found.", 404);
  }

  // Duplicate field value
  if (err.code === 11000) {
    error = new ErrorResponse("Duplicate field value entered.", 400);
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const message = Object.values(err.errors)
      .map((val) => val.message)
      .join(", ");

    error = new ErrorResponse(message, 400);
  }

  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || "Internal server error.",
  });
};

export default errorHandler;
