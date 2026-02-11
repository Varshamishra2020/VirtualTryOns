import { Worker } from 'bullmq';
import { Config } from '../../config/config.js';
import { generateOutfitVariations } from '../gemini.js';
import { Generation } from '../../models/generation.js';
import { uploadToR2 } from '../../utils/storage.js';
import CreditService from '../credit/credit_service.js';

// No manual parsing needed here, using same logic as queue
const getRedisConnection = () => {
    try {
        const url = new URL(Config.REDIS_URL);
        return {
            host: url.hostname,
            port: parseInt(url.port || '6379'),
            password: url.password ? decodeURIComponent(url.password) : undefined,
            db: parseInt(url.pathname.split('/')[1] || '0'),
            maxRetriesPerRequest: null // Required by BullMQ
        };
    } catch (error) {
        console.error("Failed to parse REDIS_URL for Worker:", error);
        return { host: '127.0.0.1', port: 6379 };
    }
};

export const init_generation_worker = () => {
    const worker = new Worker('generation-queue', async (job) => {
        const { jobId, userId, personImageUrl, clothingImageUrls } = job.data;

        console.log(`Processing job ${jobId} for user ${userId}...`);

        try {
            // Update status in Mongo
            await Generation.findOneAndUpdate({ jobId }, { status: 'processing' });

            // Generate outfit variations
            // Note: Gemini service expects base64 or browser-friendly DataURLs
            // We'll pass the URLs to a helper that fetches them or modify gemini.js to handle URLs.
            // For now, let's assume we pass the URLs and update gemini.js if needed.
            const results = await generateOutfitVariations(personImageUrl, clothingImageUrls);

            const successfulImages = results.filter(img => img.data !== null);

            if (successfulImages.length === 0) {
                throw new Error("Gemini failed to generate any variations");
            }

            // Upload results to R2 in parallel
            console.log(`  Uploading ${successfulImages.length} results to R2 in parallel...`);
            const uploadPromises = successfulImages.map(async (img) => {
                const buffer = Buffer.from(img.data, 'base64');
                const filename = `outputs/${jobId}_${img.pose.replace(/\s+/g, '_')}.png`;
                const url = await uploadToR2(buffer, filename, 'image/png');
                return { pose: img.pose, url };
            });

            const outputImages = await Promise.all(uploadPromises);

            // Deduct credits ONLY SUCCESS
            const creditResult = await CreditService.deduct_credits_and_log({
                userId,
                resourceType: 'image_generation',
                resourceId: jobId,
                cost: Config.IMAGE_COST,
                description: `Async Generation: ${jobId}`,
                reference_id: jobId
            });

            // Update Mongo with success
            await Generation.findOneAndUpdate({ jobId }, {
                status: 'completed',
                outputImages,
                creditsDeducted: creditResult.success ? Config.IMAGE_COST : 0
            });

            console.log(`Job ${jobId} completed successfully.`);

        } catch (error) {
            console.error(`Job ${jobId} failed:`, error);
            await Generation.findOneAndUpdate({ jobId }, {
                status: 'failed',
                error: error.message
            });
            throw error;
        }
    }, {
        connection: getRedisConnection(),
        concurrency: 2 // Handle 2 jobs at once per process
    });

    worker.on('active', (job) => {
        console.log(`Job ${job.id} [${job.name}] started processing`);
    });

    worker.on('completed', (job) => {
        console.log(`Job ${job.id} [${job.name}] completed successfully`);
    });

    worker.on('failed', (job, err) => {
        console.error(`Job ${job.id} failed with error: ${err.message}`);
    });

    worker.on('error', (err) => {
        console.error(`Worker encountered a connection error: ${err.message}`);
    });

    console.log("Generation worker started");
};
