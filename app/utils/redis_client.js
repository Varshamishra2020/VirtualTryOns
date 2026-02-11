import { createClient } from 'redis';
import { Config } from '../config/config.js';

class RedisClient {
    constructor() {
        this.client = createClient({
            url: Config.REDIS_URL
        });
        this.client.on('error', (err) => console.log('Redis Client Error', err));
        this.connected = false;
    }

    async connect() {
        if (!this.connected && Config.REDIS_URL) {
            await this.client.connect();
            this.connected = true;
        }
    }

    async delete(key) {
        if (this.connected) {
            await this.client.del(key);
        }
    }

    async get(key) {
        if (this.connected) {
            return await this.client.get(key);
        }
        return null;
    }

    async set(key, value, options = {}) {
        if (this.connected) {
            await this.client.set(key, value, options);
        }
    }
}

export const redis_client = new RedisClient();
