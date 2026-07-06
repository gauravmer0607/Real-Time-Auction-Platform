import logger from '../utils/logger.js';
import ErrorResponse from '../utils/errorResponse.js';

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log detailed technical profile to storage files
  logger.error(`${err.stack}`);

  // Bad Mongoose ObjectId Format (CastError)
  if (err.name === 'CastError') {
    const message = `Resource entity not recovered with identifier: ${err.value}`;
    error = new ErrorResponse(message, 404);
  }

  // Duplicate key index violation
  if (err.code === 11000) {
    const message = 'Duplicate field value entered into database constraint.';
    error = new ErrorResponse(message, 400);
  }

  // Schema Validation Discrepancy failures
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((val) => val.message).join(', ');
    error = new ErrorResponse(message, 400);
  }

  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Server Execution Malfunction Encountered',
  });
};

export default errorHandler;