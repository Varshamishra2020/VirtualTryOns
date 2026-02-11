import { sequelize } from '../../db/session.js';
import UserCreditBalance from '../../models/user_credit_balance.js';
import CreditTransaction from '../../models/credit_transaction.js';
import { Transaction } from 'sequelize';

const CREDIT_ERROR = {
    "INVALID_PARAMS": "INVALID_PARAMS",
    "INSUFFICIENT_CREDITS": "INSUFFICIENT_CREDITS",
    "INTERNAL_ERROR": "INTERNAL_ERROR",
};

export const credit_debit_service = async (inputData) => {
    console.debug("input from credit handler service:", inputData);

    const { userId, resourceType, resourceId, description, jobId, type, amount, cost: inputCost, reference_id: inputRefId } = inputData;

    let cost;
    if (type === "USAGE") {
        if (typeof amount !== 'number' || amount >= 0) {
            return { success: false, error: CREDIT_ERROR.INVALID_PARAMS };
        }
        cost = Math.abs(Math.floor(amount));
    } else {
        cost = inputCost;
    }

    if (!userId || !resourceType || !resourceId || !cost || cost <= 0) {
        return { success: false, error: CREDIT_ERROR.INVALID_PARAMS };
    }

    const job_id = jobId || (description?.match(/task ([a-z0-9-]+)/i)?.[1]) || `usage_${resourceId}`;
    const reference_id = inputRefId || `${job_id}:${resourceType}:${resourceId}`;

    for (let attempt = 0; attempt < 3; attempt++) {
        const t = await sequelize.transaction({
            isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED
        });

        try {
            // Idempotency check
            const existing = await CreditTransaction.findOne({
                where: { reference_id, reason: 'usage' },
                transaction: t
            });

            if (existing) {
                await t.rollback();
                return {
                    success: true,
                    userId,
                    remainingCredits: existing.balance_after,
                    duplicate: true,
                };
            }

            // Pessimistic locking on balance row
            let balance = await UserCreditBalance.findOne({
                where: { user_id: userId },
                lock: t.LOCK.UPDATE,
                transaction: t
            });

            if (!balance) {
                balance = await UserCreditBalance.create({ user_id: userId, balance: 0, version: 0 }, { transaction: t });
            }

            if (balance.balance < cost) {
                await t.rollback();
                return { success: false, error: CREDIT_ERROR.INSUFFICIENT_CREDITS };
            }

            const newBalance = balance.balance - cost;

            // Atomic updates
            const tx = await CreditTransaction.create({
                user_id: userId,
                reason: 'usage',
                credits: cost,
                direction: 'debit',
                reference_id,
                source: 'system',
                balance_after: newBalance,
                tx_metadata: {
                    jobId: job_id,
                    resourceType,
                    resourceId,
                    attempt,
                },
            }, { transaction: t });

            balance.balance = newBalance;
            await balance.save({ transaction: t });

            await t.commit();

            return {
                success: true,
                userId,
                remainingCredits: newBalance,
            };

        } catch (error) {
            await t.rollback();
            console.error(`Attempt ${attempt + 1} failed:`, error);
            if (attempt < 2) {
                await new Promise(resolve => setTimeout(resolve, 100 * (attempt + 1)));
            }
        }
    }

    return { success: false, error: CREDIT_ERROR.INTERNAL_ERROR };
};
