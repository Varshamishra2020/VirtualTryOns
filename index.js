import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import { Config } from "./app/config/config.js";

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(
  cors({
    origin: Config.ALLOWED_ORIGINS,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["*"],
    exposedHeaders: ["*"],
  }),
);

// Serve static files from root directory
app.use(express.static("."));

// Increase payload limit for base64 images
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Routes
const { default: generateRouter } = await import("./routes/generate.js");
app.use("/api/generate", generateRouter);

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    apiKey: process.env.GEMINI_API_KEY ? "SET" : "NOT SET",
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({
    success: false,
    error: err.message || "Internal server error",
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({
    success: false,
    error: err.message || "Internal server error",
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API Key: ${process.env.GEMINI_API_KEY ? "SET" : "NOT SET"}`);
});
