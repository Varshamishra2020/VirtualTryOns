import { credit_debit_service } from '../services/credit/credit_debit_service.js';
import { redis_client } from '../utils/redis_client.js';

export const credits_debits = async (payload) => {
    const result = await credit_debit_service(payload);

    if (result.success) {
        const { userId } = result;
        if (userId) {
            await redis_client.delete(`user:credits:${userId}`);
        }
        return result;
    }

    return {
        success: false,
        error: result.error || "INTERNAL_ERROR",
    };
};
