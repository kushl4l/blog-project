const bcrypt = require("bcrypt");
const { getSeedUserId } = require("../utils/deterministicIds");

const DEMO_PASSWORD = "FolioDemo!2026";

const RAW_SEED_USERS = [
    { fullName: "Claire Vance", email: "claire.vance@folio.demo" },
    { fullName: "Rohan Deshmukh", email: "rohan.deshmukh@folio.demo" },
    { fullName: "Maya Lin", email: "maya.lin@folio.demo" },
    { fullName: "Julian Mercer", email: "julian.mercer@folio.demo" },
    { fullName: "Nadia Benali", email: "nadia.benali@folio.demo" },
    { fullName: "Tomasz Kowalski", email: "tomasz.kowalski@folio.demo" },
    { fullName: "Ananya Rao", email: "ananya.rao@folio.demo" },
    { fullName: "Henrik Lindqvist", email: "henrik.lindqvist@folio.demo" },
    { fullName: "Elena Morales", email: "elena.morales@folio.demo" },
    { fullName: "Daniel Okafor", email: "daniel.okafor@folio.demo" },
    { fullName: "Sora Takahashi", email: "sora.takahashi@folio.demo" },
    { fullName: "Liam Gallagher-Reed", email: "liam.reed@folio.demo" },
    { fullName: "Priya Subramanian", email: "priya.subramanian@folio.demo" },
    { fullName: "Jonas Weber", email: "jonas.weber@folio.demo" },
    { fullName: "Camille Laurent", email: "camille.laurent@folio.demo" },
    { fullName: "Tariq Al-Mansoor", email: "tariq.almansoor@folio.demo" },
    { fullName: "Hannah Bergstrom", email: "hannah.bergstrom@folio.demo" },
    { fullName: "Mateo Silva", email: "mateo.silva@folio.demo" },
    { fullName: "Zoe Papadopoulos", email: "zoe.papadopoulos@folio.demo" },
    { fullName: "Devika Nair", email: "devika.nair@folio.demo" }
];

async function buildSeedUsers() {
    const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);

    return RAW_SEED_USERS.map((user, idx) => ({
        _id: getSeedUserId(idx + 1),
        fullName: user.fullName,
        email: user.email,
        password: hashedPassword,
        role: "user"
    }));
}

module.exports = {
    DEMO_PASSWORD,
    RAW_SEED_USERS,
    buildSeedUsers
};
