const express = require("express");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const multer = require("multer");
const { apiLimiter } = require("./middlewares/rateLimit.middleware");
const {
    parseTrustProxy,
    getAllowedOrigins,
    csrfProtection
} = require("./utils/security");

const app = express();

// Configurable reverse-proxy trust (defaults to 1 hop; rejects permissive `true`).
app.set("trust proxy", parseTrustProxy(process.env.TRUST_PROXY));

app.use(helmet());

// Optional origin allowlist for cross-origin production deployments with credentialed cookies.
const allowedOrigins = getAllowedOrigins();
if (allowedOrigins.length > 0) {
    app.use((req, res, next) => {
        const origin = req.headers.origin;
        if (origin && allowedOrigins.includes(origin)) {
            res.setHeader("Access-Control-Allow-Origin", origin);
            res.setHeader("Vary", "Origin");
            res.setHeader("Access-Control-Allow-Credentials", "true");
            res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
            res.setHeader(
                "Access-Control-Allow-Headers",
                "Content-Type, Authorization, X-Requested-With, X-CSRF-Token"
            );
        }
        if (req.method === "OPTIONS") {
            return res.sendStatus(204);
        }
        return next();
    });
}

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(apiLimiter);
app.use(csrfProtection);

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Blog API is running"
    });
});

const authRouter = require("./routes/auth.routes");
const blogRouter = require("./routes/blog.routes");
const commentRouter = require("./routes/comment.routes");
app.use("/user", authRouter);
app.use("/blog", blogRouter);
app.use("/comment", commentRouter);

// Consistent JSON 404 for unknown routes.
app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "Route not found"
    });
});

// Centralized Express error-handling middleware returning consistent JSON errors.
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                success: false,
                message: "Cover image must be 10 MB or smaller."
            });
        }
        if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
            return res.status(400).json({
                success: false,
                message: "Only one cover image file may be uploaded."
            });
        }
        return res.status(400).json({
            success: false,
            message: err.message || "Invalid file upload."
        });
    }

    if (err?.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON payload"
        });
    }

    if (err?.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            message: "Request payload is too large"
        });
    }

    if (err?.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: "Invalid resource ID"
        });
    }

    if (err?.name === "ValidationError") {
        const firstMessage = Object.values(err.errors || {})[0]?.message;
        return res.status(400).json({
            success: false,
            message: firstMessage || err.message || "Validation failed"
        });
    }

    if (err?.code === 11000) {
        return res.status(400).json({
            success: false,
            message: "Duplicate value violates uniqueness constraint"
        });
    }

    const statusCode =
        Number.isInteger(err?.statusCode) && err.statusCode >= 400 && err.statusCode < 600
            ? err.statusCode
            : Number.isInteger(err?.status) && err.status >= 400 && err.status < 600
            ? err.status
            : 500;

    if (statusCode >= 500 && process.env.NODE_ENV !== "test") {
        console.error(err);
    }

    const message =
        statusCode >= 500 && process.env.NODE_ENV === "production"
            ? "Internal server error"
            : err?.message || "Internal server error";

    return res.status(statusCode).json({
        success: false,
        message
    });
});

module.exports = app;
