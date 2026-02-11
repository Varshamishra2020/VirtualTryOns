import UserCreditBalance from '../../models/user_credit_balance.js';

export const get_user_real_credit = async (userId) => {
    try {
        const balance = await UserCreditBalance.findOne({
            where: { user_id: userId }
        });

        return {
            ok: true,
            data: {
                balance: balance ? balance.balance : 0
            }
        };
    } catch (error) {
        console.error("Error fetching user credit:", error);
        return { ok: false, error: error.message };
    }
};
