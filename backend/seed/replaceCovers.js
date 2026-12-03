const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const Blog = require("../models/blog.model");
const defaultCloudinarySeeder = require("./utils/cloudinarySeeder");
const { COVER_MAPPING } = require("./data/coverMapping");
const { validateCoverMappingImages } = require("./utils/imageValidator");

function assertSafeEnvironment() {
    if (String(process.env.NODE_ENV || "").trim().toLowerCase() === "production") {
        throw new Error(
            "Refusing to replace demo essay cover images while NODE_ENV=production."
        );
    }
}

async function defaultConnect(mongoUri) {
    if (typeof mongoUri !== "string" || !mongoUri.trim()) {
        throw new Error(
            "Missing MONGO_URI environment variable. Set MONGO_URI in backend/.env before running `npm run seed:replace-covers`."
        );
    }
    await mongoose.connect(mongoUri);
}

async function defaultDisconnect() {
    if (mongoose.connection && mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }
}

/**
 * Safely replaces cover images ONLY for the 50 deterministic seeded essays.
 * - Validates all 50 source photographs (existence, dimensions, landscape ratio, uniqueness) upfront.
 * - Never drops the database, never reruns the full seeder, never touches users/comments/likes/content/timestamps.
 * - Uploads images idempotently to Cloudinary under `blog-covers/folio-editorial/`.
 * - Updates only `coverImageURL` and `coverImagePublicId` via deterministic `_id` with `{ timestamps: false }`.
 */
async function replaceSeededCovers({
    mongoUri = process.env.MONGO_URI,
    BlogModel = Blog,
    cloudinarySeeder = defaultCloudinarySeeder,
    connect = defaultConnect,
    disconnect = defaultDisconnect,
    validateOnly = false,
    mapping = COVER_MAPPING,
    logger = console
} = {}) {
    const validationReport = validateCoverMappingImages(mapping);
    if (!validationReport.valid) {
        throw new Error(
            `Cover image validation failed (${validationReport.issues.length} issue(s)):\n- ${validationReport.issues.join("\n- ")}`
        );
    }

    if (validateOnly) {
        logger.log(
            `[replace-covers] Validation passed: ${validationReport.checkedCount}/${validationReport.expectedCount} distinct editorial images verified.`
        );
        return {
            mode: "validate-only",
            validationReport,
            updated: 0,
            alreadyCurrent: 0,
            missingInDb: 0,
            covers: { uploaded: 0, reusedCloudinary: 0, reusedDb: 0 }
        };
    }

    assertSafeEnvironment();
    await cloudinarySeeder.verifyCloudinaryConnection();

    const summary = {
        mode: "replace",
        validationReport,
        totalMapped: mapping.length,
        updated: 0,
        alreadyCurrent: 0,
        missingInDb: 0,
        covers: {
            uploaded: 0,
            reusedCloudinary: 0,
            reusedDb: 0
        },
        entries: []
    };

    let connected = false;
    try {
        await connect(mongoUri);
        connected = true;

        for (const entry of mapping) {
            const existingBlog = await BlogModel.findOne({ _id: entry.blogId }).select(
                "_id title coverImageURL coverImagePublicId"
            );

            if (!existingBlog) {
                summary.missingInDb += 1;
                summary.entries.push({
                    index: entry.index,
                    blogId: entry.blogId.toString(),
                    status: "missing-in-db"
                });
                logger.warn(
                    `[replace-covers] Skipping #${String(entry.index).padStart(2, "0")} (${entry.blogId}): essay document not found in MongoDB.`
                );
                continue;
            }

            if (
                existingBlog.coverImagePublicId === entry.cloudinaryPublicId &&
                cloudinarySeeder.isValidCloudinaryHttpsUrl(existingBlog.coverImageURL)
            ) {
                summary.alreadyCurrent += 1;
                summary.covers.reusedDb += 1;
                summary.entries.push({
                    index: entry.index,
                    blogId: entry.blogId.toString(),
                    coverImageURL: existingBlog.coverImageURL,
                    coverImagePublicId: existingBlog.coverImagePublicId,
                    status: "already-current"
                });
                continue;
            }

            const resolved = await cloudinarySeeder.ensureEditorialCoverImage({
                index: entry.index,
                existingBlog
            });

            if (
                !cloudinarySeeder.isValidCloudinaryHttpsUrl(resolved.coverImageURL) ||
                typeof resolved.coverImagePublicId !== "string" ||
                !resolved.coverImagePublicId.trim()
            ) {
                throw new Error(
                    `Invalid Cloudinary metadata returned for essay #${entry.index} ("${entry.title}").`
                );
            }

            if (resolved.status === "uploaded") {
                summary.covers.uploaded += 1;
            } else if (resolved.status === "reused-cloudinary") {
                summary.covers.reusedCloudinary += 1;
            } else {
                summary.covers.reusedDb += 1;
            }

            await BlogModel.updateOne(
                { _id: entry.blogId },
                {
                    $set: {
                        coverImageURL: resolved.coverImageURL,
                        coverImagePublicId: resolved.coverImagePublicId
                    }
                },
                { timestamps: false }
            );

            summary.updated += 1;
            summary.entries.push({
                index: entry.index,
                blogId: entry.blogId.toString(),
                coverImageURL: resolved.coverImageURL,
                coverImagePublicId: resolved.coverImagePublicId,
                status: resolved.status
            });
        }

        logger.log(
            `[replace-covers] Complete — Updated: ${summary.updated}, Already current: ${summary.alreadyCurrent}, Missing in DB: ${summary.missingInDb}.`
        );
        logger.log(
            `[replace-covers] Cloudinary — Uploaded: ${summary.covers.uploaded}, Reused Cloudinary: ${summary.covers.reusedCloudinary}, Reused DB: ${summary.covers.reusedDb}.`
        );

        return summary;
    } finally {
        if (connected) {
            await disconnect();
        }
    }
}

if (require.main === module) {
    const validateOnly = process.argv.includes("--validate-only");
    replaceSeededCovers({ validateOnly })
        .then(() => {
            process.exit(0);
        })
        .catch((err) => {
            console.error(`[replace-covers] Failed: ${err.message}`);
            process.exit(1);
        });
}

module.exports = {
    replaceSeededCovers,
    assertSafeEnvironment
};
