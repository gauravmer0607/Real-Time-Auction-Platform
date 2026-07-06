import mongoose from "mongoose";
import logger from "../utils/logger.js";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    logger.info(`MongoDB Cluster Connected: ${conn.connection.host}`);
  } catch (error) {
    logger.error(`MongoDB Connectivity Breakdown: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
