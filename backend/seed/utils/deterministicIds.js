const mongoose = require("mongoose");

const SEED_USER_PREFIX = "67f01000000000000000";
const SEED_BLOG_PREFIX = "67f02000000000000000";
const SEED_COMMENT_PREFIX = "67f03000000000000000";

function formatHexIndex(prefix, index) {
    if (!Number.isInteger(index) || index < 1 || index > 0xffff) {
        throw new Error(`Seed index must be an integer between 1 and 65535 (received ${index}).`);
    }
    return `${prefix}${index.toString(16).padStart(4, "0")}`;
}

function getSeedUserId(index) {
    return new mongoose.Types.ObjectId(formatHexIndex(SEED_USER_PREFIX, index));
}

function getSeedBlogId(index) {
    return new mongoose.Types.ObjectId(formatHexIndex(SEED_BLOG_PREFIX, index));
}

function getSeedCommentId(index) {
    return new mongoose.Types.ObjectId(formatHexIndex(SEED_COMMENT_PREFIX, index));
}

function getCoverPublicIdSlug(index) {
    return `folio-seed-essay-${String(index).padStart(2, "0")}`;
}

function getCoverPublicId(index) {
    return `blog-covers/${getCoverPublicIdSlug(index)}`;
}

function isSeedObjectId(id) {
    const hex = String(id || "").toLowerCase();
    return (
        hex.startsWith(SEED_USER_PREFIX) ||
        hex.startsWith(SEED_BLOG_PREFIX) ||
        hex.startsWith(SEED_COMMENT_PREFIX)
    );
}

module.exports = {
    SEED_USER_PREFIX,
    SEED_BLOG_PREFIX,
    SEED_COMMENT_PREFIX,
    getSeedUserId,
    getSeedBlogId,
    getSeedCommentId,
    getCoverPublicIdSlug,
    getCoverPublicId,
    isSeedObjectId
};
