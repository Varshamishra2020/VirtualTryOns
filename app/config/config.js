import dotenv from 'dotenv';
dotenv.config();

export const Config = {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    DATABASE_URL: process.env.DATABASE_URL,
    REDIS_URL: process.env.REDIS_URL,
    ENABLE_CREDIT_SYSTEM: process.env.ENABLE_CREDIT_SYSTEM === 'true',
    STORY_COST: parseInt(process.env.STORY_COST || '40'),
    IMAGE_COST: parseInt(process.env.IMAGE_COST || '1000'),
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_ALGORITHM: process.env.JWT_ALGORITHM || 'HS256',
    MONGODB_URL: process.env.MONGODB_URL,
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME,
    R2_PUBLIC_URL: process.env.R2_PUBLIC_URL,
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS
        ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
        : ["https://xelta.ai", "https://www.xelta.ai", "http://localhost:3000"],
    RATE_LIMIT_PER_MINUTE: parseInt(process.env.RATE_LIMIT_PER_MINUTE || '50'),
    RATE_LIMIT_PER_HOUR: parseInt(process.env.RATE_LIMIT_PER_HOUR || '500'),
    RATE_LIMIT_PER_DAY: parseInt(process.env.RATE_LIMIT_PER_DAY || '2000'),
};


