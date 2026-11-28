const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const { RAW_ESSAYS } = require("./data/essays");
const { generateCoverPng } = require("./utils/coverGenerator");
const { getCoverPublicIdSlug } = require("./utils/deterministicIds");
const {
    verifyCloudinaryConnection,
    ensureEssayCoverImage
} = require("./utils/cloudinarySeeder");

const DEFAULT_OUTPUT_DIR = path.resolve(__dirname, "output/covers");

async function prepareImages({
    uploadToCloudinary = false,
    outputDir = DEFAULT_OUTPUT_DIR,
    logger = console
} = {}) {
    fs.mkdirSync(outputDir, { recursive: true });

    if (uploadToCloudinary) {
        if (String(process.env.NODE_ENV || "").trim().toLowerCase() === "production") {
            throw new Error("Refusing to upload demo images while NODE_ENV=production.");
        }
        await verifyCloudinaryConnection();
    }

    const results = [];
    let uploadedCount = 0;
    let reusedCount = 0;

    for (const essay of RAW_ESSAYS) {
        const slug = getCoverPublicIdSlug(essay.index);
        const filePath = path.join(outputDir, `${slug}.png`);
        const pngBuffer = generateCoverPng({
            index: essay.index,
            theme: essay.theme,
            title: essay.title
        });

        fs.writeFileSync(filePath, pngBuffer);

        let cloudinaryStatus = "local-only";
        let coverImageURL = null;

        if (uploadToCloudinary) {
            const resolved = await ensureEssayCoverImage({
                index: essay.index,
                theme: essay.theme,
                title: essay.title,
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
            index: essay.index,
            slug,
            bytes: pngBuffer.length,
            filePath,
            cloudinaryStatus,
            coverImageURL
        });
    }

    logger.log(
        `[seed:prepare-images] Generated ${results.length} cover PNGs in ${path.relative(
            path.resolve(__dirname, ".."),
            outputDir
        )}.`
    );

    if (uploadToCloudinary) {
        logger.log(
            `[seed:prepare-images] Cloudinary sync complete: ${uploadedCount} uploaded, ${reusedCount} reused.`
        );
    }

    return results;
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
    prepareImages,
    DEFAULT_OUTPUT_DIR
};
