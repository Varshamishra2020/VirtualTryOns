import jwt from 'jsonwebtoken';
import { Config } from '../config/config.js';

export const auth_middleware = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: "Authorization header missing or invalid" });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, Config.JWT_SECRET);
        // User ID might be in 'sub' or 'userId' or 'id' depending on the token structure
        req.user_id = decoded.userId || decoded.sub || decoded.id;
        if (!req.user_id) {
            return res.status(401).json({ success: false, message: "User ID not found in token" });
        }
        next();
    } catch (error) {
        console.error("JWT Verification Error:", error.message);
        return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }
};
