import jwt from 'jsonwebtoken';
import ErrorResponse from '../utils/errorResponse.js';
import User from '../models/User.js';

// Lock access down to authenticated holders only
export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new ErrorResponse('Access denied. No authentication token provided.', 401));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);
    
    if (!req.user) {
      return next(new ErrorResponse('The profile associated with this token no longer exists.', 401));
    }
    
    next();
  } catch (err) {
    return next(new ErrorResponse('Authentication failed. Invalid token signature.', 401));
  }
};

// Enforce specific profile execution constraints
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new ErrorResponse(
          `User role [${req.user.role}] is not authorized to access this process path.`,
          403
        )
      );
    }
    next();
  };
};