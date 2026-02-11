import express from 'express';
import multer from 'multer';
import { auth_middleware } from '../app/middleware/auth.js';
import { require_credits } from '../app/middleware/require_credits.js';
import { Config } from '../app/config/config.js';
import { v4 as uuidv4 } from 'uuid';
import { uploadToR2 } from '../app/utils/storage.js';
import { Generation } from '../app/models/generation.js';
import { addGenerationJob } from '../app/services/queue/generation_queue.js';
import { rate_limiter } from '../app/middleware/rate_limit.js';

const router = express.Router();

// Apply rate limits
router.use(rate_limiter('minute'));
router.use(rate_limiter('hour'));
router.use(rate_limiter('day'));


const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

router.use(auth_middleware);

/**
 * Async generation endpoint
 */
router.post('/',
  upload.fields([
    { name: 'personImage', maxCount: 1 },
    { name: 'clothingImages', maxCount: 5 }
  ]),
  require_credits(Config.IMAGE_COST),
  async (req, res, next) => {
    try {
      const userId = req.user_id;
      const files = req.files || {};
      const jobId = uuidv4();

      if (!files.personImage?.[0]) {
        return res.status(400).json({ success: false, error: 'Person image is required' });
      }
      if (!files.clothingImages?.length) {
        return res.status(400).json({ success: false, error: 'At least one clothing image is required' });
      }

      console.log(`User ${userId} initiating async generation ${jobId}...`);

      // 1. Upload inputs to R2
      const personFile = files.personImage[0];
      const personImageUrl = await uploadToR2(
        personFile.buffer,
        `inputs/${jobId}_person_${personFile.originalname}`,
        personFile.mimetype
      );

      const clothingImageUrls = [];
      for (const [index, file] of files.clothingImages.entries()) {
        const url = await uploadToR2(
          file.buffer,
          `inputs/${jobId}_clothing_${index}_${file.originalname}`,
          file.mimetype
        );
        clothingImageUrls.push(url);
      }

      // 2. Create MongoDB Tracking Record
      await Generation.create({
        jobId,
        userId,
        status: 'pending',
        inputImages: {
          person: personImageUrl,
          clothing: clothingImageUrls
        }
      });

      // 3. Add to Queue
      await addGenerationJob({
        jobId,
        userId,
        personImageUrl,
        clothingImageUrls
      });

      res.json({
        success: true,
        message: "Generation started successfully",
        jobId: jobId,
        status: 'pending'
      });

    } catch (error) {
      console.error("Route Error:", error);
      next(error);
    }
  });

/**
 * Endpoint to check status of a generation
 */
router.get('/status/:jobId', async (req, res) => {
  try {
    const generation = await Generation.findOne({ jobId: req.params.jobId });
    if (!generation) {
      return res.status(404).json({ success: false, error: "Job not found" });
    }
    res.json({
      success: true,
      status: generation.status,
      outputImages: generation.outputImages,
      error: generation.error,
      jobId: generation.jobId
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
