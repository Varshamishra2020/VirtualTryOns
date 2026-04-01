import dotenv from "dotenv";
dotenv.config();

export const Config = {
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(",").map((origin) => origin.trim())
    : ["https://xelta.ai", "https://www.xelta.ai", "http://localhost:3000"],
};
