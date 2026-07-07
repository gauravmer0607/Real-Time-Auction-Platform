import multer from 'multer';
import ErrorResponse from '../utils/errorResponse.js';

// Bind to memory engine buffer array rather than writing raw disk entries locally
const storage = multer.memoryStorage();

// Disallow execution vectors masquerading as item images
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new ErrorResponse('Unsupported asset type. File type structure must represent image formats only.', 400), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 Megabytes capacity ceiling per file entry
  },
});

export default upload;