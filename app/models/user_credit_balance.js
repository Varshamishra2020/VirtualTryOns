import { DataTypes } from 'sequelize';
import { sequelize } from '../db/session.js';
import { Base } from './base.js';

class UserCreditBalance extends Base { }

UserCreditBalance.init({
    user_id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
        allowNull: false,
        field: 'userId'
    },
    balance: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    version: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'createdAt'
    },
    updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'updatedAt'
    }
}, {
    sequelize,
    modelName: 'UserCreditBalance',
    tableName: 'user_credit_balances',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    version: true // Enable optimistic locking
});

export default UserCreditBalance;
