const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const { COVER_MAPPING, COVER_ASSETS_DIR } = require("./data/coverMapping");
const { validateCoverMappingImages } = require("./utils/imageValidator");
const {
    verifyCloudinaryConnection,
    ensureEditorialCoverImage
} = require("./utils/cloudinarySeeder");

async function prepareImages({
    uploadToCloudinary = false,
    mapping = COVER_MAPPING,
    logger = console
} = {}) {
    const report = validateCoverMappingImages(mapping);
    if (!report.valid) {
        throw new Error(
            `Editorial cover validation failed (${report.issues.length} issue(s)):\n- ${report.issues.join("\n- ")}`
        );
    }

    if (uploadToCloudinary) {
        if (String(process.env.NODE_ENV || "").trim().toLowerCase() === "production") {
            throw new Error("Refusing to upload demo images while NODE_ENV=production.");
        }
        await verifyCloudinaryConnection();
    }

    const results = [];
    let uploadedCount = 0;
    let reusedCount = 0;

    for (const item of report.items) {
        let cloudinaryStatus = "verified-local";
        let coverImageURL = null;

        if (uploadToCloudinary) {
            const resolved = await ensureEditorialCoverImage({
                index: item.index,
                existingBlog: null
            });
            cloudinaryStatus = resolved.status;
            coverImageURL = resolved.coverImageURL;
            if (resolved.status === "uploaded") {
                uploadedCount += 1;
            } else {
                reusedCount += 1;
            }
        }

        results.push({
            ...item,
            cloudinaryStatus,
            coverImageURL
        });
    }

    logger.log(
        `[seed:prepare-images] Verified ${report.checkedCount}/${report.expectedCount} distinct editorial covers (${report.uniqueHashes} unique SHA-256 hashes) in ${path.relative(
            path.resolve(__dirname, ".."),
            COVER_ASSETS_DIR
        )}.`
    );

    if (uploadToCloudinary) {
        logger.log(
            `[seed:prepare-images] Cloudinary sync complete: ${uploadedCount} uploaded, ${reusedCount} reused.`
        );
    }

    return { report, results };
}

if (require.main === module) {
    const shouldUpload = process.argv.includes("--upload");
    prepareImages({ uploadToCloudinary: shouldUpload })
        .then(() => {
            process.exit(0);
        })
        .catch((err) => {
            console.error(`[seed:prepare-images] Error: ${err.message}`);
            process.exit(1);
        });
}

module.exports = {
    prepareImages
};
