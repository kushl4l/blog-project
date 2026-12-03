# Folio Editorial Cover Validation Report

## Executive Summary

- **Asset Set:** 50 bespoke 35mm editorial photographs (`backend/seed/assets/covers/folio-editorial-01.jpg` – `50.jpg`)
- **Cloudinary Target Namespace:** `blog-covers/folio-editorial/folio-seed-essay-01` – `50`
- **Format & Resolution:** 50/50 readable JPEGs at `1312x816` (`1.608` aspect ratio, ~16:10 landscape matching `BlogCard` `aspect-[16/10]` and `BlogDetailPage` hero containers)
- **File Size Range:** `142,940` bytes (`140 KB`) to `404,744` bytes (`395 KB`)
- **Uniqueness:** `50/50` distinct SHA-256 digests (`0` duplicates, `0` missing mapped files, `0` unexpected files)
- **Visual Review:** All 50 photographs inspected individually for subject accuracy, natural lighting, continuous single-frame composition (no collages, split seams, text, logos, or watermarks)

---

## Automated Checks Executed

| Check | Command | Scope & Outcome |
| --- | --- | --- |
| Local Cover Validation CLI | `cd backend && npm run seed:replace-covers -- --validate-only` | **Passed** — `50/50` distinct editorial images verified (`issues: []`) |
| Cover Preparation Validator | `cd backend && npm run seed:prepare-images` | **Passed** — `50/50` verified, `50` unique SHA-256 hashes |
| Mocked DB & Cloudinary Verification Suite | `cd backend && npm run seed:verify-covers` | **Passed (`9/9` tests, `0` failures)** via `node --test seed/tests/replaceCovers.test.js` |

### Scenarios Verified by `seed/tests/replaceCovers.test.js`

1. **Full 50-Essay Cover Replacement (Mocked MongoDB + Mocked Cloudinary):** Verified all 50 seeded `Blog` records receive valid `https://res.cloudinary.com/.../blog-covers/folio-editorial/folio-seed-essay-XX.jpg` URLs and full JPEG byte buffers (`overwrite: false`, `unique_filename: false`).
2. **Strict Re-Run Idempotency:** Second invocation performs `0` Cloudinary uploads and `0` `Blog.updateOne` calls (`alreadyCurrent: 50`, `reusedDb: 50`).
3. **Existing Cloudinary Asset Reuse:** When Cloudinary already holds `blog-covers/folio-editorial/folio-seed-essay-XX` while MongoDB holds legacy URLs, `replaceCovers` reuses remote assets (`reusedCloudinary: 50`) without duplicate uploads.
4. **Missing Local Asset Guardrail:** Upfront validation aborts before `cloudinary.api.ping()` or `connect()` whenever a mapped file is absent; `ensureEditorialCoverImage` also guards missing files mid-run.
5. **Partial Upload & Mid-Run DB Failure Recovery:** Verified clean resume after simulated Cloudinary 503 failure at essay #27 and simulated DB write failure at essay #28 (`reusedDb: 27`, `reusedCloudinary: 1`, `uploaded: 22`, zero duplicates, clean Mongoose disconnect in `finally`).
6. **Missing Seeded Essays Skipped Safely:** When 5 seeded essays are absent from MongoDB, those IDs log warnings and skip cleanly (`missingInDb: 5`, `updated: 45`) with zero upserts.
7. **Non-Seed Essay Isolation:** Organic non-seed essays (both custom-covered and empty-cover posts) remain byte-for-byte untouched.
8. **Users, Comments, Likes & Timestamps Untouched:** All 21 test users, all 226 threaded comments and comment likes, plus essay `title`, `body`, `createdBy`, `likes`, `createdAt`, and `updatedAt` remain unchanged.
9. **Production Guard (`NODE_ENV=production`):** Both programmatic `replaceSeededCovers()` and CLI `node seed/replaceCovers.js` exit non-zero before touching Cloudinary or MongoDB.
10. **Strict `$set` & `{ timestamps: false }` Compilation Check:** Verified directly against real Mongoose 9 `Blog` schema and `_setTimestampsOnUpdate` middleware that `{ timestamps: false }` prevents automatic `updatedAt` injection while updating strictly `{ coverImageURL, coverImagePublicId }`.
11. **Missing Credential Guards:** Verified missing `CLOUDINARY_API_SECRET` or `MONGO_URI` aborts cleanly with actionable diagnostic messages before DB mutations.

### Sandbox Environment Limitation
Live execution against a production/staging MongoDB database or live Cloudinary account was **not** performed in this sandbox because `backend/.env` is absent and outbound internet access to MongoDB Atlas / `api.cloudinary.com` is intentionally restricted. Run `cd backend && npm run seed:replace-covers` in an environment configured with valid `MONGO_URI` and `CLOUDINARY_*` credentials to apply the replacement live.

---

## Complete 50-Essay Asset Mapping

| # | Deterministic `_id` | Theme | Essay Title | File (`1312x816` JPEG) | Bytes | SHA-256 Prefix |
| --- | --- | --- | --- | --- | --- | --- |
| 01 | `67f020000000000000000001` | Personal reflections and life | The Quiet Architecture of Ordinary Days | `folio-editorial-01.jpg` | 172,904 | `298087d356893017` |
| 02 | `67f020000000000000000002` | Personal reflections and life | When Friendships Outgrow Their Shared Seasons | `folio-editorial-02.jpg` | 222,900 | `2bd423a74f917355` |
| 03 | `67f020000000000000000003` | Personal reflections and life | Solitude Without Loneliness | `folio-editorial-03.jpg` | 149,438 | `e7b0020f60813eb7` |
| 04 | `67f020000000000000000004` | Personal reflections and life | What We Keep in Kitchen Drawers | `folio-editorial-04.jpg` | 265,147 | `919e8327e3bcbc15` |
| 05 | `67f020000000000000000005` | Personal reflections and life | The Art of Finishing What You Started Years Ago | `folio-editorial-05.jpg` | 254,539 | `bd35ec8f9892e7df` |
| 06 | `67f020000000000000000006` | Personal reflections and life | Nostalgia as an Unreliable Cartographer | `folio-editorial-06.jpg` | 404,744 | `785b5cb99520a694` |
| 07 | `67f020000000000000000007` | Personal reflections and life | Learning a Parent's Voice After Moving Away | `folio-editorial-07.jpg` | 236,263 | `1ff1826def8b608a` |
| 08 | `67f020000000000000000008` | Personal reflections and life | Why Long Conversations Need Nowhere to Go | `folio-editorial-08.jpg` | 164,705 | `2c60032175f1527c` |
| 09 | `67f020000000000000000009` | Personal reflections and life | Packing Light After Years of Over-Preparing | `folio-editorial-09.jpg` | 314,413 | `38ddb3b862a3364c` |
| 10 | `67f02000000000000000000a` | Personal reflections and life | Winter Mornings and Small Promises Kept | `folio-editorial-10.jpg` | 178,657 | `61a95242b92a5a04` |
| 11 | `67f02000000000000000000b` | Culture, society and modern life | The Slow Disappearance of Unplanned Third Places | `folio-editorial-11.jpg` | 250,671 | `8499e9194f9ed679` |
| 12 | `67f02000000000000000000c` | Culture, society and modern life | Living Inside an Infinite Archive, Missing the Moment | `folio-editorial-12.jpg` | 250,171 | `9c7e2e69164f018c` |
| 13 | `67f02000000000000000000d` | Culture, society and modern life | Changing Skylines and the Ghosts of Old Neighborhoods | `folio-editorial-13.jpg` | 301,673 | `cad85d86f164282b` |
| 14 | `67f02000000000000000000e` | Culture, society and modern life | Why Everything Now Sounds Like a Personal Brand | `folio-editorial-14.jpg` | 348,762 | `94b8d821b28e31a5` |
| 15 | `67f02000000000000000000f` | Culture, society and modern life | The Lost Courtesy of Unhurried Correspondence | `folio-editorial-15.jpg` | 174,875 | `2f750d2910eae0de` |
| 16 | `67f020000000000000000010` | Culture, society and modern life | Convenience and the Quiet Erosion of Competence | `folio-editorial-16.jpg` | 322,626 | `5f678abd621bf605` |
| 17 | `67f020000000000000000011` | Culture, society and modern life | Algorithmic Taste and the Joy of Weird Recommendations | `folio-editorial-17.jpg` | 285,338 | `4697d0aa8a00de75` |
| 18 | `67f020000000000000000012` | Culture, society and modern life | What Public Libraries Quietly Prove About Us | `folio-editorial-18.jpg` | 299,753 | `79d9ad57958ab2b6` |
| 19 | `67f020000000000000000013` | Culture, society and modern life | The Fragility of Perpetual Outrage | `folio-editorial-19.jpg` | 275,521 | `4330f0b9d503adc8` |
| 20 | `67f020000000000000000014` | Culture, society and modern life | Why Slow Craft Still Matters in an Instant Economy | `folio-editorial-20.jpg` | 246,375 | `38817266febd08d3` |
| 21 | `67f020000000000000000015` | Travel and places | The Unhurried Logic of Travelling Alone | `folio-editorial-21.jpg` | 266,824 | `10a513601e4b270f` |
| 22 | `67f020000000000000000016` | Travel and places | Night Trains and the Geography Between Cities | `folio-editorial-22.jpg` | 142,940 | `7918752495317bf2` |
| 23 | `67f020000000000000000017` | Travel and places | Harbor Towns in the Off-Season | `folio-editorial-23.jpg` | 224,683 | `6e3887ab4a9baa63` |
| 24 | `67f020000000000000000018` | Travel and places | Walking Without a Pin on the Map | `folio-editorial-24.jpg` | 356,946 | `3ea1e118b0317e00` |
| 25 | `67f020000000000000000019` | Travel and places | What Small Railway Stations Remember | `folio-editorial-25.jpg` | 319,184 | `2b717cf4eecfae09` |
| 26 | `67f02000000000000000001a` | Travel and places | Morning Markets Before the Crowds Wake | `folio-editorial-26.jpg` | 277,460 | `51bd4586a176cdbc` |
| 27 | `67f02000000000000000001b` | Travel and places | Missed Connections and Unexpected Detours | `folio-editorial-27.jpg` | 288,893 | `d7c2ad9cb0cd46b8` |
| 28 | `67f02000000000000000001c` | Travel and places | Coming Home With Foreign Eyes | `folio-editorial-28.jpg` | 336,137 | `5cd2f18ce5531842` |
| 29 | `67f02000000000000000001d` | Cinema, music and literature | Why Quiet Movies Stay With Us Longer Than Loud Ones | `folio-editorial-29.jpg` | 188,025 | `c1d1293b5c89ddc9` |
| 30 | `67f02000000000000000001e` | Cinema, music and literature | Re-Reading a Favorite Novel Ten Years Later | `folio-editorial-30.jpg` | 152,923 | `502fbd892847eb7b` |
| 31 | `67f02000000000000000001f` | Cinema, music and literature | The Comfort of Hearing an Album From Track One to the End | `folio-editorial-31.jpg` | 215,262 | `a5e664c5e97d2a9a` |
| 32 | `67f020000000000000000020` | Cinema, music and literature | Why Minor Characters Often Steal the Whole Story | `folio-editorial-32.jpg` | 256,474 | `14a04df630e1d07c` |
| 33 | `67f020000000000000000021` | Cinema, music and literature | The Unmatched Thrill of Unfamiliar Movie Theaters | `folio-editorial-33.jpg` | 223,061 | `dd028ac0b0927939` |
| 34 | `67f020000000000000000022` | Cinema, music and literature | Essays as Thinking Aloud With Gentle Discipline | `folio-editorial-34.jpg` | 175,505 | `0a35bf66411d8974` |
| 35 | `67f020000000000000000023` | Cinema, music and literature | Liner Notes, Lyrics Booklets, and What Streaming Left Behind | `folio-editorial-35.jpg` | 277,488 | `b466a82e736dca0c` |
| 36 | `67f020000000000000000024` | Cinema, music and literature | How Fiction Trains Us in Uncommon Patience | `folio-editorial-36.jpg` | 206,696 | `c39b393f7e1786d2` |
| 37 | `67f020000000000000000025` | Philosophy and psychology | The Difference Between Solitude and Loneliness | `folio-editorial-37.jpg` | 384,785 | `6540bd6b14f49abf` |
| 38 | `67f020000000000000000026` | Philosophy and psychology | Why We Procrastinate on the Work We Most Want to Do | `folio-editorial-38.jpg` | 205,094 | `21c845c09e535979` |
| 39 | `67f020000000000000000027` | Philosophy and psychology | The Hidden Architecture of Small Habits | `folio-editorial-39.jpg` | 143,204 | `41a8c37c4502cd8d` |
| 40 | `67f020000000000000000028` | Philosophy and psychology | Living With Unanswered Questions | `folio-editorial-40.jpg` | 335,246 | `fab7d04340427492` |
| 41 | `67f020000000000000000029` | Philosophy and psychology | The Gentle Relief of Not Having an Opinion on Everything | `folio-editorial-41.jpg` | 221,782 | `46dce7e63d6a87cc` |
| 42 | `67f02000000000000000002a` | Philosophy and psychology | Comparison, Envy, and the Narrow Frame of Someone Else's Life | `folio-editorial-42.jpg` | 235,634 | `13455ba0c3af018e` |
| 43 | `67f02000000000000000002b` | Philosophy and psychology | Learning to Trust Gradual Change | `folio-editorial-43.jpg` | 168,646 | `f71b1f447bf3eebd` |
| 44 | `67f02000000000000000002c` | Lifestyle, creativity and work | Keeping a Sketchbook No One Else Will See | `folio-editorial-44.jpg` | 260,962 | `9bbfb6085a64973f` |
| 45 | `67f02000000000000000002d` | Lifestyle, creativity and work | The Unsung Dignity of Maintenance Work | `folio-editorial-45.jpg` | 173,226 | `9177041bbe0c9200` |
| 46 | `67f02000000000000000002e` | Lifestyle, creativity and work | Designing Mornings That Do Not Start With Panic | `folio-editorial-46.jpg` | 184,628 | `dce54ef24962351f` |
| 47 | `67f02000000000000000002f` | Lifestyle, creativity and work | Why Creative Breakthroughs Often Happen Away From the Desk | `folio-editorial-47.jpg` | 403,091 | `bb7c606e8a092d91` |
| 48 | `67f020000000000000000030` | Lifestyle, creativity and work | Separating Identity From Output | `folio-editorial-48.jpg` | 228,457 | `aa49efb1e2810350` |
| 49 | `67f020000000000000000031` | Lifestyle, creativity and work | The Quiet Pleasure of Cooking for One | `folio-editorial-49.jpg` | 177,419 | `550a20dae73ed0d8` |
| 50 | `67f020000000000000000032` | Lifestyle, creativity and work | Ending the Workday With a Clear Doorway | `folio-editorial-50.jpg` | 144,219 | `e509e14281af7b6c` |
