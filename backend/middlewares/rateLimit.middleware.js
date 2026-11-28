const rateLimit = require("express-rate-limit");

function createLimiter({ windowMs, max, message }) {
    return rateLimit({
        windowMs,
        max,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        skip: () => process.env.NODE_ENV === "test",
        handler: (req, res) => {
            return res.status(429).json({
                success: false,
                message
            });
        }
    });
}

// Strict rate limit for authentication endpoints (signup/login) to mitigate brute-force attacks.
const authLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 25,
    message: "Too many authentication attempts. Please wait a few minutes and try again."
});

// General rate limit for API routes to prevent abusive traffic spikes without affecting normal reading.
const apiLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 300,
    message: "Too many requests. Please slow down and try again shortly."
});

// Tighter rate limit for write/like/comment mutations.
const writeLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 90,
    message: "Too many write actions in a short period. Please try again shortly."
});

module.exports = {
    authLimiter,
    apiLimiter,
    writeLimiter
};
