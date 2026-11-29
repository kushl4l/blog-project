const fs = require("fs");
const crypto = require("crypto");

const MIN_WIDTH = 960;
const MIN_HEIGHT = 540;
const MIN_ASPECT_RATIO = 1.35;
const MAX_ASPECT_RATIO = 1.85;
const MIN_FILE_BYTES = 20 * 1024;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

function parsePngMetadata(buf) {
    if (
        buf.length < 24 ||
        buf.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a"
    ) {
        return null;
    }
    return {
        format: "png",
        width: buf.readUInt32BE(16),
        height: buf.readUInt32BE(20)
    };
}

function parseJpegMetadata(buf) {
    if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
        return null;
    }
    let offset = 2;
    while (offset + 4 < buf.length) {
        if (buf[offset] !== 0xff) {
            offset += 1;
            continue;
        }
        const marker = buf[offset + 1];
        if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
            offset += 2;
            continue;
        }
        if (offset + 4 > buf.length) break;
        const segmentLength = buf.readUInt16BE(offset + 2);
        if (marker >= 0xc0 && marker <= 0xc3 && offset + 9 <= buf.length) {
            const height = buf.readUInt16BE(offset + 5);
            const width = buf.readUInt16BE(offset + 7);
            return { format: "jpeg", width, height };
        }
        offset += 2 + segmentLength;
    }
    return null;
}

function parseWebpMetadata(buf) {
    if (
        buf.length < 30 ||
        buf.subarray(0, 4).toString("ascii") !== "RIFF" ||
        buf.subarray(8, 12).toString("ascii") !== "WEBP"
    ) {
        return null;
    }
    const chunk = buf.subarray(12, 16).toString("ascii");
    if (chunk === "VP8X" && buf.length >= 30) {
        const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
        const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
        return { format: "webp", width, height };
    }
    if (chunk === "VP8 " && buf.length >= 30) {
        const width = buf.readUInt16LE(26) & 0x3fff;
        const height = buf.readUInt16LE(28) & 0x3fff;
        return { format: "webp", width, height };
    }
    return null;
}

function inspectImageBuffer(buf) {
    return parseJpegMetadata(buf) || parsePngMetadata(buf) || parseWebpMetadata(buf);
}

/**
 * Validates all mapped cover image files for existence, readable format,
 * landscape dimensions (~16:10 or ~3:2), safe file size, and SHA-256 uniqueness.
 */
function validateCoverMappingImages(mappingEntries) {
    const issues = [];
    const seenHashes = new Map();
    const seenPublicIds = new Set();
    const items = [];

    for (const entry of mappingEntries) {
        if (seenPublicIds.has(entry.cloudinaryPublicId)) {
            issues.push(`Essay #${entry.index}: duplicate Cloudinary public_id "${entry.cloudinaryPublicId}".`);
        }
        seenPublicIds.add(entry.cloudinaryPublicId);

        if (!fs.existsSync(entry.filePath)) {
            issues.push(`Essay #${entry.index} ("${entry.title}"): missing file ${entry.fileName}.`);
            continue;
        }

        const buffer = fs.readFileSync(entry.filePath);
        if (buffer.length < MIN_FILE_BYTES || buffer.length > MAX_FILE_BYTES) {
            issues.push(
                `Essay #${entry.index} (${entry.fileName}): unexpected byte size ${buffer.length}.`
            );
        }

        const meta = inspectImageBuffer(buffer);
        if (!meta) {
            issues.push(
                `Essay #${entry.index} (${entry.fileName}): unreadable or unsupported image header.`
            );
            continue;
        }

        const ratio = Number((meta.width / meta.height).toFixed(3));
        if (meta.width < MIN_WIDTH || meta.height < MIN_HEIGHT) {
            issues.push(
                `Essay #${entry.index} (${entry.fileName}): dimensions ${meta.width}x${meta.height} below minimum ${MIN_WIDTH}x${MIN_HEIGHT}.`
            );
        }
        if (ratio < MIN_ASPECT_RATIO || ratio > MAX_ASPECT_RATIO) {
            issues.push(
                `Essay #${entry.index} (${entry.fileName}): aspect ratio ${ratio} outside editorial landscape range [${MIN_ASPECT_RATIO}, ${MAX_ASPECT_RATIO}].`
            );
        }

        const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
        if (seenHashes.has(sha256)) {
            issues.push(
                `Essay #${entry.index} (${entry.fileName}): identical SHA-256 hash to Essay #${seenHashes.get(sha256)}.`
            );
        } else {
            seenHashes.set(sha256, entry.index);
        }

        items.push({
            index: entry.index,
            blogId: entry.blogId.toString(),
            title: entry.title,
            fileName: entry.fileName,
            cloudinaryPublicId: entry.cloudinaryPublicId,
            format: meta.format,
            width: meta.width,
            height: meta.height,
            aspectRatio: ratio,
            bytes: buffer.length,
            sha256
        });
    }

    return {
        valid: issues.length === 0 && items.length === mappingEntries.length,
        expectedCount: mappingEntries.length,
        checkedCount: items.length,
        uniqueHashes: seenHashes.size,
        issues,
        items
    };
}

module.exports = {
    MIN_WIDTH,
    MIN_HEIGHT,
    MIN_ASPECT_RATIO,
    MAX_ASPECT_RATIO,
    inspectImageBuffer,
    validateCoverMappingImages
};
