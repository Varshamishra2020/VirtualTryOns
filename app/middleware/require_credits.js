import { Config } from '../config/config.js';
import { get_user_real_credit } from '../services/credit/credit_query_service.js';

export const require_credits = (amount) => {
    return async (req, res, next) => {
        if (!Config.ENABLE_CREDIT_SYSTEM) {
            return next();
        }

        const user_id = req.user_id;
        if (!user_id) {
            return res.status(500).json({ success: false, message: "User missing in request" });
        }

        const result = await get_user_real_credit(user_id);
        const balance = result.ok ? result.data.balance : 0;

        if (balance < amount) {
            return res.status(402).json({
                success: false,
                error: "INSUFFICIENT_CREDITS",
                required: amount,
                available: balance,
            });
        }

        next();
    };
};
