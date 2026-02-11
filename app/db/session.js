import { Sequelize } from 'sequelize';
import { Config } from '../config/config.js';
import logging from 'console';

const logger = logging;

if (!Config.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set in environment variables.");
}

export const sequelize = new Sequelize(Config.DATABASE_URL, {
    dialect: 'postgres',
    pool: {
        max: 20,
        min: 0,
        acquire: 30000,
        idle: 10000
    },
    logging: false, // Set to console.log to see SQL queries
});

export const init_db = async () => {
    try {
        await sequelize.authenticate();
        console.log("\ndb connected\n");
        return true;
    } catch (error) {
        console.error(`\nFailed to connect to the database: ${error.message}\n`);
        return false;
    }
};
