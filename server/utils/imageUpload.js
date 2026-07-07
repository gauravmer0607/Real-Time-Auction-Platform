import cloudinary from '../config/cloudinary.js';
import logger from './logger.js';

//Uploads a single image to Cloudinary.
export const uploadSingleImage = (file) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'bidstorm_auctions',
        transformation: [
          {
            width: 800,
            height: 600,
            crop: 'limit',
            quality: 'auto',
          },
        ],
      },
      (error, result) => {
        if (error) {
          logger.error(`Cloudinary upload failed: ${error.message}`);
          return reject(error);
        }

        resolve(result.secure_url);
      }
    );

    // Upload the image buffer
    uploadStream.end(file.buffer);
  });
};

//Uploads multiple images to Cloudinary.
export const uploadMultipleImages = async (files) => {
  if (!files || files.length === 0) return [];

  return Promise.all(files.map(uploadSingleImage));
};