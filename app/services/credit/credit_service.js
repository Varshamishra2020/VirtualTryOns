import { get_user_real_credit } from './credit_query_service.js';
import { credits_debits } from '../../handlers/credit_handler.js';
import { Config } from '../../config/config.js';

class CreditService {
    constructor() {
        if (!CreditService.instance) {
            CreditService.instance = this;
        }
        return CreditService.instance;
    }

    async get_user_credits(user_id) {
        const result = await get_user_real_credit(user_id);
        return result.ok ? result.data.balance : 0;
    }

    async check_credits(user_id, amount) {
        const balance = await this.get_user_credits(user_id);
        return balance >= amount;
    }

    async deduct_credits_and_log({ userId, resourceType, resourceId, cost, jobId, description, reference_id }) {
        if (!Config.ENABLE_CREDIT_SYSTEM) {
            return { success: true };
        }

        const payload = {
            userId,
            resourceType,
            resourceId,
            cost,
            jobId,
            description,
            reference_id,
            type: "DEDUCTION" // Explicitly marking as deduction
        };

        return await credits_debits(payload);
    }
}

const instance = new CreditService();
Object.freeze(instance);

export default instance;
