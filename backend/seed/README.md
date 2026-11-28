# Folio Database Seeding System

An isolated, idempotent, non-destructive demo dataset seeder for **Folio**. It populates a realistic community of readers and essayists without modifying application startup, schemas, or existing user data.

## What Gets Seeded

| Entity | Count | Details |
| --- | --- | --- |
| **Users** | 20 | Fictional `@folio.demo` accounts (`role: "user"`), bcrypt-hashed (`10` rounds) |
| **Essays** | 50 | Original ~580–735 word essays distributed evenly across all 20 authors and 6 themes |
| **Cover Images** | 50 | Unique deterministic `960x600` editorial PNG artworks uploaded to Cloudinary (`blog-covers/`) |
| **Comments & Replies** | 226 | 163 top-level comments + 63 threaded replies (including author replies) across all 50 essays |
| **Likes** | ~666 | Deduplicated essay likes (280) and comment likes (386) from valid demo users |

### Theme Distribution (50 Essays)
- **Personal reflections and life:** 10 essays
- **Culture, society and modern life:** 10 essays
- **Travel and places:** 8 essays
- **Cinema, music and literature:** 8 essays
- **Philosophy and psychology:** 7 essays
- **Lifestyle, creativity and work:** 7 essays

---

## Prerequisites & Environment Variables

Ensure `backend/.env` contains valid development credentials:

```env
MONGO_URI=mongodb://127.0.0.1:27017/folio
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

The seeder verifies both `MONGO_URI` and Cloudinary connectivity (`cloudinary.api.ping()`) before writing to MongoDB. It **never** stores local temporary file paths or broken placeholder URLs in the database.

---

## Running the Seeder

Run all commands from the `backend/` directory:

```bash
cd backend
npm run seed
```

### Preparing / Inspecting Cover Images Without MongoDB

Generate all 50 deterministic `960x600` PNG covers locally inside `backend/seed/output/covers/` (gitignored) to inspect artwork offline without requiring database or Cloudinary access:

```bash
cd backend
npm run seed:prepare-images
```

Optionally pre-upload missing covers directly to Cloudinary (`blog-covers/folio-seed-essay-01` .. `50`) without touching MongoDB:

```bash
cd backend
npm run seed:prepare-images -- --upload
```

---

## Demo Account Credentials

All 20 seeded accounts share a single demo password compliant with Folio's auth policy:

- **Shared Demo Password:** `FolioDemo!2026`

| # | Full Name | Email | Essays |
| --- | --- | --- | --- |
| 1 | Claire Vance | `claire.vance@folio.demo` | 3 |
| 2 | Rohan Deshmukh | `rohan.deshmukh@folio.demo` | 2 |
| 3 | Maya Lin | `maya.lin@folio.demo` | 3 |
| 4 | Julian Mercer | `julian.mercer@folio.demo` | 2 |
| 5 | Nadia Benali | `nadia.benali@folio.demo` | 2 |
| 6 | Tomasz Kowalski | `tomasz.kowalski@folio.demo` | 2 |
| 7 | Ananya Rao | `ananya.rao@folio.demo` | 3 |
| 8 | Henrik Lindqvist | `henrik.lindqvist@folio.demo` | 2 |
| 9 | Elena Morales | `elena.morales@folio.demo` | 2 |
| 10 | Daniel Okafor | `daniel.okafor@folio.demo` | 2 |
| 11 | Sora Takahashi | `sora.takahashi@folio.demo` | 3 |
| 12 | Liam Gallagher-Reed | `liam.reed@folio.demo` | 2 |
| 13 | Priya Subramanian | `priya.subramanian@folio.demo` | 3 |
| 14 | Jonas Weber | `jonas.weber@folio.demo` | 2 |
| 15 | Camille Laurent | `camille.laurent@folio.demo` | 3 |
| 16 | Tariq Al-Mansoor | `tariq.almansoor@folio.demo` | 2 |
| 17 | Hannah Bergstrom | `hannah.bergstrom@folio.demo` | 3 |
| 18 | Mateo Silva | `mateo.silva@folio.demo` | 3 |
| 19 | Zoe Papadopoulos | `zoe.papadopoulos@folio.demo` | 3 |
| 20 | Devika Nair | `devika.nair@folio.demo` | 3 |

---

## Safety Guarantees & Recovery

1. **Production Refusal:** `seed.js` immediately aborts if `NODE_ENV=production`.
2. **Non-Destructive:** Never calls `deleteMany()`, `drop()`, or `dropDatabase()`. Never overwrites existing non-seed accounts or modifies existing user essays, comments, or likes.
3. **Strict Idempotency:** Every seeded user, essay, and comment uses a deterministic `ObjectId` (`67f010...`, `67f020...`, `67f030...`) inserted exclusively via `$setOnInsert` (`upsert: true, timestamps: false`), preserving staggered `createdAt`/`updatedAt` timestamps without triggering false `(edited)` UI markers.
4. **Zero Duplicate Cloudinary Uploads:** Before generating or uploading an image, `cloudinarySeeder.js` checks (a) existing MongoDB essay metadata (`reused-db`), then (b) existing remote Cloudinary resource at `blog-covers/folio-seed-essay-XX` (`reused-cloudinary`), and only uploads if absent (`overwrite: false`).
5. **Partial Failure Recovery:** If a run fails partway due to transient network trouble, previously committed items stay intact and re-running `npm run seed` cleanly resumes from the remaining items without creating duplicates.
6. **Clean Connection Exit & Secret Hygiene:** Always disconnects Mongoose inside `finally` and never prints `MONGO_URI`, API keys, secrets, or account passwords to logs.
