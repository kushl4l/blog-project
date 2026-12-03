const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { Writable } = require("node:stream");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const mongoose = require("mongoose");

const execFileAsync = promisify(execFile);

const Blog = require("../../models/blog.model");
const cloudinary = require("../../config/cloudinary");
const { RAW_SEED_USERS } = require("../data/users");
const { RAW_ESSAYS } = require("../data/essays");
const { buildSeedComments } = require("../data/comments");
const { COVER_MAPPING } = require("../data/coverMapping");
const { getSeedUserId, getSeedBlogId } = require("../utils/deterministicIds");
const { validateCoverMappingImages } = require("../utils/imageValidator");
const { replaceSeededCovers } = require("../replaceCovers");
const { ensureEditorialCoverImage } = require("../utils/cloudinarySeeder");

function cloneData(value) {
    return structuredClone(value);
}

function createSilentLogger() {
    return {
        logs: [],
        warns: [],
        errors: [],
        log(...args) {
            this.logs.push(args.join(" "));
        },
        warn(...args) {
            this.warns.push(args.join(" "));
        },
        error(...args) {
            this.errors.push(args.join(" "));
        }
    };
}

function createInitialCollections({ includeAllSeedEssays = true, missingIndexes = [] } = {}) {
    const missingSet = new Set(missingIndexes);
    const users = RAW_SEED_USERS.map((u, idx) => ({
        _id: getSeedUserId(idx + 1).toString(),
        fullName: u.fullName,
        email: u.email,
        password: "$2b$10$mockedhashedpasswordvalue",
        role: "user",
        createdAt: new Date("2026-01-01T10:00:00.000Z"),
        updatedAt: new Date("2026-01-01T10:00:00.000Z")
    }));

    const nonSeedUserId = new mongoose.Types.ObjectId("67f099000000000000000001").toString();
    users.push({
        _id: nonSeedUserId,
        fullName: "Independent Author",
        email: "independent@example.com",
        password: "$2b$10$independenthashedvalue",
        role: "user",
        createdAt: new Date("2026-02-01T08:30:00.000Z"),
        updatedAt: new Date("2026-02-01T08:30:00.000Z")
    });

    const blogs = [];
    for (const essay of RAW_ESSAYS) {
        if (!includeAllSeedEssays || missingSet.has(essay.index)) {
            continue;
        }
        const createdAt = new Date(Date.UTC(2026, 9, 1, 9, essay.index, 0));
        const updatedAt = new Date(createdAt.getTime() + (essay.index % 3 === 0 ? 3600_000 : 0));
        blogs.push({
            _id: getSeedBlogId(essay.index).toString(),
            title: essay.title,
            body: essay.body,
            createdBy: getSeedUserId(essay.authorIndex).toString(),
            likes: [
                getSeedUserId(((essay.index + 1) % 20) + 1).toString(),
                getSeedUserId(((essay.index + 2) % 20) + 1).toString()
            ],
            coverImageURL: `https://res.cloudinary.com/demo-folio/image/upload/v1700000000/blog-covers/folio-seed-essay-${String(essay.index).padStart(2, "0")}.png`,
            coverImagePublicId: `blog-covers/folio-seed-essay-${String(essay.index).padStart(2, "0")}`,
            createdAt,
            updatedAt
        });
    }

    // Add organic non-seed user essays to prove strict isolation.
    const nonSeedBlog1Id = new mongoose.Types.ObjectId("67f099000000000000000101").toString();
    const nonSeedBlog2Id = new mongoose.Types.ObjectId("67f099000000000000000102").toString();
    blogs.push(
        {
            _id: nonSeedBlog1Id,
            title: "My Personal Travel Diary",
            body: "User-written essay that must never be touched by cover replacement.",
            createdBy: nonSeedUserId,
            likes: [users[0]._id, users[1]._id],
            coverImageURL: "https://res.cloudinary.com/demo-folio/image/upload/v1700000999/user-uploads/custom-trip.jpg",
            coverImagePublicId: "user-uploads/custom-trip",
            createdAt: new Date("2026-03-10T12:00:00.000Z"),
            updatedAt: new Date("2026-03-11T15:45:00.000Z")
        },
        {
            _id: nonSeedBlog2Id,
            title: "Draft Without Cover",
            body: "Another non-seed post with empty cover metadata.",
            createdBy: users[0]._id,
            likes: [],
            coverImageURL: "",
            coverImagePublicId: "",
            createdAt: new Date("2026-04-02T14:20:00.000Z"),
            updatedAt: new Date("2026-04-02T14:20:00.000Z")
        }
    );

    const seedEssaySummaries = RAW_ESSAYS.map((essay) => ({
        index: essay.index,
        _id: getSeedBlogId(essay.index),
        authorIndex: essay.authorIndex,
        createdAt: new Date(Date.UTC(2026, 9, 1, 9, essay.index, 0))
    }));

    const comments = buildSeedComments(seedEssaySummaries, new Date("2026-11-28T12:00:00.000Z")).map((c) => ({
        _id: c._id.toString(),
        content: c.content,
        blog: c.blog.toString(),
        createdBy: c.createdBy.toString(),
        parentComment: c.parentComment ? c.parentComment.toString() : null,
        likes: c.likes.map((id) => id.toString()),
        createdAt: c.createdAt,
        updatedAt: c.updatedAt
    }));

    return { users, blogs, comments, nonSeedIds: [nonSeedBlog1Id, nonSeedBlog2Id] };
}

function createMockBlogModel(collections, { failUpdateOnBlogId = null } = {}) {
    const updateCalls = [];
    const findCalls = [];

    const BlogModel = {
        findCalls,
        updateCalls,
        findOne(filter) {
            findCalls.push(cloneData(filter));
            const targetId = filter?._id?.toString();
            const doc = collections.blogs.find((b) => b._id.toString() === targetId) || null;

            return {
                select(projection) {
                    if (!doc) return Promise.resolve(null);
                    const fields = String(projection || "").trim().split(/\s+/).filter(Boolean);
                    const picked = { _id: new mongoose.Types.ObjectId(doc._id) };
                    for (const field of fields) {
                        if (field === "_id") continue;
                        picked[field] = cloneData(doc[field]);
                    }
                    return Promise.resolve(picked);
                }
            };
        },
        async updateOne(filter, update, options = {}) {
            updateCalls.push({
                filter: cloneData(filter),
                update: cloneData(update),
                options: cloneData(options)
            });

            const targetId = filter?._id?.toString();
            if (failUpdateOnBlogId && targetId === failUpdateOnBlogId.toString()) {
                throw new Error(`Simulated MongoDB write failure for ${targetId}`);
            }

            assert.equal(Object.keys(filter).length, 1, "Filter must target strictly _id");
            assert.ok(filter._id, "Filter must provide _id");
            assert.deepEqual(Object.keys(update), ["$set"], "Update must only use $set");
            assert.deepEqual(
                Object.keys(update.$set).sort(),
                ["coverImagePublicId", "coverImageURL"],
                "Update $set must only modify coverImageURL and coverImagePublicId"
            );
            assert.equal(options.timestamps, false, "Update must disable Mongoose automatic updatedAt bumps");
            assert.notEqual(options.upsert, true, "Update must never upsert missing documents");

            const idx = collections.blogs.findIndex((b) => b._id.toString() === targetId);
            if (idx === -1) {
                return { acknowledged: true, matchedCount: 0, modifiedCount: 0 };
            }

            collections.blogs[idx].coverImageURL = update.$set.coverImageURL;
            collections.blogs[idx].coverImagePublicId = update.$set.coverImagePublicId;
            return { acknowledged: true, matchedCount: 1, modifiedCount: 1 };
        }
    };

    return BlogModel;
}

function createMockCloudinaryEnv({ preseededPublicIds = [], failUploadOnSlug = null } = {}) {
    const remoteAssets = new Map();
    for (const publicId of preseededPublicIds) {
        remoteAssets.set(publicId, {
            public_id: publicId,
            secure_url: `https://res.cloudinary.com/demo-folio/image/upload/v1764000001/${publicId}.jpg`
        });
    }

    const stats = {
        pings: 0,
        resourceLookups: [],
        uploads: []
    };

    const origPing = cloudinary.api.ping;
    const origResource = cloudinary.api.resource;
    const origUploadStream = cloudinary.uploader.upload_stream;

    cloudinary.api.ping = async () => {
        stats.pings += 1;
        return { status: "ok" };
    };

    cloudinary.api.resource = async (publicId) => {
        stats.resourceLookups.push(publicId);
        if (remoteAssets.has(publicId)) {
            return remoteAssets.get(publicId);
        }
        const err = new Error(`Resource not found - ${publicId}`);
        err.http_code = 404;
        err.error = { http_code: 404, message: err.message };
        throw err;
    };

    cloudinary.uploader.upload_stream = (options, cb) => {
        const chunks = [];
        return new Writable({
            write(chunk, _encoding, callback) {
                chunks.push(chunk);
                callback();
            },
            final(callback) {
                const buffer = Buffer.concat(chunks);
                const publicId = `${options.folder}/${options.public_id}`;

                if (failUploadOnSlug && options.public_id === failUploadOnSlug) {
                    const uploadErr = new Error(`Simulated Cloudinary transient failure for ${publicId}`);
                    uploadErr.http_code = 503;
                    cb(uploadErr);
                    callback();
                    return;
                }

                stats.uploads.push({
                    folder: options.folder,
                    public_id: options.public_id,
                    overwrite: options.overwrite,
                    unique_filename: options.unique_filename,
                    resource_type: options.resource_type,
                    format: options.format,
                    bytes: buffer.length
                });

                const resource = {
                    public_id: publicId,
                    secure_url: `https://res.cloudinary.com/demo-folio/image/upload/v1764000002/${publicId}.jpg`
                };
                remoteAssets.set(publicId, resource);
                cb(null, resource);
                callback();
            }
        });
    };

    return {
        stats,
        remoteAssets,
        restore() {
            cloudinary.api.ping = origPing;
            cloudinary.api.resource = origResource;
            cloudinary.uploader.upload_stream = origUploadStream;
        }
    };
}

let savedEnv;

test.beforeEach(() => {
    savedEnv = {
        NODE_ENV: process.env.NODE_ENV,
        MONGO_URI: process.env.MONGO_URI,
        CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
        CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
        CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET
    };
    process.env.NODE_ENV = "development";
    process.env.MONGO_URI = "mongodb://127.0.0.1:27017/folio-test";
    process.env.CLOUDINARY_CLOUD_NAME = "demo-folio";
    process.env.CLOUDINARY_API_KEY = "demo-key";
    process.env.CLOUDINARY_API_SECRET = "demo-secret";
});

test.afterEach(() => {
    for (const [k, v] of Object.entries(savedEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
    }
});

test("1 & 2. Replaces all 50 seeded essay covers cleanly and is strictly idempotent on re-run", async () => {
    const cloudMock = createMockCloudinaryEnv();
    try {
        const collections = createInitialCollections();
        const baselineUsers = cloneData(collections.users);
        const baselineComments = cloneData(collections.comments);
        const baselineBlogs = cloneData(collections.blogs);

        const BlogModel = createMockBlogModel(collections);
        const logger = createSilentLogger();
        let connectCount = 0;
        let disconnectCount = 0;

        const firstRun = await replaceSeededCovers({
            mongoUri: process.env.MONGO_URI,
            BlogModel,
            connect: async () => { connectCount += 1; },
            disconnect: async () => { disconnectCount += 1; },
            logger
        });

        assert.equal(firstRun.mode, "replace");
        assert.equal(firstRun.totalMapped, 50);
        assert.equal(firstRun.updated, 50);
        assert.equal(firstRun.alreadyCurrent, 0);
        assert.equal(firstRun.missingInDb, 0);
        assert.equal(firstRun.covers.uploaded, 50);
        assert.equal(firstRun.covers.reusedCloudinary, 0);
        assert.equal(firstRun.covers.reusedDb, 0);
        assert.equal(cloudMock.stats.pings, 1);
        assert.equal(cloudMock.stats.uploads.length, 50);
        assert.equal(connectCount, 1);
        assert.equal(disconnectCount, 1);

        // Verify uploaded payloads and Cloudinary options
        for (const uploadCall of cloudMock.stats.uploads) {
            assert.equal(uploadCall.folder, "blog-covers/folio-editorial");
            assert.equal(uploadCall.overwrite, false);
            assert.equal(uploadCall.unique_filename, false);
            assert.equal(uploadCall.format, "jpg");
            assert.ok(uploadCall.bytes >= 20 * 1024, "Uploaded image buffer should be full JPEG bytes");
        }

        // Verify all 50 seeded blogs now hold unique HTTPS Cloudinary folio-editorial URLs
        const updatedUrls = new Set();
        for (const entry of COVER_MAPPING) {
            const doc = collections.blogs.find((b) => b._id === entry.blogId.toString());
            assert.ok(doc);
            assert.equal(doc.coverImagePublicId, entry.cloudinaryPublicId);
            assert.match(
                doc.coverImageURL,
                new RegExp(`^https://res\\.cloudinary\\.com/demo-folio/image/upload/.*/${entry.cloudinaryPublicId}\\.jpg$`)
            );
            updatedUrls.add(doc.coverImageURL);
        }
        assert.equal(updatedUrls.size, 50, "Every seeded essay must have a distinct Cloudinary cover URL");

        // Second run: strict idempotency
        const secondRun = await replaceSeededCovers({
            mongoUri: process.env.MONGO_URI,
            BlogModel,
            connect: async () => { connectCount += 1; },
            disconnect: async () => { disconnectCount += 1; },
            logger
        });

        assert.equal(secondRun.updated, 0);
        assert.equal(secondRun.alreadyCurrent, 50);
        assert.equal(secondRun.covers.uploaded, 0);
        assert.equal(secondRun.covers.reusedCloudinary, 0);
        assert.equal(secondRun.covers.reusedDb, 50);
        assert.equal(cloudMock.stats.uploads.length, 50, "Second run must perform zero uploads");
        assert.equal(BlogModel.updateCalls.length, 50, "Second run must perform zero DB writes");
        assert.equal(connectCount, 2);
        assert.equal(disconnectCount, 2);

        // Verify all non-cover data across seeded + non-seed documents stayed identical
        assert.deepEqual(collections.users, baselineUsers);
        assert.deepEqual(collections.comments, baselineComments);
        for (const baseline of baselineBlogs) {
            const current = collections.blogs.find((b) => b._id === baseline._id);
            assert.deepEqual(
                { ...current, coverImageURL: baseline.coverImageURL, coverImagePublicId: baseline.coverImagePublicId },
                baseline
            );
        }
    } finally {
        cloudMock.restore();
    }
});

test("3. Reuses existing Cloudinary assets under blog-covers/folio-editorial/ without re-uploading", async () => {
    const preseededIds = COVER_MAPPING.map((e) => e.cloudinaryPublicId);
    const cloudMock = createMockCloudinaryEnv({ preseededPublicIds: preseededIds });
    try {
        const collections = createInitialCollections();
        const BlogModel = createMockBlogModel(collections);
        const logger = createSilentLogger();

        const summary = await replaceSeededCovers({
            mongoUri: process.env.MONGO_URI,
            BlogModel,
            connect: async () => {},
            disconnect: async () => {},
            logger
        });

        assert.equal(summary.updated, 50);
        assert.equal(summary.covers.uploaded, 0, "No new uploads when Cloudinary already has the curated assets");
        assert.equal(summary.covers.reusedCloudinary, 50);
        assert.equal(cloudMock.stats.uploads.length, 0);
        assert.equal(cloudMock.stats.resourceLookups.length, 50);

        for (const entry of COVER_MAPPING) {
            const doc = collections.blogs.find((b) => b._id === entry.blogId.toString());
            assert.equal(doc.coverImagePublicId, entry.cloudinaryPublicId);
            assert.ok(doc.coverImageURL.startsWith("https://res.cloudinary.com/"));
        }
    } finally {
        cloudMock.restore();
    }
});

test("4. Missing local image handling fails upfront before Cloudinary or MongoDB side effects", async () => {
    const cloudMock = createMockCloudinaryEnv();
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "folio-missing-cover-"));
    try {
        // Build a mapping pointing entry #12 to a non-existent path while keeping others valid
        const brokenMapping = COVER_MAPPING.map((entry) =>
            entry.index === 12
                ? { ...entry, filePath: path.join(tmpDir, "missing-12.jpg"), fileName: "missing-12.jpg" }
                : entry
        );

        const collections = createInitialCollections();
        const BlogModel = createMockBlogModel(collections);
        let connectCalled = false;

        await assert.rejects(
            () =>
                replaceSeededCovers({
                    mongoUri: process.env.MONGO_URI,
                    BlogModel,
                    mapping: brokenMapping,
                    connect: async () => { connectCalled = true; },
                    disconnect: async () => {},
                    logger: createSilentLogger()
                }),
            /missing file missing-12\.jpg/
        );

        assert.equal(connectCalled, false, "Must abort before connecting to MongoDB");
        assert.equal(cloudMock.stats.pings, 0, "Must abort before hitting Cloudinary");
        assert.equal(BlogModel.updateCalls.length, 0, "Must never modify DB when local validation fails");

        // Also validate direct guard inside ensureEditorialCoverImage if file disappears mid-run
        const entry1 = COVER_MAPPING[0];
        const origExistsSync = fs.existsSync;
        fs.existsSync = (targetPath) =>
            targetPath === entry1.filePath ? false : origExistsSync(targetPath);
        try {
            await assert.rejects(
                () => ensureEditorialCoverImage({ index: 1, existingBlog: null }),
                /Curated editorial cover file missing for essay #1/
            );
        } finally {
            fs.existsSync = origExistsSync;
        }
    } finally {
        cloudMock.restore();
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
});

test("5. Partial Cloudinary upload failure and post-upload DB interruption recover cleanly without duplicates", async () => {
    // Phase A: Transient Cloudinary upload error at essay #27
    const collections = createInitialCollections();
    const failingCloudMock = createMockCloudinaryEnv({ failUploadOnSlug: "folio-seed-essay-27" });
    try {
        const BlogModel = createMockBlogModel(collections);
        let disconnectedOnFailure = false;

        await assert.rejects(
            () =>
                replaceSeededCovers({
                    mongoUri: process.env.MONGO_URI,
                    BlogModel,
                    connect: async () => {},
                    disconnect: async () => { disconnectedOnFailure = true; },
                    logger: createSilentLogger()
                }),
            /Simulated Cloudinary transient failure/
        );

        assert.equal(disconnectedOnFailure, true, "Must cleanly disconnect Mongoose in finally even on partial error");
        assert.equal(failingCloudMock.stats.uploads.length, 26, "First 26 essays uploaded before failure on #27");
        assert.equal(BlogModel.updateCalls.length, 26, "First 26 essays persisted in MongoDB");
    } finally {
        failingCloudMock.restore();
    }

    // Phase B: Simulate essay #27 had actually reached Cloudinary right before a DB write failed at #28
    const preseededRemote = new Map();
    for (let i = 1; i <= 27; i += 1) {
        const entry = COVER_MAPPING[i - 1];
        preseededRemote.set(entry.cloudinaryPublicId, true);
    }

    const recoveryCloudMock = createMockCloudinaryEnv({
        preseededPublicIds: [...preseededRemote.keys()]
    });
    try {
        // First hit a simulated DB write failure on essay #28 while #27 exists on Cloudinary
        const BlogModelDbFail = createMockBlogModel(collections, {
            failUpdateOnBlogId: getSeedBlogId(28)
        });

        await assert.rejects(
            () =>
                replaceSeededCovers({
                    mongoUri: process.env.MONGO_URI,
                    BlogModel: BlogModelDbFail,
                    connect: async () => {},
                    disconnect: async () => {},
                    logger: createSilentLogger()
                }),
            /Simulated MongoDB write failure/
        );

        // #27 should have been reused from Cloudinary without re-uploading, and #28 uploaded once before DB error
        assert.equal(recoveryCloudMock.stats.uploads.length, 1, "Only #28 needed upload during interrupted retry");

        // Final clean recovery run: 1..27 already current in DB, #28 reused from Cloudinary, 29..50 uploaded fresh
        recoveryCloudMock.stats.uploads.length = 0;
        const BlogModelFinal = createMockBlogModel(collections);
        const finalSummary = await replaceSeededCovers({
            mongoUri: process.env.MONGO_URI,
            BlogModel: BlogModelFinal,
            connect: async () => {},
            disconnect: async () => {},
            logger: createSilentLogger()
        });

        assert.equal(finalSummary.alreadyCurrent, 27);
        assert.equal(finalSummary.covers.reusedDb, 27);
        assert.equal(finalSummary.covers.reusedCloudinary, 1, "Essay #28 should reuse its previously uploaded Cloudinary asset");
        assert.equal(finalSummary.covers.uploaded, 22, "Remaining essays #29-#50 upload cleanly");
        assert.equal(finalSummary.updated, 23, "Only #28-#50 updated in MongoDB");
        assert.equal(recoveryCloudMock.stats.uploads.length, 22);
    } finally {
        recoveryCloudMock.restore();
    }
});

test("6. Missing seeded essays in MongoDB are skipped safely without upserts or aborting remaining essays", async () => {
    const missingIndexes = [3, 19, 34, 41, 50];
    const cloudMock = createMockCloudinaryEnv();
    try {
        const collections = createInitialCollections({ missingIndexes });
        const BlogModel = createMockBlogModel(collections);
        const logger = createSilentLogger();
        const initialCount = collections.blogs.length;

        const summary = await replaceSeededCovers({
            mongoUri: process.env.MONGO_URI,
            BlogModel,
            connect: async () => {},
            disconnect: async () => {},
            logger
        });

        assert.equal(summary.missingInDb, 5);
        assert.equal(summary.updated, 45);
        assert.equal(summary.covers.uploaded, 45);
        assert.equal(collections.blogs.length, initialCount, "Must never insert/upsert missing seeded documents");
        assert.equal(logger.warns.length, 5, "Each missing seeded essay logs a clear warning");

        for (const missingIdx of missingIndexes) {
            const entry = summary.entries.find((e) => e.index === missingIdx);
            assert.equal(entry.status, "missing-in-db");
        }
    } finally {
        cloudMock.restore();
    }
});

test("7 & 8. Non-seed essays, users, comments, likes, and all timestamps remain completely untouched", async () => {
    const cloudMock = createMockCloudinaryEnv();
    try {
        const collections = createInitialCollections();
        const snapshotUsers = cloneData(collections.users);
        const snapshotComments = cloneData(collections.comments);
        const snapshotNonSeedBlogs = cloneData(
            collections.blogs.filter((b) => collections.nonSeedIds.includes(b._id))
        );
        const snapshotSeedMeta = collections.blogs
            .filter((b) => !collections.nonSeedIds.includes(b._id))
            .map((b) => ({
                _id: b._id,
                title: b.title,
                body: b.body,
                createdBy: b.createdBy,
                likes: cloneData(b.likes),
                createdAt: b.createdAt.toISOString(),
                updatedAt: b.updatedAt.toISOString()
            }));

        const BlogModel = createMockBlogModel(collections);

        await replaceSeededCovers({
            mongoUri: process.env.MONGO_URI,
            BlogModel,
            connect: async () => {},
            disconnect: async () => {},
            logger: createSilentLogger()
        });

        assert.deepEqual(collections.users, snapshotUsers, "Users must remain byte-for-byte identical");
        assert.deepEqual(collections.comments, snapshotComments, "Comments and comment likes must remain byte-for-byte identical");

        const currentNonSeedBlogs = collections.blogs.filter((b) => collections.nonSeedIds.includes(b._id));
        assert.deepEqual(currentNonSeedBlogs, snapshotNonSeedBlogs, "Non-seed essays including their covers must be untouched");

        for (const before of snapshotSeedMeta) {
            const after = collections.blogs.find((b) => b._id === before._id);
            assert.equal(after.title, before.title);
            assert.equal(after.body, before.body);
            assert.equal(after.createdBy, before.createdBy);
            assert.deepEqual(after.likes, before.likes);
            assert.equal(after.createdAt.toISOString(), before.createdAt);
            assert.equal(after.updatedAt.toISOString(), before.updatedAt);
        }
    } finally {
        cloudMock.restore();
    }
});

test("9. Production environment safety guard aborts both API and CLI execution before any external calls", async () => {
    const cloudMock = createMockCloudinaryEnv();
    try {
        process.env.NODE_ENV = "production";
        const collections = createInitialCollections();
        const BlogModel = createMockBlogModel(collections);
        let connectCalled = false;

        await assert.rejects(
            () =>
                replaceSeededCovers({
                    mongoUri: process.env.MONGO_URI,
                    BlogModel,
                    connect: async () => { connectCalled = true; },
                    disconnect: async () => {},
                    logger: createSilentLogger()
                }),
            /Refusing to replace demo essay cover images while NODE_ENV=production/
        );
        assert.equal(connectCalled, false);
        assert.equal(cloudMock.stats.pings, 0);
        assert.equal(BlogModel.updateCalls.length, 0);
    } finally {
        cloudMock.restore();
    }

    // Verify CLI guard under NODE_ENV=production
    let cliFailure = null;
    try {
        await execFileAsync(process.execPath, ["seed/replaceCovers.js"], {
            cwd: path.resolve(__dirname, "../.."),
            env: {
                ...process.env,
                NODE_ENV: "production",
                MONGO_URI: "mongodb://127.0.0.1:27017/folio-prod-guard",
                CLOUDINARY_CLOUD_NAME: "demo",
                CLOUDINARY_API_KEY: "demo",
                CLOUDINARY_API_SECRET: "demo"
            }
        });
    } catch (err) {
        cliFailure = err;
    }

    assert.ok(cliFailure, "CLI must exit non-zero when NODE_ENV=production");
    assert.notEqual(cliFailure.code, 0);
    assert.match(cliFailure.stderr, /NODE_ENV=production/);
});

test("10. Mongoose Blog.updateOne query compiles exclusively to $set { coverImageURL, coverImagePublicId } with timestamps: false", async () => {
    const targetEntry = COVER_MAPPING[0];
    const queryWithoutTimestampsFlag = Blog.updateOne(
        { _id: targetEntry.blogId },
        {
            $set: {
                coverImageURL: `https://res.cloudinary.com/demo-folio/image/upload/v1/${targetEntry.cloudinaryPublicId}.jpg`,
                coverImagePublicId: targetEntry.cloudinaryPublicId
            }
        }
    );
    const query = Blog.updateOne(
        { _id: targetEntry.blogId },
        {
            $set: {
                coverImageURL: `https://res.cloudinary.com/demo-folio/image/upload/v1/${targetEntry.cloudinaryPublicId}.jpg`,
                coverImagePublicId: targetEntry.cloudinaryPublicId
            }
        },
        { timestamps: false }
    );

    const tsHook = Blog.schema.s.hooks._pres.get("updateOne")[0].fn;
    tsHook.call(queryWithoutTimestampsFlag);
    tsHook.call(query);

    const compiledFilter = query.getFilter();
    const compiledUpdate = query.getUpdate();

    assert.equal(compiledFilter._id.toString(), targetEntry.blogId.toString());
    assert.deepEqual(Object.keys(compiledUpdate), ["$set"]);
    assert.deepEqual(
        Object.keys(compiledUpdate.$set).sort(),
        ["coverImagePublicId", "coverImageURL"]
    );
    assert.equal(compiledUpdate.$set.updatedAt, undefined, "timestamps: false must prevent updatedAt mutation");
    assert.ok(queryWithoutTimestampsFlag.getUpdate().$set.updatedAt instanceof Date, "Control query confirms Mongoose injects updatedAt without timestamps: false");
    assert.equal(query._mongooseOptions.timestamps, false);

    // Also confirm --validate-only passes end-to-end against all 50 real assets on disk
    const result = await replaceSeededCovers({
        validateOnly: true,
        logger: createSilentLogger()
    });
    assert.equal(result.mode, "validate-only");
    assert.equal(result.validationReport.valid, true);
    assert.equal(result.validationReport.checkedCount, 50);
    assert.equal(result.validationReport.uniqueHashes, 50);
    assert.deepEqual(result.validationReport.issues, []);

    const fullReport = validateCoverMappingImages(COVER_MAPPING);
    assert.equal(fullReport.valid, true);
    assert.equal(fullReport.items.length, 50);
});

test("11. Missing Cloudinary or MONGO_URI credentials abort safely with diagnostic errors before DB mutations", async () => {
    delete process.env.CLOUDINARY_API_SECRET;
    await assert.rejects(
        () =>
            replaceSeededCovers({
                mongoUri: "mongodb://127.0.0.1:27017/folio-test",
                BlogModel: createMockBlogModel(createInitialCollections()),
                connect: async () => { throw new Error("Should not connect when Cloudinary config missing"); },
                logger: createSilentLogger()
            }),
        /Missing Cloudinary configuration: CLOUDINARY_API_SECRET/
    );

    process.env.CLOUDINARY_API_SECRET = "demo-secret";
    const cloudMock = createMockCloudinaryEnv();
    try {
        await assert.rejects(
            () =>
                replaceSeededCovers({
                    mongoUri: "",
                    BlogModel: createMockBlogModel(createInitialCollections()),
                    disconnect: async () => {},
                    logger: createSilentLogger()
                }),
            /Missing MONGO_URI environment variable/
        );
    } finally {
        cloudMock.restore();
    }
});
