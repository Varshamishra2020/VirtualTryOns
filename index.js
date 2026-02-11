import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import { init_db } from './app/db/session.js';
import { init_mongo } from './app/db/mongo.js';
import { redis_client } from './app/utils/redis_client.js';
import { init_generation_worker } from './app/services/queue/generation_worker.js';
import { Config } from './app/config/config.js';


const app = express();
const PORT = process.env.PORT || 3001;

// Initialize Database, Mongo, and Redis Workers
try {
  await init_db();
  await init_mongo();
  await redis_client.connect();
  init_generation_worker();
} catch (error) {
  console.error("Initialization Failed:", error);
}


// Middleware
app.use(cors({
  origin: Config.ALLOWED_ORIGINS,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["*"],
  exposedHeaders: ["*"]
}));


// Increase payload limit for base64 images
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Dynamically import routes after env is loaded
const { default: generateRouter } = await import('./routes/generate.js');
app.use('/api/generate', generateRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', apiKey: process.env.GEMINI_API_KEY ? 'SET' : 'NOT SET' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Internal server error'
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API Key: ${process.env.GEMINI_API_KEY ? 'SET' : 'NOT SET'}`);
});

