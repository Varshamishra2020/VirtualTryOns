import { Queue } from 'bullmq';
import { Config } from '../../config/config.js';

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
        console.error("Failed to parse REDIS_URL for BullMQ:", error);
        return { host: '127.0.0.1', port: 6379 };
    }
};

export const generationQueue = new Queue('generation-queue', {
    connection: getRedisConnection()
});

export const addGenerationJob = async (data) => {
    return await generationQueue.add('generate-outfit', data, {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 1000,
        },
        removeOnComplete: true,
        removeOnFail: false
    });
};
