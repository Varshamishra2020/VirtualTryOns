import { DataTypes } from 'sequelize';
import { sequelize } from '../db/session.js';
import { Base } from './base.js';
import { v4 as uuidv4 } from 'uuid';

class CreditTransaction extends Base { }

CreditTransaction.init({
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: () => uuidv4(),
        allowNull: false
    },
    user_id: {
        type: DataTypes.STRING(36),
        allowNull: false,
        field: 'userId'
    },
    subscription_id: {
        type: DataTypes.UUID,
        allowNull: true,
        field: 'subscriptionId'
    },
    reason: {
        type: DataTypes.STRING(30),
        allowNull: false
    },
    credits: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    direction: {
        type: DataTypes.ENUM('credit', 'debit'),
        allowNull: false,
        defaultValue: 'credit'
    },
    reference_id: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true,
        field: 'referenceId'
    },
    source: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: 'system'
    },
    balance_after: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'balanceAfter'
    },
    tx_metadata: {
        type: DataTypes.JSON,
        allowNull: true,
        field: 'metadata'
    },
    created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        field: 'createdAt'
    }
}, {
    sequelize,
    modelName: 'CreditTransaction',
    tableName: 'credit_transactions',
    timestamps: false,
    indexes: [
        { name: 'idx_credit_tx_user_id', fields: ['userId'] },
        { name: 'idx_credit_tx_subscription_id', fields: ['subscriptionId'] }
    ]
});

export default CreditTransaction;
