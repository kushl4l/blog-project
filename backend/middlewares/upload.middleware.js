const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_EXTENSION_PATTERN = /\.(jpe?g|png|webp)$/i;
const MAX_COVER_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: "blog-covers",
        allowed_formats: ["jpg", "jpeg", "png", "webp"]
    }
});

function imageFileFilter(req, file, cb) {
    const mimeType = (file?.mimetype || "").toLowerCase();
    const originalName = file?.originalname || "";

    if (!ALLOWED_MIME_TYPES.has(mimeType) || !ALLOWED_EXTENSION_PATTERN.test(originalName)) {
        const error = new Error("Only JPG, JPEG, PNG, and WEBP cover images are allowed.");
        error.statusCode = 400;
        return cb(error, false);
    }

    return cb(null, true);
}

const upload = multer({
    storage,
    limits: {
        fileSize: MAX_COVER_IMAGE_BYTES,
        files: 1
    },
    fileFilter: imageFileFilter
});

module.exports = upload;
