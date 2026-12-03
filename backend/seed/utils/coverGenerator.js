const zlib = require("zlib");

const WIDTH = 960;
const HEIGHT = 600;

// Precompute standard CRC32 table for valid PNG chunk checksums.
const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
        let c = i;
        for (let k = 0; k < 8; k += 1) {
            c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[i] = c >>> 0;
    }
    return table;
})();

function crc32(buffer) {
    let crc = 0xffffffff;
    for (let i = 0; i < buffer.length; i += 1) {
        crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function createPngChunk(type, data) {
    const typeBuf = Buffer.from(type, "ascii");
    const lengthBuf = Buffer.alloc(4);
    lengthBuf.writeUInt32BE(data.length, 0);

    const crcInput = Buffer.concat([typeBuf, data]);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(crcInput), 0);

    return Buffer.concat([lengthBuf, typeBuf, data, crcBuf]);
}

function encodeRgbPng(width, height, rgbBuffer) {
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

    const ihdrData = Buffer.alloc(13);
    ihdrData.writeUInt32BE(width, 0);
    ihdrData.writeUInt32BE(height, 4);
    ihdrData[8] = 8; // bit depth
    ihdrData[9] = 2; // color type: RGB
    ihdrData[10] = 0; // compression
    ihdrData[11] = 0; // filter
    ihdrData[12] = 0; // interlace

    const rowStride = width * 3;
    const raw = Buffer.alloc((rowStride + 1) * height);
    for (let y = 0; y < height; y += 1) {
        const rawOffset = y * (rowStride + 1);
        raw[rawOffset] = 0; // filter type 0 (None)
        rgbBuffer.copy(raw, rawOffset + 1, y * rowStride, (y + 1) * rowStride);
    }

    const compressed = zlib.deflateSync(raw, { level: 6 });

    return Buffer.concat([
        signature,
        createPngChunk("IHDR", ihdrData),
        createPngChunk("IDAT", compressed),
        createPngChunk("IEND", Buffer.alloc(0))
    ]);
}

const THEME_PALETTES = {
    "Personal reflections and life": [
        { skyTop: [36, 48, 66], skyBottom: [219, 149, 104], sun: [248, 224, 179], near: [41, 34, 42], mid: [92, 69, 71], accent: [199, 107, 64] },
        { skyTop: [52, 68, 62], skyBottom: [227, 206, 176], sun: [250, 241, 218], near: [46, 52, 46], mid: [98, 105, 89], accent: [181, 128, 76] },
        { skyTop: [67, 50, 62], skyBottom: [232, 176, 148], sun: [252, 232, 208], near: [44, 34, 44], mid: [108, 79, 88], accent: [204, 122, 92] },
        { skyTop: [28, 44, 59], skyBottom: [194, 172, 152], sun: [246, 231, 202], near: [30, 36, 43], mid: [73, 86, 98], accent: [188, 134, 83] },
        { skyTop: [78, 60, 50], skyBottom: [232, 212, 184], sun: [253, 244, 222], near: [56, 44, 37], mid: [118, 92, 74], accent: [192, 114, 62] }
    ],
    "Culture, society and modern life": [
        { skyTop: [26, 35, 48], skyBottom: [164, 178, 191], sun: [235, 226, 207], near: [24, 29, 36], mid: [66, 80, 94], accent: [196, 98, 56] },
        { skyTop: [45, 52, 58], skyBottom: [212, 198, 178], sun: [245, 238, 224], near: [34, 37, 42], mid: [90, 96, 102], accent: [181, 96, 59] },
        { skyTop: [31, 56, 68], skyBottom: [198, 209, 206], sun: [246, 237, 214], near: [27, 40, 48], mid: [69, 98, 107], accent: [206, 132, 70] },
        { skyTop: [59, 46, 49], skyBottom: [216, 192, 174], sun: [247, 236, 216], near: [41, 35, 39], mid: [98, 84, 86], accent: [189, 104, 66] },
        { skyTop: [38, 49, 69], skyBottom: [217, 178, 146], sun: [250, 236, 206], near: [29, 34, 44], mid: [77, 88, 106], accent: [211, 128, 72] }
    ],
    "Travel and places": [
        { skyTop: [30, 72, 97], skyBottom: [218, 204, 178], sun: [253, 240, 210], near: [33, 55, 62], mid: [79, 117, 122], accent: [201, 122, 68] },
        { skyTop: [48, 82, 74], skyBottom: [228, 212, 180], sun: [251, 241, 215], near: [39, 54, 46], mid: [91, 118, 99], accent: [194, 118, 65] },
        { skyTop: [74, 58, 79], skyBottom: [232, 178, 142], sun: [254, 235, 204], near: [48, 41, 54], mid: [110, 86, 104], accent: [212, 128, 74] },
        { skyTop: [25, 62, 76], skyBottom: [188, 208, 204], sun: [248, 243, 224], near: [27, 48, 56], mid: [68, 104, 112], accent: [189, 134, 78] }
    ],
    "Cinema, music and literature": [
        { skyTop: [22, 22, 28], skyBottom: [118, 72, 64], sun: [242, 208, 152], near: [18, 18, 22], mid: [62, 43, 46], accent: [207, 134, 69] },
        { skyTop: [31, 27, 42], skyBottom: [176, 136, 116], sun: [247, 229, 192], near: [24, 21, 31], mid: [82, 64, 74], accent: [212, 142, 82] },
        { skyTop: [46, 36, 32], skyBottom: [204, 179, 144], sun: [250, 238, 208], near: [33, 26, 24], mid: [94, 75, 62], accent: [186, 98, 52] },
        { skyTop: [24, 38, 54], skyBottom: [178, 149, 124], sun: [248, 230, 189], near: [20, 28, 38], mid: [66, 78, 92], accent: [214, 139, 76] }
    ],
    "Philosophy and psychology": [
        { skyTop: [38, 44, 58], skyBottom: [219, 209, 192], sun: [247, 242, 230], near: [34, 38, 46], mid: [92, 98, 108], accent: [178, 116, 68] },
        { skyTop: [54, 62, 56], skyBottom: [225, 216, 196], sun: [250, 246, 234], near: [44, 48, 44], mid: [104, 112, 100], accent: [184, 124, 72] },
        { skyTop: [46, 39, 54], skyBottom: [212, 194, 186], sun: [246, 237, 228], near: [38, 34, 44], mid: [96, 86, 104], accent: [192, 122, 82] },
        { skyTop: [34, 56, 64], skyBottom: [214, 207, 190], sun: [248, 244, 232], near: [30, 44, 48], mid: [84, 106, 110], accent: [196, 128, 66] }
    ],
    "Lifestyle, creativity and work": [
        { skyTop: [62, 54, 46], skyBottom: [236, 222, 198], sun: [252, 246, 231], near: [50, 43, 36], mid: [122, 104, 84], accent: [198, 112, 58] },
        { skyTop: [44, 64, 58], skyBottom: [230, 218, 192], sun: [250, 245, 229], near: [38, 52, 46], mid: [98, 118, 104], accent: [204, 122, 64] },
        { skyTop: [72, 56, 48], skyBottom: [234, 206, 178], sun: [252, 240, 219], near: [52, 40, 35], mid: [126, 98, 82], accent: [190, 98, 54] },
        { skyTop: [46, 54, 68], skyBottom: [228, 216, 198], sun: [251, 245, 232], near: [38, 43, 52], mid: [104, 110, 122], accent: [202, 124, 66] }
    ]
};

function clampByte(v) {
    return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function mixColor(c1, c2, t) {
    return [
        lerp(c1[0], c2[0], t),
        lerp(c1[1], c2[1], t),
        lerp(c1[2], c2[2], t)
    ];
}

function hashSeed(index, title = "") {
    let h = (index * 2654435761) >>> 0;
    for (let i = 0; i < title.length; i += 1) {
        h = Math.imul(h ^ title.charCodeAt(i), 1597334677) >>> 0;
    }
    return h;
}

/**
 * Generates a unique, crisp 960x600 (16:10) editorial PNG cover image
 * deterministically tailored to each essay's theme, index, and title.
 *
 * Uses pure Node.js (`zlib`) so zero local asset dependencies or brittle
 * external stock URLs are required, producing clean PNG buffers ready
 * to stream directly to Cloudinary.
 */
function generateCoverPng({ index, theme, title }) {
    const palettes = THEME_PALETTES[theme] || THEME_PALETTES["Personal reflections and life"];
    const h = hashSeed(index, title);
    const palette = palettes[(index - 1) % palettes.length];

    const rgb = Buffer.alloc(WIDTH * HEIGHT * 3);

    const sunX = WIDTH * (0.24 + ((h % 52) / 100));
    const sunY = HEIGHT * (0.26 + (((h >>> 6) % 28) / 100));
    const sunRadius = 46 + ((h >>> 12) % 44);
    const phase1 = ((h >>> 4) % 628) / 100;
    const phase2 = ((h >>> 10) % 628) / 100;
    const phase3 = ((h >>> 16) % 628) / 100;
    const motif = index % 6; // 6 distinct editorial composition archetypes

    // Precompute building heights for urban architectural motif
    const buildingCols = 11;
    const buildings = [];
    for (let b = 0; b < buildingCols; b += 1) {
        const bh = 0.24 + (((h >> (b % 16)) ^ (b * 37 + index * 13)) % 34) / 100;
        buildings.push(HEIGHT * (1 - bh));
    }

    for (let y = 0; y < HEIGHT; y += 1) {
        const ny = y / (HEIGHT - 1);
        const skyColor = mixColor(palette.skyTop, palette.skyBottom, Math.pow(ny, 0.85));

        for (let x = 0; x < WIDTH; x += 1) {
            const nx = x / (WIDTH - 1);
            let [r, g, b] = skyColor;

            // Subtle sunlit radial glow & disc
            const dx = x - sunX;
            const dy = y - sunY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const glow = Math.exp(-dist / (sunRadius * 3.1)) * 0.34;
            if (glow > 0.005) {
                [r, g, b] = mixColor([r, g, b], palette.sun, glow);
            }
            if (dist <= sunRadius) {
                const edge = Math.max(0, Math.min(1, (sunRadius - dist) / 2.2));
                [r, g, b] = mixColor([r, g, b], palette.sun, edge * 0.92);
            }

            if (motif === 0 || motif === 2) {
                // Layered atmospheric hills / coastal ridges
                const farRidge =
                    HEIGHT * 0.56 +
                    Math.sin(nx * 4.2 + phase1) * 34 +
                    Math.cos(nx * 8.1 + phase2) * 14;
                const midRidge =
                    HEIGHT * 0.68 +
                    Math.sin(nx * 3.4 + phase2) * 30 +
                    Math.sin(nx * 6.8 + phase3) * 12;
                const nearRidge =
                    HEIGHT * 0.8 +
                    Math.sin(nx * 2.5 + phase3) * 24 +
                    Math.cos(nx * 5.1 + phase1) * 10;

                if (y >= farRidge) {
                    const depthT = Math.min(1, (y - farRidge) / (HEIGHT * 0.35));
                    [r, g, b] = mixColor(palette.mid, palette.skyBottom, 0.25 - depthT * 0.12);
                }
                if (y >= midRidge) {
                    [r, g, b] = mixColor(palette.mid, palette.near, 0.45);
                }
                if (y >= nearRidge) {
                    [r, g, b] = palette.near;
                }
            } else if (motif === 1) {
                // Architectural skyline & warm evening horizon band
                const horizon = HEIGHT * 0.72;
                if (y >= horizon) {
                    [r, g, b] = mixColor(palette.mid, palette.near, 0.55);
                }
                const col = Math.min(buildingCols - 1, Math.floor(nx * buildingCols));
                const colX = nx * buildingCols - col;
                if (colX > 0.08 && colX < 0.92 && y >= buildings[col]) {
                    const shade = col % 2 === 0 ? palette.near : mixColor(palette.near, palette.mid, 0.35);
                    [r, g, b] = shade;

                    // Subtle lit window accent grid
                    const wy = Math.floor((y - buildings[col]) / 24);
                    const wx = Math.floor(colX * 5);
                    if (
                        y - buildings[col] > 18 &&
                        ((y - buildings[col]) % 24) < 10 &&
                        wx >= 1 &&
                        wx <= 3 &&
                        ((wy * 7 + wx * 13 + h + col) % 7 === 0)
                    ) {
                        [r, g, b] = mixColor(shade, palette.sun, 0.65);
                    }
                }
            } else if (motif === 3) {
                // Cinema / Literature geometric aperture & warm horizon
                const bandTop = HEIGHT * 0.64;
                if (y >= bandTop) {
                    [r, g, b] = mixColor(palette.mid, palette.near, (y - bandTop) / (HEIGHT - bandTop));
                }
                const cx = WIDTH * 0.5;
                const cy = HEIGHT * 0.48;
                const ringDist = Math.abs(Math.hypot(x - cx, y - cy) - (135 + (index % 4) * 14));
                if (ringDist < 3.5) {
                    [r, g, b] = mixColor([r, g, b], palette.accent, 0.75);
                }
                // Subtle letterbox editorial bars
                if (y < 28 || y > HEIGHT - 28) {
                    [r, g, b] = palette.near;
                }
            } else if (motif === 4) {
                // Bauhaus / Philosophical intersecting curves & balance horizon
                const arcX = WIDTH * (0.64 - (index % 3) * 0.14);
                const arcY = HEIGHT * 0.78;
                const dArc = Math.hypot(x - arcX, y - arcY);
                if (dArc < 260) {
                    [r, g, b] = mixColor(palette.mid, palette.accent, 0.28);
                }
                const diag = y - (HEIGHT * 0.85 - nx * HEIGHT * 0.48);
                if (diag >= 0) {
                    [r, g, b] = mixColor(palette.near, palette.mid, 0.25);
                }
                const accentBarY = Math.round(HEIGHT * (0.72 + (index % 3) * 0.04));
                if (Math.abs(y - accentBarY) <= 4 && nx > 0.14 && nx < 0.86) {
                    [r, g, b] = palette.accent;
                }
            } else {
                // Studio / Stillness minimalist arch & paper plane
                const baseFloor = HEIGHT * 0.72;
                if (y >= baseFloor) {
                    [r, g, b] = mixColor(palette.mid, palette.near, 0.4);
                }
                const archCx = WIDTH * (0.35 + (index % 3) * 0.15);
                const archBottom = baseFloor;
                const inArchRect = Math.abs(x - archCx) <= 105 && y >= HEIGHT * 0.36 && y <= archBottom;
                const inArchCap = Math.hypot(x - archCx, y - HEIGHT * 0.36) <= 105;
                if (inArchRect || inArchCap) {
                    [r, g, b] = mixColor(palette.accent, palette.sun, 0.22);
                    const innerRect = Math.abs(x - archCx) <= 72 && y >= HEIGHT * 0.4 && y <= archBottom;
                    const innerCap = Math.hypot(x - archCx, y - HEIGHT * 0.4) <= 72;
                    if (innerRect || innerCap) {
                        [r, g, b] = mixColor(palette.skyTop, palette.sun, 0.45);
                    }
                }
            }

            // Deterministic fine organic film/paper grain for editorial warmth
            const grain = ((((x * 73856093) ^ (y * 19349663) ^ h) >>> 0) % 13) - 6;
            const idx = (y * WIDTH + x) * 3;
            rgb[idx] = clampByte(r + grain);
            rgb[idx + 1] = clampByte(g + grain);
            rgb[idx + 2] = clampByte(b + grain);
        }
    }

    return encodeRgbPng(WIDTH, HEIGHT, rgb);
}

module.exports = {
    WIDTH,
    HEIGHT,
    generateCoverPng
};
