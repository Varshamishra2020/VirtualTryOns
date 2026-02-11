import { redis_client } from '../utils/redis_client.js';
import { Config } from '../config/config.js';

export const rate_limiter = (limitType) => {
    return async (req, res, next) => {
        const userId = req.user_id;
        if (!userId) return next();

        let limit, window;
        if (limitType === 'minute') {
            limit = Config.RATE_LIMIT_PER_MINUTE;
            window = 60;
        } else if (limitType === 'hour') {
            limit = Config.RATE_LIMIT_PER_HOUR;
            window = 3600;
        } else if (limitType === 'day') {
            limit = Config.RATE_LIMIT_PER_DAY;
            window = 86400;
        }

        const key = `rate_limit:${limitType}:${userId}`;

        try {
            const current = await redis_client.get(key);
            const count = current ? parseInt(current) : 0;

            if (count >= limit) {
                return res.status(429).json({
                    success: false,
                    message: `Rate limit exceeded (${limitType})`,
                    limit,
                    retryAfter: window // Simplified
                });
            }

            if (!current) {
                await redis_client.set(key, "1", { EX: window });
            } else {
                await redis_client.client.incr(key);
            }

            next();
        } catch (error) {
            console.error("Rate Limit Error:", error);
            next(); // Fail open for business continuity
        }
    };
};
