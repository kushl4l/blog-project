const jwt = require("jsonwebtoken");
const USER = require("../models/user.model");

async function authMiddleware(req, res, next) {
    try {
        const token = req.cookies?.token;
        if (!token || typeof token !== "string") {
            return res.status(401).json({
                success: false,
                message: "Unauthorized access"
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured");
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded?.userId) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token"
            });
        }

        const user = await USER.findById(decoded.userId).select("-password");
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found"
            });
        }

        req.user = user;
        return next();
    } catch (err) {
        if (err.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Session expired. Please sign in again."
            });
        }

        if (err.name === "JsonWebTokenError" || err.name === "NotBeforeError") {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token"
            });
        }

        return next(err);
    }
}

module.exports = authMiddleware;
