import cloudinary from '../config/cloudinary.js';
import logger from './logger.js';

/**
 * Passes raw memory buffer arrays directly up to the Cloudinary storage nodes
 * @param {Object} file - The file object extracted from multer framework
 * @returns {Promise<String>} Secure string URL mapping target pointing to Cloudinary CDN
 */
export const uploadSingleImage = (file) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'bidstorm_auctions',
        transformation: [{ width: 800, height: 600, crop: 'limit', quality: 'auto' }],
      },
      (error, result) => {
        if (error) {
          logger.error(`Cloudinary processing crash: ${error.message}`);
          return reject(error);
        }
        resolve(result.secure_url);
      }
    );

    // Write binary block to network execution pipeline stream
    uploadStream.end(file.buffer);
  });
};

/**
 * Concurrently maps batch collections down through parallel execution promises safely
 * @param {Array} files - Collection arrays containing buffered data properties
 * @returns {Promise<Array>} Array containing confirmed target URL destinations
 */
export const uploadMultipleImages = async (files) => {
  if (!files || files.length === 0) return [];
  
  const uploadPromises = files.map((file) => uploadSingleImage(file));
  return Promise.all(uploadPromises);
};