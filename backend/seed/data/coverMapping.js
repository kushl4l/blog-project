const path = require("path");
const { RAW_ESSAYS } = require("./essays");
const { getSeedBlogId } = require("../utils/deterministicIds");

const COVER_ASSETS_DIR = path.resolve(__dirname, "../assets/covers");
const CLOUDINARY_EDITORIAL_FOLDER = "blog-covers/folio-editorial";

const CURATED_SUBJECTS = {
    1: "Warm stoneware teacup steaming on worn timber kitchen table beside tiled counter and misty autumn sycamore window",
    2: "Two empty stoneware coffee cups and a dog-eared open paperback on an oak cafe table beside rain-streaked autumn windows",
    3: "Solitary person in wool coat seen from behind walking along a damp wooden seaside pier into calm November mist",
    4: "Overhead flat-lay of an open vintage wooden kitchen drawer holding brass skeleton keys, twine, handwritten stained recipes, and wooden ruler",
    5: "Sunlit cellar woodworking bench with half-assembled oak stool joints, brass plane, fine wood shavings, and open spiral notebook",
    6: "Classic steel commuter bicycle leaning against a weathered stone river bridge parapet in warm late-summer dusk sunlight",
    7: "Candid close documentary view of weathered hands gently inspecting russet pears over slatted wooden orchard market crates",
    8: "Continuous single-room lamplit home kitchen table set with enameled soup pot, fresh chopped herbs on cutting board, and two warm stoneware bowls",
    9: "Compact olive waxed-canvas rucksack resting beside worn leather walking boots on sunlit Italian granite railway station steps",
    10: "Pre-dawn blue winter light outside a frost-rimmed kitchen window with single brass desk lamp illuminating ceramic teapot and linen journal",
    11: "Evening sidewalk glimpse through steamed glass panes into a neighborhood corner cafe with heavy oak tables and glowing pendant bulbs",
    12: "Outdoor cobbled courtyard evening concert under warm string bulbs with an acoustic string ensemble playing before quiet silhouette audience",
    13: "Blue-hour city street corner contrasting an old warm-lit brick watchmaker storefront directly beside contemporary glass architecture",
    14: "Unposed backyard garden scene with soil-dusted gloves and ripe red heirloom tomatoes in a wire basket beside leafy green vines",
    15: "Late-afternoon window muntin shadows across an aged walnut writing desk holding cream linen stationery, unsealed envelopes, and brass pen",
    16: "Capable hands adjusting bicycle brake cables with steel hex wrenches on an upturned dark-green touring frame in sunlit courtyard",
    17: "Independent neighborhood vinyl and book shop interior with wooden browsing crates packed with textured vintage record sleeves under skylight",
    18: "Tall north-lit municipal public library reading room with long polished oak study tables, green glass lamps, and open hardcover books",
    19: "Peaceful sunlit wooden balcony breakfast table with sliced sourdough and apricot jam overlooking green treetops beyond iron rail",
    20: "Sunlit ceramicists workbench showing freshly thrown matte stoneware bowls drying along pine planks beside clay-dusted potter wheel",
    21: "Bright yellow vintage streetcar curving quietly past wet granite cobblestones beneath tiled Lisbon eaves seen from a quiet cafe awning",
    22: "Dim overnight sleeper train compartment window after midnight looking out onto moonlit silhouettes of rural pastures and distant farmhouse light",
    23: "Off-season coastal fishing harbor at dawn with pale gray tide, stacked timber lobster traps, and solitary wooden boat moored by stone breakwater",
    24: "Sunlit quiet European hillside stone lane leading up past terracotta plaster facades and potted lemon trees toward overlooked estuary vista",
    25: "Modest brick rural branch-line railway station platform bordered with wild fennel and marigolds beside empty painted timber bench",
    26: "Early morning open-air market square before crowds with glistening wooden crates of blood oranges, fresh mint bunches, and steaming paper coffee",
    27: "Quiet sheltered terracotta arcade square in late afternoon rain clearing into warm gold sun beside wet cobbles and wooden cafe chairs",
    28: "Familiar sunlit urban brick residential avenue seen in crisp morning light with faded gilded storefront lettering and long tree shadows",
    29: "Quiet domestic movie moment of pale afternoon rain sliding down frosted kitchen glass beside stacked rinsed ceramic breakfast dishes",
    30: "Old clothbound and penciled paperback novel resting open beneath a shaded brass bedside reading lamp beside cool gray evening curtains",
    31: "Warm living room wooden console with spinning twelve-inch vinyl record on walnut turntable beside cozy armchair and soft afternoon shade",
    32: "Quiet modest neighborhood shopkeeper doorway at dusk showing hanging wool apron, broom, and warm lit doorway beyond main street glare",
    33: "Classic vintage independent cinema lobby and faded patterned carpet bathed in soft tungsten marquee glow before afternoon matinee",
    34: "Open fountain-pen journal resting beside steaming oat porridge bowl and brass spectacles on sunlit morning oak table",
    35: "Fold-out twelve-inch vinyl record lyric gatefold booklet and black-and-white studio contact photography resting on patterned living-room rug",
    36: "Stack of well-worn literary fiction volumes beside a steaming stoneware mug on a rainy windowsill overlooking misty apartment roofs",
    37: "Sun-dappled empty wooden park bench beneath quiet winter plane trees beside still pond water in soft peaceful morning stillness",
    38: "Sunlit messy home creative desk where rough charcoal sketches, blunt pencils, and scrap notes sit beside an untouched coffee cup",
    39: "Minimalist evening entryway scene with crisp running sneakers placed neatly beside front door and paperback book waiting on linen bench",
    40: "Misty autumn mountain pine ridge trail vanishing gracefully into pale cloud bank without distant summit visible",
    41: "Peaceful evening meadow walk along quiet suburban gravel path lined with tall dry grasses under soft amber twilight horizon",
    42: "Candid grounded view across an ordinary home wooden table with modest potted herbs, open letter, and late afternoon light across floorboards",
    43: "Dormant weathered winter orchard apple branches coated lightly with frost droplets swelling with subtle early buds against pale sky",
    44: "Open thick cream unlined pocket sketchbook covered in loose rough charcoal pigeon and house studies beside stubby carpenter pencils",
    45: "Focused close view of beeswax conditioning rubbed smoothly into a scarred heirloom walnut kitchen cutting board beside clean linen cloth",
    46: "Calm early sunrise kitchen windowsill with steaming stoneware mug, open small paper notebook, and wind-up mechanical clock free of screens",
    47: "Morning trail walk along misty parkland avenue bordered by damp fallen maple leaves and calm wooden footbridge",
    48: "Relaxed amateur acoustic guitar resting calmly against a sunny apartment radiator beside potted balcony rosemary in natural daylight",
    49: "Single warm stoneware noodle bowl topped with herbs, toasted sesame, and crusty bread slice beside one lit beeswax taper on pine table",
    50: "Clean tidy wooden home desk at dusk with closed laptop tucked neatly into wool sleeve, brass lamp switched off, and doorway light glowing calmly"
};

function getEditorialPublicIdSlug(index) {
    return `folio-seed-essay-${String(index).padStart(2, "0")}`;
}

function getEditorialPublicId(index) {
    return `${CLOUDINARY_EDITORIAL_FOLDER}/${getEditorialPublicIdSlug(index)}`;
}

function getEditorialCoverFilename(index) {
    return `folio-editorial-${String(index).padStart(2, "0")}.jpg`;
}

const COVER_MAPPING = RAW_ESSAYS.map((essay) => {
    const subject = CURATED_SUBJECTS[essay.index];
    if (!subject) {
        throw new Error(`Missing curated cover subject for essay #${essay.index}`);
    }
    const fileName = getEditorialCoverFilename(essay.index);

    return {
        index: essay.index,
        blogId: getSeedBlogId(essay.index),
        title: essay.title,
        theme: essay.theme,
        subject,
        fileName,
        filePath: path.join(COVER_ASSETS_DIR, fileName),
        cloudinaryFolder: CLOUDINARY_EDITORIAL_FOLDER,
        cloudinarySlug: getEditorialPublicIdSlug(essay.index),
        cloudinaryPublicId: getEditorialPublicId(essay.index)
    };
});

module.exports = {
    COVER_ASSETS_DIR,
    CLOUDINARY_EDITORIAL_FOLDER,
    CURATED_SUBJECTS,
    COVER_MAPPING,
    getEditorialPublicIdSlug,
    getEditorialPublicId,
    getEditorialCoverFilename
};
