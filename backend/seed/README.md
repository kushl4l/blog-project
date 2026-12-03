# Folio Database Seeding & Editorial Cover System

An isolated, idempotent, non-destructive demo dataset seeder and editorial cover replacement toolkit for **Folio**. It populates and maintains a realistic community of readers and essayists without modifying application startup, schemas, or existing user data.

## What Gets Seeded

| Entity | Count | Details |
| --- | --- | --- |
| **Users** | 20 | Fictional `@folio.demo` accounts (`role: "user"`), bcrypt-hashed (`10` rounds) |
| **Essays** | 50 | Original ~580–735 word essays distributed evenly across all 20 authors and 6 themes |
| **Cover Images** | 50 | Curated `1312x816` (`~16:10`) editorial 35mm JPEGs in `backend/seed/assets/covers/` uploaded to Cloudinary (`blog-covers/folio-editorial/`) |
| **Comments & Replies** | 226 | 163 top-level comments + 63 threaded replies (including author replies) across all 50 essays |
| **Likes** | ~666 | Deduplicated essay likes (280) and comment likes (386) from valid demo users |

### Theme Distribution (50 Essays)
- **Personal reflections and life:** 10 essays (`#01`–`#10`)
- **Culture, society and modern life:** 10 essays (`#11`–`#20`)
- **Travel and places:** 8 essays (`#21`–`#28`)
- **Cinema, music and literature:** 8 essays (`#29`–`#36`)
- **Philosophy and psychology:** 7 essays (`#37`–`#43`)
- **Lifestyle, creativity and work:** 7 essays (`#44`–`#50`)

---

## Prerequisites & Required Environment Variables

Ensure `backend/.env` contains valid development credentials (never commit `backend/.env`):

```env
MONGO_URI=mongodb://127.0.0.1:27017/folio
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

| Script | `MONGO_URI` | `CLOUDINARY_*` | Writes to MongoDB | Uploads to Cloudinary |
| --- | --- | --- | --- | --- |
| `npm run seed:replace-covers -- --validate-only` | No | No | No | No |
| `npm run seed:prepare-images` | No | No | No | No |
| `npm run seed:prepare-images -- --upload` | No | Yes | No | Yes |
| `npm run seed:verify-covers` | No (mocked) | No (mocked) | No | No |
| `npm run seed:replace-covers` | Yes | Yes | Only `coverImageURL` & `coverImagePublicId` on the 50 seeded essays | Yes (`blog-covers/folio-editorial/`) |
| `npm run seed` | Yes | Yes | Full demo users, essays, comments | Yes (`blog-covers/folio-editorial/`) |

Both `seed.js` and `replaceCovers.js` verify `MONGO_URI` and Cloudinary connectivity (`cloudinary.api.ping()`) before mutating MongoDB, and **never** persist local filesystem paths, base64 strings, or placeholder URLs.

---

## Validating All 50 Cover Assets

Validate all 50 local editorial photographs (`backend/seed/assets/covers/folio-editorial-01.jpg` .. `50.jpg`) against `backend/seed/data/coverMapping.js` without requiring database or Cloudinary credentials:

```bash
cd backend
npm run seed:replace-covers -- --validate-only
# or:
npm run seed:prepare-images
```

Validation checks implemented in `backend/seed/utils/imageValidator.js`:
1. Every mapped essay (`1`–`50`) has a matching file present on disk and a unique `cloudinaryPublicId`.
2. Every file passes JPEG/PNG/WebP header parsing, minimum dimensions (`>= 960x540`), editorial landscape aspect ratio (`1.35` to `1.85`), and safe byte bounds (`20 KB` to `10 MB`).
3. Every asset produces a unique SHA-256 digest (`50/50` distinct photographs).

To run the mocked MongoDB + Cloudinary verification suite covering replacement, idempotency, recovery, isolation, and guardrails:

```bash
cd backend
npm run seed:verify-covers
```

Optional: pre-upload missing assets directly to Cloudinary (`blog-covers/folio-editorial/folio-seed-essay-01` .. `50`) without touching MongoDB:

```bash
cd backend
npm run seed:prepare-images -- --upload
```

---

## Replacing Seeded Essay Covers (`npm run seed:replace-covers`)

> **Important Warning — Cover Replacement Does NOT Run the Full Seed**
> `npm run seed:replace-covers` (`backend/seed/replaceCovers.js`) updates **only** `coverImageURL` and `coverImagePublicId` on existing deterministic seeded `Blog` documents (`67f020000000000000000001`..`67f020000000000000000032`).
> It does **not** run `seed.js`, never drops or recreates the database, never inserts missing essays, never deletes data, and never modifies users, non-seed essays, essay titles/bodies/authors, comments, likes, or `createdAt`/`updatedAt` timestamps.

Run from the `backend/` directory:

```bash
cd backend
npm run seed:replace-covers
```

### Replacement Safety Checks, Idempotency & Recovery Behavior

1. **Upfront Local Asset Validation:** All 50 mapped files are validated locally before checking Cloudinary or opening a MongoDB connection. Any missing or corrupt file aborts immediately with zero external side effects.
2. **Production Environment Refusal:** Immediately aborts with a non-zero exit code if `NODE_ENV=production`.
3. **Scoped Deterministic Updates Only:** Queries and updates strictly match `{ _id: entry.blogId }` across the 50 deterministic seed IDs—never via collection-wide filters or upserts. Missing seeded essays in MongoDB are logged as warnings and safely skipped.
4. **Field & Timestamp Isolation:** Executes `Blog.updateOne({ _id }, { $set: { coverImageURL, coverImagePublicId } }, { timestamps: false })`, preventing Mongoose from modifying `updatedAt` or touching titles, bodies, authors, likes, or comments. Non-seed user posts remain completely untouched.
5. **Idempotent Three-Tier Resolution & Crash Recovery:**
   - **Step A (`already-current` / `reusedDb`):** If the essay already stores `cloudinaryPublicId === "blog-covers/folio-editorial/folio-seed-essay-XX"` and a valid `https://...cloudinary.com/...` URL, it skips both Cloudinary and MongoDB writes. Re-running `npm run seed:replace-covers` on an updated database performs zero uploads and zero database writes.
   - **Step B (`reused-cloudinary`):** If the DB still holds a legacy cover URL/public ID while Cloudinary already contains `blog-covers/folio-editorial/folio-seed-essay-XX`, it reuses the existing remote resource (`overwrite: false`) without re-uploading.
   - **Step C (`uploaded`):** Otherwise it streams the verified local JPEG to `blog-covers/folio-editorial/folio-seed-essay-XX` (`overwrite: false`, `unique_filename: false`) and updates MongoDB. If interrupted mid-run by a transient network or DB error, completed items remain safe and simply re-running `npm run seed:replace-covers` resumes cleanly from where it stopped.
6. **Clean Connection Cleanup & Secret Hygiene:** Always disconnects Mongoose inside `finally` and never logs `MONGO_URI`, API keys, secrets, or credentials.

---

## Full Seeding (Fresh Development Database)

For a brand-new development database that has not yet been seeded, run from `backend/`:

```bash
cd backend
npm run seed
```

Full seeding (`backend/seed/seed.js`) also uses deterministic IDs (`67f010...`, `67f020...`, `67f030...`) inserted exclusively via `$setOnInsert` (`upsert: true, timestamps: false`) and uploads the same 50 editorial covers under `blog-covers/folio-editorial/`.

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

## Validation Report

See [`COVER_VALIDATION_REPORT.md`](./COVER_VALIDATION_REPORT.md) for the complete 50-essay mapping, SHA-256 checksums, byte/dimension audit, and verification test results.
