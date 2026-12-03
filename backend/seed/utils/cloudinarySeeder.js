const fs = require("fs");
const cloudinary = require("../../config/cloudinary");
const { COVER_MAPPING, CLOUDINARY_EDITORIAL_FOLDER } = require("../data/coverMapping");

const MAPPING_BY_INDEX = new Map(COVER_MAPPING.map((entry) => [entry.index, entry]));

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
                "Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env before running the seed or cover-replacement scripts."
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

function uploadImageBufferToCloudinary(buffer, { folder = CLOUDINARY_EDITORIAL_FOLDER, slug, format = "jpg" }) {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder,
                public_id: slug,
                unique_filename: false,
                overwrite: false,
                resource_type: "image",
                format
            },
            (err, result) => {
                if (err) return reject(err);
                if (!result || !isValidCloudinaryHttpsUrl(result.secure_url)) {
                    return reject(
                        new Error(`Cloudinary upload for "${folder}/${slug}" did not return a valid secure_url.`)
                    );
                }
                return resolve({
                    coverImageURL: result.secure_url,
                    coverImagePublicId: result.public_id || `${folder}/${slug}`
                });
            }
        );

        uploadStream.end(buffer);
    });
}

function getMappingEntry(index) {
    const entry = MAPPING_BY_INDEX.get(index);
    if (!entry) {
        throw new Error(`No cover mapping entry defined for essay #${index}.`);
    }
    return entry;
}

/**
 * Resolves a curated editorial cover image in Cloudinary under `blog-covers/folio-editorial/`:
 * 1. Reuses existing DB metadata if it already points to the curated editorial public_id.
 * 2. Reuses an already-uploaded Cloudinary resource at `blog-covers/folio-editorial/folio-seed-essay-XX`.
 * 3. Reads the verified local photographic asset and streams it directly to Cloudinary.
 */
async function ensureEditorialCoverImage({ index, existingBlog }) {
    const entry = getMappingEntry(index);

    if (
        existingBlog &&
        existingBlog.coverImagePublicId === entry.cloudinaryPublicId &&
        isValidCloudinaryHttpsUrl(existingBlog.coverImageURL)
    ) {
        return {
            coverImageURL: existingBlog.coverImageURL,
            coverImagePublicId: existingBlog.coverImagePublicId,
            status: "already-current"
        };
    }

    const remoteExisting = await findExistingCloudinaryResource(entry.cloudinaryPublicId);
    if (remoteExisting) {
        return {
            ...remoteExisting,
            status: "reused-cloudinary"
        };
    }

    if (!fs.existsSync(entry.filePath)) {
        throw new Error(
            `Curated editorial cover file missing for essay #${index} at ${entry.filePath}.`
        );
    }

    const imageBuffer = fs.readFileSync(entry.filePath);
    const uploaded = await uploadImageBufferToCloudinary(imageBuffer, {
        folder: entry.cloudinaryFolder,
        slug: entry.cloudinarySlug,
        format: "jpg"
    });

    return {
        ...uploaded,
        status: "uploaded"
    };
}

/**
 * Backwards-compatible wrapper used by `seed.js` for fresh database seeding.
 */
async function ensureEssayCoverImage({ index, existingBlog }) {
    const entry = getMappingEntry(index);

    if (
        existingBlog &&
        existingBlog.coverImagePublicId === entry.cloudinaryPublicId &&
        isValidCloudinaryHttpsUrl(existingBlog.coverImageURL)
    ) {
        return {
            coverImageURL: existingBlog.coverImageURL,
            coverImagePublicId: existingBlog.coverImagePublicId,
            status: "reused-db"
        };
    }

    const resolved = await ensureEditorialCoverImage({ index, existingBlog });
    return {
        ...resolved,
        status: resolved.status === "already-current" ? "reused-db" : resolved.status
    };
}

module.exports = {
    assertCloudinaryConfigured,
    verifyCloudinaryConnection,
    isValidCloudinaryHttpsUrl,
    findExistingCloudinaryResource,
    uploadImageBufferToCloudinary,
    ensureEditorialCoverImage,
    ensureEssayCoverImage
};
