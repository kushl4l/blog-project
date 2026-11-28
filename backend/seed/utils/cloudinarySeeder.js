const cloudinary = require("../../config/cloudinary");
const { generateCoverPng } = require("./coverGenerator");
const { getCoverPublicId, getCoverPublicIdSlug } = require("./deterministicIds");

function assertCloudinaryConfigured() {
    const required = [
        "CLOUDINARY_CLOUD_NAME",
        "CLOUDINARY_API_KEY",
        "CLOUDINARY_API_SECRET"
    ];
    const missing = required.filter((key) => !process.env[key] || !String(process.env[key]).trim());

    if (missing.length > 0) {
        throw new Error(
            [
                `Missing Cloudinary configuration: ${missing.join(", ")}.`,
                "Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env before running `npm run seed`.",
                "To inspect generated cover PNGs locally without Cloudinary, run `npm run seed:prepare-images`."
            ].join(" ")
        );
    }
}

async function verifyCloudinaryConnection() {
    assertCloudinaryConfigured();
    try {
        await cloudinary.api.ping();
    } catch (err) {
        const reason = err?.error?.message || err?.message || "Unknown Cloudinary API error";
        throw new Error(
            `Unable to reach or authenticate with Cloudinary (${reason}). Check your Cloudinary credentials and network access.`
        );
    }
}

function isValidCloudinaryHttpsUrl(url) {
    if (typeof url !== "string" || !url.startsWith("https://")) {
        return false;
    }
    try {
        const parsed = new URL(url);
        return parsed.protocol === "https:" && parsed.hostname.endsWith("cloudinary.com");
    } catch {
        return false;
    }
}

async function findExistingCloudinaryResource(publicId) {
    try {
        const resource = await cloudinary.api.resource(publicId, { resource_type: "image" });
        if (resource && isValidCloudinaryHttpsUrl(resource.secure_url)) {
            return {
                coverImageURL: resource.secure_url,
                coverImagePublicId: resource.public_id || publicId
            };
        }
        return null;
    } catch (err) {
        const statusCode = err?.error?.http_code || err?.http_code;
        if (statusCode === 404) {
            return null;
        }
        throw err;
    }
}

function uploadPngBufferToCloudinary(buffer, slug) {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: "blog-covers",
                public_id: slug,
                unique_filename: false,
                overwrite: false,
                resource_type: "image",
                format: "png"
            },
            (err, result) => {
                if (err) return reject(err);
                if (!result || !isValidCloudinaryHttpsUrl(result.secure_url)) {
                    return reject(
                        new Error(`Cloudinary upload for "${slug}" did not return a valid secure_url.`)
                    );
                }
                return resolve({
                    coverImageURL: result.secure_url,
                    coverImagePublicId: result.public_id || `blog-covers/${slug}`
                });
            }
        );

        uploadStream.end(buffer);
    });
}

/**
 * Resolves a reusable Cloudinary cover image for a seeded essay without uploading duplicates:
 * 1. Reuses valid existing MongoDB essay metadata if already stored.
 * 2. Reuses an already-uploaded Cloudinary resource at `blog-covers/folio-seed-essay-XX`.
 * 3. Generates the unique essay cover PNG and streams it directly to Cloudinary.
 */
async function ensureEssayCoverImage({ index, theme, title, existingBlog }) {
    if (
        existingBlog &&
        isValidCloudinaryHttpsUrl(existingBlog.coverImageURL) &&
        typeof existingBlog.coverImagePublicId === "string" &&
        existingBlog.coverImagePublicId.trim().length > 0
    ) {
        return {
            coverImageURL: existingBlog.coverImageURL,
            coverImagePublicId: existingBlog.coverImagePublicId,
            status: "reused-db"
        };
    }

    const publicId = getCoverPublicId(index);
    const slug = getCoverPublicIdSlug(index);

    const remoteExisting = await findExistingCloudinaryResource(publicId);
    if (remoteExisting) {
        return {
            ...remoteExisting,
            status: "reused-cloudinary"
        };
    }

    const pngBuffer = generateCoverPng({ index, theme, title });
    const uploaded = await uploadPngBufferToCloudinary(pngBuffer, slug);
    return {
        ...uploaded,
        status: "uploaded"
    };
}

module.exports = {
    assertCloudinaryConfigured,
    verifyCloudinaryConnection,
    isValidCloudinaryHttpsUrl,
    ensureEssayCoverImage
};
