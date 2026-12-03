const { getSeedCommentId, getSeedUserId } = require("../utils/deterministicIds");
const part1 = require("./comments/part1");
const part2 = require("./comments/part2");

const COMMENT_THREADS_BY_ESSAY = {
    ...part1,
    ...part2
};

const TOTAL_SEED_USERS = 20;

function pickCommentUserIndex(essayAuthorIndex, spec) {
    if (spec.useAuthor) {
        return essayAuthorIndex;
    }

    let candidate = ((essayAuthorIndex - 1 + spec.userOffset) % TOTAL_SEED_USERS) + 1;
    if (candidate === essayAuthorIndex) {
        candidate = (candidate % TOTAL_SEED_USERS) + 1;
    }
    return candidate;
}

function buildCommentLikes(globalIndex, commentAuthorIndex, essayIndex) {
    let targetLikes = 0;
    if (globalIndex % 9 === 0) {
        targetLikes = 5;
    } else if (globalIndex % 5 === 0) {
        targetLikes = 3;
    } else if (globalIndex % 3 === 0) {
        targetLikes = 2;
    } else if (globalIndex % 2 === 0) {
        targetLikes = 1;
    }

    if (targetLikes === 0) return [];

    const picked = [];
    const seen = new Set();
    const start = (globalIndex * 5 + essayIndex) % TOTAL_SEED_USERS;

    for (let step = 0; step < TOTAL_SEED_USERS && picked.length < targetLikes; step += 1) {
        const userIndex = ((start + step * 3) % TOTAL_SEED_USERS) + 1;
        if (userIndex === commentAuthorIndex) continue;
        if (seen.has(userIndex)) continue;
        seen.add(userIndex);
        picked.push(getSeedUserId(userIndex));
    }

    return picked;
}

/**
 * Builds deterministic, contextually rich comments and nested replies across all 50 essays.
 * Guarantees:
 * - Every essay receives multiple comments.
 * - Every `parentComment` references an earlier comment on the exact same `blog`.
 * - Comment timestamps strictly postdate both the essay and any `parentComment`, never exceeding `anchorDate`.
 */
function buildSeedComments(essays, anchorDate = new Date()) {
    const anchorMs = anchorDate.getTime();
    const comments = [];
    let globalCounter = 0;

    for (const essay of essays) {
        const threadSpecs = COMMENT_THREADS_BY_ESSAY[essay.index];
        if (!Array.isArray(threadSpecs) || threadSpecs.length === 0) {
            throw new Error(`Missing comment thread definitions for essay #${essay.index}.`);
        }

        const localIdMap = new Map();
        const essayMs = essay.createdAt.getTime();

        for (let localIdx = 0; localIdx < threadSpecs.length; localIdx += 1) {
            const spec = threadSpecs[localIdx];
            globalCounter += 1;

            const commentId = getSeedCommentId(globalCounter);
            const commentAuthorIndex = pickCommentUserIndex(essay.authorIndex, spec);
            const minuteJostle = ((globalCounter * 19 + essay.index * 7) % 47) + 3;

            let parentCommentId = null;
            let baseMs = essayMs;

            if (spec.replyTo) {
                const parentRecord = localIdMap.get(spec.replyTo);
                if (!parentRecord) {
                    throw new Error(
                        `Essay #${essay.index} comment "${spec.localId}" references unknown or future localId "${spec.replyTo}".`
                    );
                }
                parentCommentId = parentRecord._id;
                baseMs = parentRecord.createdAt.getTime();
            }

            const desiredMs = baseMs + spec.hoursAfter * 60 * 60 * 1000 + minuteJostle * 60 * 1000;
            const maxAllowedMs = anchorMs - (threadSpecs.length - localIdx) * 15 * 60 * 1000;
            let finalMs = Math.min(desiredMs, maxAllowedMs);

            if (finalMs <= baseMs) {
                finalMs = Math.min(baseMs + 5 * 60 * 1000, anchorMs - 60 * 1000);
            }
            if (finalMs <= baseMs) {
                throw new Error(
                    `Timestamp order violation on essay #${essay.index} comment "${spec.localId}".`
                );
            }

            const createdAt = new Date(finalMs);
            const doc = {
                _id: commentId,
                content: spec.content,
                blog: essay._id,
                createdBy: getSeedUserId(commentAuthorIndex),
                parentComment: parentCommentId,
                likes: buildCommentLikes(globalCounter, commentAuthorIndex, essay.index),
                createdAt,
                updatedAt: createdAt
            };

            localIdMap.set(spec.localId, doc);
            comments.push(doc);
        }
    }

    return comments;
}

module.exports = {
    COMMENT_THREADS_BY_ESSAY,
    buildSeedComments
};
