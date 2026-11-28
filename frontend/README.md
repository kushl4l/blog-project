# Folio Frontend — React + Vite + Tailwind CSS

Editorial blogging platform frontend built to integrate cleanly with the existing Express + MongoDB + Cloudinary backend without modifying backend contracts.

---

## Tech Stack

- **React 19** + **Vite 8**
- **Tailwind CSS v4** (`@tailwindcss/vite` with custom `@theme` tokens in `src/index.css`)
- **React Router DOM v7**
- **Axios** (centralized instance with `withCredentials: true`)
- **React Context API** (`AuthContext`, `ToastContext`)

---

## Independent Setup & Running Locally

The frontend runs independently from `backend/`:

```bash
cd frontend
cp .env.example .env   # optional — defaults already target /api -> http://localhost:8000
npm install
npm run dev
```

Make sure your backend is running separately in `backend/`:

```bash
cd backend
npm run dev
```

Open `http://localhost:5173`.

---

## Architecture & Learning Notes

### 1. Cookie-Based Authentication & Session Hydration (Milestone 1)
- The backend signs a JWT inside an **HTTP-only cookie** named `token` on `POST /user/login`. Browser JavaScript cannot read HTTP-only cookies via `document.cookie` (protecting against XSS).
- **Why we hydrate with `GET /user/me`**:
  - `POST /user/login` returns `{ message, user: { fullName, email, role } }` (omitting `_id`).
  - `POST /user/signup` creates the user account (`200`), but neither sets a cookie nor returns `_id`.
  - Therefore, `AuthContext` runs `GET /user/me` on app mount, right after `login()`, and after `signup()` (chaining `signup -> login -> getMe`) so React state always receives the authoritative `user._id` needed for blog/comment ownership and like toggles.

### 2. Why Vite Proxies `/api` to the Backend
- `backend/app.js` has no `cors()` middleware configured.
- In `vite.config.js`, requests to `/api/*` are proxied same-origin to `http://localhost:8000/*`. This lets the browser attach HTTP-only cookies on every request without CORS failures and without modifying the backend.

### 3. Protected Routes & Unauthenticated Experience
- All `/blog/*` and `/comment/*` endpoints use `authMiddleware`.
- `ProtectedRoute` waits for `AuthContext` hydration (`loading` state) and redirects unauthenticated visitors to `/login` before any blog page renders or fires API requests.

### 4. Editorial Feed, Search, Author Filtering & Reader (Milestone 2)
- **`src/api/blog.api.js`** integrates `GET /blog` (supporting `page`, `limit`, `search`, and `author`) and `GET /blog/:id`.
- **URL-Synced Query State (`useSearchParams`)**: `HomePage` stores `page`, `limit`, `search`, and `author` directly in URL search params, making links shareable and preserving state across browser reloads and Back/Forward navigation.
- **Debounced & Regex-Safe Search**: `useDebounce` delays search requests by 350ms while typing, and `escapeSearchRegex` escapes RegExp metacharacters so literal symbols like `C++` or `(draft)` do not crash MongoDB's `$regex` query.
- **Sanitized Author Data**: Every blog returned by `GET /blog` and `GET /blog/:id` passes through `sanitizeBlog` (`src/utils/sanitize.js`) so password hashes exposed by `GET /blog` are immediately stripped and never stored in React state.

### 5. Create, Edit, Delete & My Essays (Milestone 3)
- **Multipart Image Uploads (`FormData`)**: `CreateBlogPage` (`POST /blog/create`) and `EditBlogPage` (`PUT /blog/:id`) share `BlogForm.jsx`, appending `title`, `body`, and optional `coverImage` (exact Multer field name) to a `FormData` payload.
- **Client-Side Format Validation & Preview**: Matches `backend/middlewares/upload.middleware.js` (`jpg`, `jpeg`, `png`, `webp`) and generates instant previews via `URL.createObjectURL` with cleanup (`URL.revokeObjectURL`).
- **Preserving Existing Cover Artwork**: On `PUT /blog/:id`, omitting `coverImage` from `FormData` tells the backend to preserve the existing Cloudinary asset automatically.
- **Ownership & Confirmation Guards**: `EditBlogPage` verifies `blog.createdBy._id === user._id` before rendering the editor, and `BlogDetailPage` / `MyBlogsPage` require confirmation through `ConfirmModal` before calling `DELETE /blog/:id`.
- **My Essays Sorting**: Because `GET /blog/my-blogs` returns essays without sorting, `getMyBlogsRequest` sorts them newest-first (`createdAt` descending) before returning to state.

### 6. Likes, Nested Comments & Activity (Milestone 4)
- **Optimistic Likes (`LikeButton.jsx`)**: Both essay cards/reader (`POST /blog/:id/like`) and comments (`POST /comment/:commentId/like`) update likes optimistically with rollback on failure and per-item pending locks to prevent duplicate requests.
- **Preserving Populated Authors on Mutations**: Because `toggleBlogLike`, `toggleCommentLike`, `createComment`, and `updateComment` return unpopulated `createdBy` IDs, `BlogDetailPage` and `CommentSection` preserve populated author details or hydrate from `AuthContext`.
- **Nested Reply Tree (`src/utils/commentTree.js`)**: Converts the flat `GET /comment/:blogId` array into a multi-level comment tree using `parentComment` (newest-first root comments, chronological replies), handles missing/orphaned parent comments safely, and caps indentation cleanly so deep threads stay readable on mobile.
- **Account Activity (`/activity` — `ActivityPage.jsx`)**: Displays member details, links to My Essays, and recent comments from `GET /comment/my-comments`, gracefully handling deleted parent essays (`comment.blog === null`).

### 7. View Who Liked Essays & Comments (Milestone 4.1)
- **Read-Only Likers Endpoints (`GET /blog/:id/likes`, `GET /comment/:commentId/likes`)**: Authenticated endpoints validate MongoDB ObjectIds (`400` on invalid IDs, `404` when missing), populate only safe user fields (`fullName`, `email`), filter out deleted user references gracefully, and never expose password hashes or tokens.
- **Split-Action `LikeButton.jsx` & Portal `LikersModal.jsx`**: Clicking the heart icon toggles like/unlike, while clicking the numeric like count opens a viewport-centered, `document.body`-portaled modal (`LikersModal`) showing who appreciated the essay or liked the comment with loading, error/retry, empty, and scrollable long-list states.

### 8. Required Backend Security & Production Notes
> **Flagged for Pre-Deployment Backend Fix (Backend left untouched per project rules):**
1. **`GET /blog` exposes author `password` hashes**: `Blog.find().populate("createdBy")` omits `.select("-password")`. The frontend immediately strips unsafe fields in `src/utils/sanitize.js` (`sanitizeUser`), never displaying or storing `password`, but `.populate("createdBy", "fullName email role")` should be added on the backend before production deployment.
2. **Expired/invalid JWT returns `500` instead of `401`**: `authMiddleware` catches `jwt.verify()` errors in a generic `catch` block returning `500`. Returning `401` for `JsonWebTokenError` / `TokenExpiredError` is recommended before deployment.
3. **`DELETE /blog/:id` leaves orphaned comments**: Deleting a blog removes the `Blog` document and Cloudinary image, but leaves `Comment` documents referencing that blog. `GET /comment/my-comments` therefore returns `blog: null` for those comments (handled safely in `ActivityPage.jsx`).
4. **Production Deployment CORS / Cookie Origin**: Host frontend and backend behind a single origin reverse proxy (e.g., `/api` rewrite), or configure `cors({ origin, credentials: true })` and `sameSite: "none", secure: true` if deployed across separate domains.
