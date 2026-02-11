import mongoose from 'mongoose';
import { Config } from '../config/config.js';

export const init_mongo = async () => {
    if (!Config.MONGODB_URL) {
        console.warn("MONGODB_URL not set. Generation tracking will be disabled.");
        return false;
    }
    try {
        await mongoose.connect(Config.MONGODB_URL);
        console.log("MongoDB connected");
        return true;
    } catch (error) {
        console.error("MongoDB connection failed:", error);
        return false;
    }
};
