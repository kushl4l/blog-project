const { getSeedBlogId, getSeedUserId } = require("../utils/deterministicIds");
const personalReflections = require("./essays/personalReflections");
const cultureSociety = require("./essays/cultureSociety");
const travelPlaces = require("./essays/travelPlaces");
const cinemaMusicLiterature = require("./essays/cinemaMusicLiterature");
const philosophyPsychology = require("./essays/philosophyPsychology");
const lifestyleCreativityWork = require("./essays/lifestyleCreativityWork");

const RAW_ESSAYS = [
    ...personalReflections,
    ...cultureSociety,
    ...travelPlaces,
    ...cinemaMusicLiterature,
    ...philosophyPsychology,
    ...lifestyleCreativityWork
].sort((a, b) => a.index - b.index);

const TOTAL_SEED_USERS = 20;

/**
 * Generates deterministic, varied, deduplicated essay likes across the 20 seed users.
 * Popular essays gather 8–13 likes, mid-range essays 4–7 likes, and quiet/newest ones 0–3 likes.
 */
function buildEssayLikeUserIds(essayIndex, authorIndex) {
    let targetLikes;
    if (essayIndex === 50) {
        targetLikes = 1;
    } else if (essayIndex === 49) {
        targetLikes = 2;
    } else if (essayIndex % 11 === 0) {
        targetLikes = 12;
    } else if (essayIndex % 7 === 0) {
        targetLikes = 9;
    } else if (essayIndex % 5 === 0) {
        targetLikes = 7;
    } else if (essayIndex % 3 === 0) {
        targetLikes = 5;
    } else if (essayIndex % 2 === 0) {
        targetLikes = 4;
    } else {
        targetLikes = 3;
    }

    const picked = [];
    const seen = new Set();
    let cursor = (essayIndex * 7 + authorIndex * 3) % TOTAL_SEED_USERS;

    for (let step = 0; step < TOTAL_SEED_USERS && picked.length < targetLikes; step += 1) {
        const candidateUserIndex = ((cursor + step * 3) % TOTAL_SEED_USERS) + 1;
        if (candidateUserIndex === authorIndex) continue;
        if (seen.has(candidateUserIndex)) continue;
        seen.add(candidateUserIndex);
        picked.push(getSeedUserId(candidateUserIndex));
    }

    return picked;
}

function computeEssayTimestamp(daysAgo, index, anchorMs) {
    const minutesOffset = ((index * 73) % 420) + 45;
    const msAgo = daysAgo * 24 * 60 * 60 * 1000 + minutesOffset * 60 * 1000;
    return new Date(anchorMs - msAgo);
}

function buildSeedEssays(anchorDate = new Date()) {
    const anchorMs = anchorDate.getTime();

    return RAW_ESSAYS.map((essay) => {
        const createdAt = computeEssayTimestamp(essay.daysAgo, essay.index, anchorMs);

        return {
            index: essay.index,
            theme: essay.theme,
            authorIndex: essay.authorIndex,
            _id: getSeedBlogId(essay.index),
            title: essay.title,
            body: essay.body,
            createdBy: getSeedUserId(essay.authorIndex),
            likes: buildEssayLikeUserIds(essay.index, essay.authorIndex),
            createdAt,
            updatedAt: createdAt
        };
    });
}

module.exports = {
    RAW_ESSAYS,
    buildSeedEssays
};
