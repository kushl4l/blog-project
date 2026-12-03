const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const User = require("../models/user.model");
const Blog = require("../models/blog.model");
const Comment = require("../models/comment.model");
const defaultCloudinarySeeder = require("./utils/cloudinarySeeder");
const { buildSeedUsers, DEMO_PASSWORD } = require("./data/users");
const { buildSeedEssays } = require("./data/essays");
const { buildSeedComments } = require("./data/comments");
const { isSeedObjectId } = require("./utils/deterministicIds");

function assertSafeEnvironment() {
    if (String(process.env.NODE_ENV || "").trim().toLowerCase() === "production") {
        throw new Error(
            "Refusing to run demo database seeder while NODE_ENV=production."
        );
    }
}

async function defaultConnect(mongoUri) {
    if (typeof mongoUri !== "string" || !mongoUri.trim()) {
        throw new Error(
            "Missing MONGO_URI environment variable. Set MONGO_URI in backend/.env before running `npm run seed`."
        );
    }
    await mongoose.connect(mongoUri);
}

async function defaultDisconnect() {
    if (mongoose.connection && mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }
}

async function runSeed({
    mongoUri = process.env.MONGO_URI,
    models = { User, Blog, Comment },
    cloudinarySeeder = defaultCloudinarySeeder,
    connect = defaultConnect,
    disconnect = defaultDisconnect,
    anchorDate = new Date(),
    logger = console
} = {}) {
    assertSafeEnvironment();

    const { User: UserModel, Blog: BlogModel, Comment: CommentModel } = models;
    const summary = {
        users: { total: 0, inserted: 0, existing: 0, skippedConflict: 0 },
        essays: { total: 0, inserted: 0, existing: 0, skippedConflict: 0 },
        covers: { uploaded: 0, reusedDb: 0, reusedCloudinary: 0 },
        comments: { total: 0, inserted: 0, existing: 0, skippedConflict: 0 },
        demoPasswordNote: "See backend/seed/README.md for documented demo account credentials."
    };

    // Fail fast before opening DB mutations if Cloudinary credentials or connectivity fail.
    await cloudinarySeeder.verifyCloudinaryConnection();

    let connected = false;
    try {
        await connect(mongoUri);
        connected = true;

        const seedUsers = await buildSeedUsers();
        const seedEssays = buildSeedEssays(anchorDate);
        const seedComments = buildSeedComments(seedEssays, anchorDate);

        summary.users.total = seedUsers.length;
        summary.essays.total = seedEssays.length;
        summary.comments.total = seedComments.length;

        const skippedAuthorIds = new Set();

        for (const seedUser of seedUsers) {
            const existingByEmail = await UserModel.findOne({ email: seedUser.email }).select("_id email");
            if (existingByEmail && existingByEmail._id.toString() !== seedUser._id.toString()) {
                if (!isSeedObjectId(existingByEmail._id)) {
                    logger.warn(
                        `[seed] Skipping ${seedUser.email}: email already belongs to a non-seed account.`
                    );
                } else {
                    logger.warn(
                        `[seed] Skipping ${seedUser.email}: unexpected existing ID mismatch.`
                    );
                }
                skippedAuthorIds.add(seedUser._id.toString());
                summary.users.skippedConflict += 1;
                continue;
            }

            const userDoc = new UserModel(seedUser);
            await userDoc.validate();

            const result = await UserModel.updateOne(
                { _id: seedUser._id },
                { $setOnInsert: userDoc.toObject() },
                { upsert: true }
            );

            if (result.upsertedCount === 1) {
                summary.users.inserted += 1;
            } else {
                summary.users.existing += 1;
            }
        }

        const availableBlogIds = new Set();

        for (const essay of seedEssays) {
            if (skippedAuthorIds.has(essay.createdBy.toString())) {
                summary.essays.skippedConflict += 1;
                continue;
            }

            const existingBlog = await BlogModel.findOne({ _id: essay._id }).select(
                "_id coverImageURL coverImagePublicId"
            );

            const resolvedCover = await cloudinarySeeder.ensureEssayCoverImage({
                index: essay.index,
                theme: essay.theme,
                title: essay.title,
                existingBlog
            });

            if (
                !cloudinarySeeder.isValidCloudinaryHttpsUrl(resolvedCover.coverImageURL) ||
                typeof resolvedCover.coverImagePublicId !== "string" ||
                !resolvedCover.coverImagePublicId.trim()
            ) {
                throw new Error(
                    `Invalid cover image metadata returned for essay #${essay.index} ("${essay.title}").`
                );
            }

            if (resolvedCover.status === "uploaded") {
                summary.covers.uploaded += 1;
            } else if (resolvedCover.status === "reused-db") {
                summary.covers.reusedDb += 1;
            } else {
                summary.covers.reusedCloudinary += 1;
            }

            const safeLikes = essay.likes.filter(
                (userId) => !skippedAuthorIds.has(userId.toString())
            );

            const blogDoc = new BlogModel({
                _id: essay._id,
                title: essay.title,
                body: essay.body,
                coverImageURL: resolvedCover.coverImageURL,
                coverImagePublicId: resolvedCover.coverImagePublicId,
                createdBy: essay.createdBy,
                likes: safeLikes,
                createdAt: essay.createdAt,
                updatedAt: essay.updatedAt
            });
            await blogDoc.validate();

            const result = await BlogModel.updateOne(
                { _id: essay._id },
                { $setOnInsert: blogDoc.toObject() },
                { upsert: true, timestamps: false }
            );

            availableBlogIds.add(essay._id.toString());
            if (result.upsertedCount === 1) {
                summary.essays.inserted += 1;
            } else {
                summary.essays.existing += 1;
            }
        }

        const availableCommentIds = new Set();

        for (const comment of seedComments) {
            const blogIdStr = comment.blog.toString();
            const authorIdStr = comment.createdBy.toString();
            const parentIdStr = comment.parentComment ? comment.parentComment.toString() : null;

            if (
                !availableBlogIds.has(blogIdStr) ||
                skippedAuthorIds.has(authorIdStr) ||
                (parentIdStr && !availableCommentIds.has(parentIdStr))
            ) {
                summary.comments.skippedConflict += 1;
                continue;
            }

            const safeLikes = comment.likes.filter(
                (userId) => !skippedAuthorIds.has(userId.toString())
            );

            const commentDoc = new CommentModel({
                _id: comment._id,
                content: comment.content,
                blog: comment.blog,
                createdBy: comment.createdBy,
                parentComment: comment.parentComment,
                likes: safeLikes,
                createdAt: comment.createdAt,
                updatedAt: comment.updatedAt
            });
            await commentDoc.validate();

            const result = await CommentModel.updateOne(
                { _id: comment._id },
                { $setOnInsert: commentDoc.toObject() },
                { upsert: true, timestamps: false }
            );

            availableCommentIds.add(comment._id.toString());
            if (result.upsertedCount === 1) {
                summary.comments.inserted += 1;
            } else {
                summary.comments.existing += 1;
            }
        }

        logger.log(
            `[seed] Complete — Users: ${summary.users.inserted} inserted, ${summary.users.existing} existing (${summary.users.skippedConflict} skipped).`
        );
        logger.log(
            `[seed] Essays: ${summary.essays.inserted} inserted, ${summary.essays.existing} existing (${summary.essays.skippedConflict} skipped).`
        );
        logger.log(
            `[seed] Covers: ${summary.covers.uploaded} uploaded, ${summary.covers.reusedDb} reused-db, ${summary.covers.reusedCloudinary} reused-cloudinary.`
        );
        logger.log(
            `[seed] Comments & Replies: ${summary.comments.inserted} inserted, ${summary.comments.existing} existing (${summary.comments.skippedConflict} skipped).`
        );
        logger.log(`[seed] Demo user accounts ready (${seedUsers.length} @folio.demo authors; shared password documented in backend/seed/README.md).`);

        return summary;
    } finally {
        if (connected) {
            await disconnect();
        }
    }
}

if (require.main === module) {
    runSeed()
        .then(() => {
            process.exit(0);
        })
        .catch((err) => {
            console.error(`[seed] Failed: ${err.message}`);
            process.exit(1);
        });
}

module.exports = {
    runSeed,
    assertSafeEnvironment,
    DEMO_PASSWORD
};
