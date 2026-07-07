import multer from 'multer';
import ErrorResponse from '../utils/errorResponse.js';

// Store uploaded files in memory
const storage = multer.memoryStorage();

// Allow only image files
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(
      new ErrorResponse(
        'Only image files are allowed.',
        400
      ),
      false
    );
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    // Maximum file size: 5 MB
    fileSize: 5 * 1024 * 1024,
  },
});

export default upload;