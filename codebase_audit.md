# 📋 Codebase Audit Report — `course_platform` (Sillix Academy)

> **Date**: 2026-06-28 | **Auditor**: Senior Engineer (Antigravity)
> **Project**: `f:\شغل ان شاء الله\احلام\course_platform`

---

## 1. 🏗️ Project Overview

**What it does**: A backend REST API for an online course platform ("Sillix Academy") where students can browse and enroll in courses, and an admin can manage course content organized in a strict hierarchy: Course → Level → Month → Session → Content.

**Tech Stack**:

| Layer | Technology |
|---|---|
| Runtime | Node.js (ES Modules, `"type": "module"`) |
| Web Framework | Express.js v5.1.0 |
| Database | MongoDB via Mongoose v8.17.0 |
| Auth | JWT (access + refresh token pattern), bcryptjs |
| Validation | Joi v18 |
| File Upload | Multer v2.0.2 |
| Email | Nodemailer v7.0.5 (Gmail SMTP) |
| Rate Limiting | express-rate-limit v8.0.1 |
| Sanitization | isomorphic-dompurify v2.26.0 |
| Config | dotenv v17.2.1 |

---

### Project Structure

```
course_platform/
├── .env                         # Environment variables (secrets!)
├── index.js                     # App entry point — wires all routers
├── package.json                 # Deps; ESM mode; no test script
├── database/
│   ├── dbConnection.js          # Mongoose connect() wrapper
│   └── models/
│       ├── user.model.js        # User accounts (admin/student)
│       ├── course.model.js      # Top-level course entity
│       ├── level.model.js       # Level within a course
│       ├── month.model.js       # Month within a level
│       ├── session.model.js     # Session within a month
│       ├── content.model.js     # Rich content item (video/pdf/quiz/etc)
│       ├── enrollment.model.js  # Student-course enrollment + payment
│       ├── contentProgress.model.js # Per-student content completion
│       ├── notification.model.js    # In-app notification
│       ├── review.model.js          # Course rating & review
│       ├── systemSetting.model.js   # Key-value admin config store
│       └── index.js                 # Re-exports all models
└── src/
    ├── email/
    │   ├── nodemailer.js        # Email sending function (Gmail transport)
    │   └── html.js              # HTML email template builder
    ├── middlewares/
    │   ├── auth.js              # protect (student) + adminOnly guards
    │   ├── checkEnrollment.js   # Verifies active enrollment via courseId param
    │   ├── globalErrorHandlling.js  # Central error handler (typo in filename)
    │   ├── reteLimit.js         # Login rate limiter (8 req / 15 min)
    │   ├── upload.js            # Multer config (images only → /uploads)
    │   └── validation.js        # Joi schema runner (body/params/query)
    ├── modules/
    │   ├── user/
    │   │   ├── user.controller.js   # register, login, logout, refresh, CRUD
    │   │   ├── user.routes.js
    │   │   └── user.validation.js
    │   ├── course/
    │   │   ├── course.controller.js # CRUD + category/id lookups
    │   │   ├── course.routes.js
    │   │   └── course.validation.js
    │   ├── levels/
    │   │   ├── level.controller.js  # CRUD + auto-generates months & sessions
    │   │   ├── level.routes.js
    │   │   └── level.validation.js
    │   ├── months/
    │   │   ├── month.controller.js  # Update/delete/query; create is locked
    │   │   ├── month.routes.js
    │   │   └── month.validation.js
    │   ├── session/
    │   │   ├── session.controller.js # Update/delete/query; create is locked
    │   │   ├── session.routes.js
    │   │   └── session.validation.js
    │   ├── content/
    │   │   ├── content.controller.js # Full CRUD + search + session-filtered view
    │   │   ├── content.routes.js
    │   │   └── content.validation.js
    │   └── enrollmen/              # ⚠️ Typo in folder name (missing 't')
    │       ├── enrollment.controller.js   # Active version
    │       ├── enrollment.routes.js       # Active version
    │       ├── enrollment.validation.js   # Active version
    │       ├── enrollmen.controller.js    # ⚠️ Old/duplicate file
    │       ├── enrollmen.routes.js        # ⚠️ Old/duplicate file (0 bytes)
    │       └── enrollmen.validation.js    # ⚠️ Old/duplicate file (0 bytes)
    ├── services/
    │   └── schedule-generator.js  # Larger/older version of schedule generator (unused)
    └── utils/
        ├── appError.js            # Custom AppError class
        ├── catchAsyncError.js     # Async error wrapper
        ├── cookies.js             # setRefreshTokenCookie helper
        ├── scheduleGenerator.js   # Active schedule generator (used by level.controller)
        └── tokenGeneration.js     # signAccess / signRefresh / signEmail
```

---

## 2. 🧱 Architecture

**Pattern**: **Modular Monolith** — follows a layered architecture inside a single Express app:
- **Routes layer** — defines paths and middleware chains
- **Controller layer** — business logic handlers
- **Model layer** — Mongoose schemas (data access)
- **Middleware layer** — cross-cutting concerns (auth, validation, upload)
- **Utils layer** — pure helper functions

```
HTTP Request
     │
     ▼
 index.js (Express app, CORS, cookieParser, JSON body)
     │
     ├─ /api/v1/user      → userRouter   → protect/adminOnly → user.controller
     ├─ /api/v1/course    → courseRouter → protect/adminOnly → course.controller
     ├─ /api/v1/level     → levelRouter  → adminOnly/checkEnrollment → level.controller
     ├─ /api/v1/month     → monthRouter  → adminOnly/checkEnrollment → month.controller
     ├─ /api/v1/session   → sessionRouter→ adminOnly/checkEnrollment → session.controller
     ├─ /api/v1/content   → contentRouter→ adminOnly → content.controller
     └─ /api/v1/enrollments → enrollmenRouter → protect/adminOnly → enrollment.controller
                                                         │
     ┌──────────────────────────────────────────────────┘
     ▼
  Mongoose Models (MongoDB: Sillix_Academy)
     │
     ├── User, Course, Level, Month, Session
     ├── Content, ContentProgress (no controller yet)
     ├── Enrollment
     └── Review, Notification, SystemSetting (schema only, no routes)

  Middleware Chain:
  protect → reads Bearer token → attaches req.user
  adminOnly → re-verifies token + checks role === 'admin'
  checkEnrollment → checks active Enrollment record by courseId param
```

**Key Architectural Note**: Creating a Level auto-generates its Months and Sessions via `generateMonthsAndSessions()`. Months and Sessions cannot be created manually — their `createMonth`/`createSession` endpoints immediately return 403.

---

## 3. ✅ Features Inventory

### Fully Implemented ✅
- **User Registration** with email, hashed password (bcrypt, cost 12), roles
- **Email Verification** via JWT-based token sent in email link
- **JWT Auth**: Access token (15 min) + Refresh token (7 days, httpOnly cookie)
- **Login / Logout / Refresh** with token rotation
- **User CRUD** (self-update, admin delete, getMe, getAllUsers)
- **Course CRUD** (admin only) with DOMPurify sanitization
- **Course listing**: all courses, by category, by ID
- **Level CRUD** (admin) with automatic cascading Month+Session generation
- **Month management**: update/delete/query by level or course
- **Session management**: update/delete/query by month/level/course/ID
- **Content CRUD** (admin): supports video, pdf, audio, link, text, quiz, assignment types
- **Content search** (full-text with regex fallback)
- **Timed content release**: `getSessionContentIfAvailable` — blocks access until `scheduledDate`
- **Enrollment request flow**: student requests → admin approves/rejects
- **Enrollment update/cancel** by student (pending-only)
- **Admin enrollment queries**: all pending, by course
- **File upload** (Multer) for payment screenshots
- **Enrollment check middleware** (`checkEnrollment`)
- **Rate limiting** on login endpoint (8 req / 15 min / IP)
- **Global error handler** with stack trace in dev mode
- **Input validation** with Joi across all major endpoints

### Partially Implemented ⚠️
- **Email Verification**: The `verify` endpoint has a **bug** — `findOneAndUpdate(email, ...)` instead of `findOneAndUpdate({email}, ...)` so it will never update. Login already requires `emailVerified === true`, meaning newly registered users can **never log in** without a manual DB fix.
- **Content Progress tracking**: `ContentProgress` model is fully designed but has **zero routes or controllers** — progress is never read or written.
- **Certificate issuance**: Field exists in `enrollment.certificate` but no logic generates or issues certificates.
- **Payment processing**: Enrollment has full payment fields but only stores a screenshot URL — no real payment gateway.
- **`enrollmentCount` on Course**: No code increments `course.enrollmentCount` when an enrollment is approved.
- **`meta.levelsCount` / `meta.totalDurationMonths` on Course**: Never updated.
- **`meta.monthsCount` on Level**: Never updated.
- **`progressSummary` on Enrollment**: Stored fields (`completedSessionsCount`, `overallProgress`) are never updated.

### Planned but Not Started 🔲
- **Reviews/Ratings**: `review.model.js` is fully defined with approve workflow and unique-per-student constraint. `course.rating.average` is maintained as a field. **No routes or controllers exist.**
- **Notifications**: `notification.model.js` is fully defined with 6 notification types. **No routes, controllers, or dispatch logic exists.**
- **System Settings**: `systemSetting.model.js` is defined. **No routes or controllers exist.**
- **Bulk content reorder**: Commented-out `updateContentOrder` function in `content.controller.js` (lines 279–299).
- **Student content view**: Commented-out `getSessionContentForStudent` (lines 85–102) — never wired to a route.
- **`isAutoGenerated` flag**: Commented out in both `month.model.js` (line 15) and `session.model.js` (line 16).

---

## 4. 🗄️ Database & Models

### `User`
| Field | Type | Notes |
|---|---|---|
| `name` | String | required |
| `email` | String | required, unique, indexed |
| `password` | String | bcrypt hash |
| `role` | String | `'admin'` or `'student'` (default) |
| `profilePicture` | String | URL |
| `phone` | String | optional |
| `dateOfBirth` | Date | optional |
| `isActive` | Boolean | soft-delete flag |
| `emailVerified` | Boolean | gates login access |
| `passwordResetToken` | String | for future reset flow |
| `passwordResetExpires` | Date | for future reset flow |
| `lastLogin` | Date | never written to |
| `refreshToken` | String | rotating refresh token |

### `Course`
| Field | Type | Notes |
|---|---|---|
| `title`, `slug` | String | slug unique + lowercase |
| `description`, `thumbnail`, `category`, `difficulty` | String/String | difficulty: beginner/intermediate/advanced |
| `price`, `currency` | Number/String | currency defaults to `'EGY'` (likely typo for `'EGP'`) |
| `isActive` | Boolean | |
| `instructor` | SubDoc | `{id, name, bio, picture}` |
| `prerequisites`, `learningOutcomes`, `tags` | [String] | |
| `enrollmentCount`, `rating` | Number/SubDoc | never auto-updated |
| `createdBy` | ObjectId → User | |
| `startDate`, `endDate`, `allowedDays` | Date/[Number] | drives schedule generation |
| `meta.levelsCount`, `meta.totalDurationMonths` | Number | denorm, never updated |

### `Level`
| Field | Type | Notes |
|---|---|---|
| `courseId` | ObjectId → Course | |
| `levelNumber`, `order` | Number | unique per course |
| `title`, `description`, `objectives` | String/[String] | |
| `durationMonths` | Number | drives how many months to generate |
| `startDate`, `endDate` | Date | |
| `isActive` | Boolean | |
| `meta.monthsCount` | Number | never updated |

### `Month`
| Field | Type | Notes |
|---|---|---|
| `levelId`, `courseId` | ObjectId refs | courseId is denormalized |
| `monthNumber`, `order` | Number | unique per level |
| `title`, `description`, `objectives` | String/[String] | |
| `startDate`, `endDate` | Date | set by scheduler |
| `sessionsCount` | Number | default 8 |
| `isActive` | Boolean | |

### `Session`
| Field | Type | Notes |
|---|---|---|
| `monthId`, `levelId`, `courseId` | ObjectId refs | all denormalized |
| `sessionNumber`, `order` | Number | unique per month |
| `title`, `description`, `objectives` | String/[String] | |
| `duration` | Number | minutes, default 0 |
| `scheduledDate` | Date | set by scheduler |
| `isLive` | Boolean | |
| `status` | String | upcoming/completed/canceled |
| `isActive` | Boolean | |

### `Content`
| Field | Type | Notes |
|---|---|---|
| `sessionId`, `monthId`, `levelId`, `courseId` | ObjectId refs | |
| `contentType` | String | video/pdf/audio/link/text/quiz/assignment |
| `title`, `description` | String | |
| `order` | Number | **global unique constraint** — a design flaw |
| `payload` | SubDoc | Flexible; validated by a pre-validate hook |
| `previewEnabled`, `downloadEnabled` | Boolean | |
| `viewCount`, `downloadCount` | Number | never incremented |

### `Enrollment`
| Field | Type | Notes |
|---|---|---|
| `studentId`, `courseId` | ObjectId refs | unique compound |
| `status` | String | pending/active/completed/suspended/cancelled |
| `snapshot` | SubDoc | courseTitle, slug, instructorName |
| `progressSummary` | SubDoc | never updated |
| `payment` | SubDoc | amount, screenshotUrl, status |
| `certificate` | SubDoc | issued flag, URL — never populated |

### `ContentProgress` *(no routes)*
Tracks per-student progress: `studentId`, `courseId`, `contentId`, `status`, `progress` (%), `timeSpent` (sec), quiz attempts, assignment submissions.

### `Review` *(no routes)*
One review per student per course. Has approval workflow (`isApproved`, `approvedBy`).

### `Notification` *(no routes)*
6 types: `course_update`, `new_content`, `assignment_due`, `certificate`, `payment`, `general`.

### `SystemSetting` *(no routes)*
Key-value store with categories: `general`, `payment`, `email`, `security`, `other`.

### Relationships

```
User ──< Enrollment >── Course
User ──< Review >── Course
Course ──< Level ──< Month ──< Session ──< Content
User ──< ContentProgress >── Content
User ──< Notification
```

---

## 5. 🔌 API & Routes

Base URL: `http://localhost:5000/api/v1`

### `/user`

| Method | Path | Description | Auth |
|---|---|---|---|
| POST | `/register` | Register new user | Public |
| GET | `/verify/:emailToken` | Verify email address | Public |
| POST | `/login` | Login (rate-limited) | Public |
| GET | `/refresh` | Refresh access token (from cookie) | Public |
| POST | `/logout` | Clear refresh token + cookie | Public |
| GET | `/me` | Get own profile | `protect` |
| GET | `/users` | List all users | `adminOnly` |
| GET | `/:id` | Get user by ID | `adminOnly` |
| PUT | `/` | Update own profile | `protect` |
| DELETE | `/:id` | Delete user by admin | `adminOnly` |
| DELETE | `/` | Delete own account | `protect` |

### `/course`

| Method | Path | Description | Auth |
|---|---|---|---|
| GET | `/` | All courses | Public |
| GET | `/category/:category` | Courses by category | Public |
| GET | `/:id` | Course by ID | Public |
| POST | `/` | Create course | `adminOnly` |
| PUT | `/:id` | Update course | `adminOnly` |
| DELETE | `/:id` | Delete course | `adminOnly` |

### `/level`

| Method | Path | Description | Auth |
|---|---|---|---|
| POST | `/` | Create level (auto-generates months+sessions) | `adminOnly` |
| PUT | `/:id` | Update level | `adminOnly` |
| DELETE | `/:id` | Delete level | `adminOnly` |
| GET | `/:id` | Get level by ID | `protect` + `checkEnrollment` |
| GET | `/slug/:slug` | Get levels by course slug | `protect` + `checkEnrollment` |

### `/month`

| Method | Path | Description | Auth |
|---|---|---|---|
| POST | `/` | Create month (always returns 403) | `adminOnly` |
| PUT | `/:id` | Update month | `adminOnly` |
| DELETE | `/:id` | Delete month | `adminOnly` |
| GET | `/:id` | Get month by ID | `protect` + `checkEnrollment` |
| GET | `/level/:levelId` | Get months by level | `protect` + `checkEnrollment` |
| GET | `/course/:courseId` | Get months by course | `protect` + `checkEnrollment` |

### `/session`

| Method | Path | Description | Auth |
|---|---|---|---|
| POST | `/` | Create session (always returns 403) | `adminOnly` |
| PUT | `/:id` | Update session | `adminOnly` |
| DELETE | `/:id` | Delete session | `adminOnly` |
| GET | `/month/:monthId` | Sessions by month | `protect` + `checkEnrollment` |
| GET | `/level/:levelId` | Sessions by level | `protect` + `checkEnrollment` |
| GET | `/course/:courseId` | Sessions by course | `protect` + `checkEnrollment` |
| GET | `/:id` | Session by ID | `protect` + `checkEnrollment` |

### `/content`

| Method | Path | Description | Auth |
|---|---|---|---|
| GET | `/search` | Search content (text/regex) | `adminOnly` |
| GET | `/session/:sessionId/available` | Get content if session date reached | `protect` |
| POST | `/` | Create content | `adminOnly` |
| PATCH | `/:id` | Update content | `adminOnly` |
| GET | `/` | All content (paginated) | `adminOnly` |
| GET | `/:id` | Content by ID | `adminOnly` |
| GET | `/session/:sessionId/admin` | Content by session (admin) | `adminOnly` |
| DELETE | `/:id` | Delete content | `adminOnly` |

### `/enrollments`

| Method | Path | Description | Auth |
|---|---|---|---|
| POST | `/request` | Student submits enrollment request | `protect` |
| PUT | `/:id/update` | Student updates pending request | `protect` |
| DELETE | `/:id/cancel` | Student cancels pending request | `protect` |
| GET | `/my-enrollments` | Student's own enrollments | `protect` |
| GET | `/requests` | All pending enrollments | `adminOnly` |
| GET | `/course/:courseId` | Enrollments for a course | `adminOnly` |
| PUT | `/:id/approve` | Admin approves enrollment | `adminOnly` |
| PUT | `/:id/reject` | Admin rejects enrollment | `adminOnly` |

---

## 6. ⚠️ Code Quality & Issues

### 🐛 Critical Bugs

**Bug 1 — Email verification never works** (`user.controller.js`, line 65)
```js
// ❌ BROKEN: first arg must be a filter object
await UserModel.findOneAndUpdate(email, { emailVerified: true })
// ✅ CORRECT:
await UserModel.findOneAndUpdate({ email }, { emailVerified: true })
```
Since `emailVerified` defaults to `false` and login checks `user.emailVerified`, **newly registered users can never log in**. This is a showstopper bug.

**Bug 2 — Content `order` field has a global unique index** (`content.model.js`, line 26)
```js
order: { type: Number, required: true, default: 1, unique: true, index: true }
```
The `order` field is meant for ordering within a session, but making it globally unique means the second content item created across the entire platform will fail. Should be unique per-session, or just have a compound index `{ sessionId: 1, order: 1 }`.

**Bug 3 — JS operator precedence in validation** (`content.controller.js`, line 13)
```js
if (!sessionId || !contentType || !title || !payload,!order)
// The comma operator means !order is evaluated but DISCARDED
// The condition always reduces to: if (!sessionId || !contentType || !title || !payload)
```
The `!order` check is silently ignored due to the `,` (comma operator) instead of `||`.

**Bug 4 — `checkEnrollment` middleware uses wrong param** (`checkEnrollment.js`, line 8)
```js
const { courseId } = req.params;
```
This works for routes like `/month/course/:courseId` and `/session/course/:courseId`. But it's also applied to routes like `GET /level/:id` and `GET /month/:id` where `req.params` has `id`, not `courseId`. This will cause `courseId` to be `undefined`, making `findOne` return `null`, and block every enrolled student from accessing levels and months by ID.

**Bug 5 — Error mode condition is wrong** (`globalErrorHandlling.js`, line 3)
```js
process.env.MODE == 'prod'   // ❌ .env has NODE_ENV not MODE
process.env.NODE_ENV === 'production' // ✅ should be this
```
The stack trace is always included even in production, leaking internal implementation details.

---

### 🔐 Security Issues

**CRITICAL — Hardcoded Gmail credentials** (`src/email/nodemailer.js`, lines 10–11)
```js
user: "shabanyoussef217@gmail.com",
pass: "tttdpdujoipynsry",  // App password hardcoded in source!
```
These should be environment variables (`EMAIL_USER`, `EMAIL_PASS`). Anyone with access to the repo has these credentials.

**CRITICAL — Weak JWT secrets in `.env`**
```
JWT_SECRET=mynameyoussef
JWT_REFRESH_SECRET=mynameyoussef225
```
These are trivially guessable dictionary-adjacent secrets. Should be long random strings (32+ chars).

**HIGH — Admin email hardcoded in source** (`user.controller.js`, line 17)
```js
if (role === 'admin' && normalizedEmail !== 'ys4996165@gmail.com')
```
Admin creation is gated to a single hardcoded email. Should be an env variable.

**HIGH — `adminOnly` middleware re-verifies the JWT redundantly**
`adminOnly` reads the Bearer header and verifies the token itself, duplicating what `protect` does. When routes use `protect, adminOnly` together, the DB is hit twice and the token is decoded twice. `adminOnly` should simply check `req.user.role` (set by `protect`).

**MEDIUM — No `.gitignore`** visible in the file listing. The `.env` file (with real Gmail credentials and JWT secrets) may be committed to git.

**MEDIUM — `upload.js` has no file size limit** — Multer accepts images of any size; a single large file could exhaust disk space or memory.

**MEDIUM — `dotenv.config()` called after middleware registration** (`index.js`, line 18)
```js
app.use(cookieParser());
app.use(cors());
dotenv.config()   // ← too late; process.env.PORT is undefined at listen() time
```
`dotenv.config()` must be called first, before any `process.env` access. `process.env.PORT` on line 33 would be `undefined` and the server would fail to bind.

**LOW — `cors()` configured with no options** — allows all origins. Should be restricted to specific frontend origins.

**LOW — No HTTPS enforcement or secure cookie settings** — cookies use `sameSite: 'strict'` in logout but the token itself may not be `secure: true` in production.

---

### 🗑️ Code Quality Issues

| Issue | Location | Description |
|---|---|---|
| **Typo in folder name** | `src/modules/enrollmen/` | Missing the `t` — inconsistent with routes |
| **Duplicate files** | `enrollmen.controller.js`, `enrollmen.routes.js`, `enrollmen.validation.js` | Old files, 0 bytes for 2 of them; dead code |
| **Duplicate service file** | `src/services/schedule-generator.js` | A larger version of `scheduleGenerator.js`; unused |
| **`mata` typo** | `course.controller.js` L24, `level.controller.js` L20 | `mata` instead of `meta` — field never maps to schema correctly |
| **`currency` typo** | `course.model.js` L23 | `'EGY'` should likely be `'EGP'` (Egyptian Pound ISO code) |
| **typo in filename** | `globalErrorHandlling.js` | Double `l` in "Handlling" |
| **typo in route name** | `reteLimit.js` | "rete" instead of "rate" |
| **No `.gitignore`** | root | `.env` with secrets is at risk of being committed |
| **`lastLogin` never written** | `user.model.js` L15 | Field exists but is never set on successful login |
| **`viewCount`/`downloadCount` never incremented** | `content.model.js` L66-67 | Stats fields have no update logic |
| **`enrollmentCount` never updated** | `course.model.js` L29 | Never incremented when enrollment approved |
| **No cascade delete** | `level.controller.js` | Deleting a level leaves orphaned months, sessions, and content |
| **Commented-out code** | Multiple files | Several routes and functions are commented out in production code |
| **Inconsistent response format** | Various | Some handlers use `success: true`, others use `message: "success"` |
| **`sendEmail` not awaited** | `user.controller.js` L35 | `sendEmail({ email })` fire-and-forget; failures are silent |

---

## 7. 📋 Summary & Next Steps

### Overall Completion Estimate: **~45–50%**

The data models are well-designed and the core skeleton (auth, CRUD, enrollment flow) works. However, half the models have no API surface, critical bugs block login, and multiple security issues would make this unsafe to deploy.

---

### 🔥 Top 3 Things to Fix First

**1. Fix the email verification bug (Showstopper)**
In [`user.controller.js` line 65](file:///f:/شغل ان شاء الله/احلام/course_platform/src/modules/user/user.controller.js#L65):
```js
// Change:
await UserModel.findOneAndUpdate(email, { emailVerified: true })
// To:
await UserModel.findOneAndUpdate({ email }, { emailVerified: true })
```
Without this, no user can ever log in after registering.

**2. Remove hardcoded secrets (Security)**
Move the Gmail credentials out of [`nodemailer.js`](file:///f:/شغل ان شاء الله/احلام/course_platform/src/email/nodemailer.js) and into `.env`. Change JWT secrets to long random strings. Add a `.gitignore` to protect `.env`.

**3. Fix the `checkEnrollment` middleware (Logic bug)**
The middleware blindly reads `req.params.courseId`, but most routes pass `id` not `courseId`. Enrolled students are locked out of level/month/session endpoints by ID. The middleware needs to resolve the courseId dynamically from the resource being accessed.

---

### 🚀 To Make Production-Ready

| Category | Action |
|---|---|
| **Auth** | Fix `dotenv.config()` order in `index.js`; replace weak JWT secrets; restrict CORS origins |
| **Security** | Move all secrets to env vars; add file size limit to Multer; add HTTPS; add `.gitignore` |
| **Bug Fixes** | Fix email verification; fix content `order` unique index; fix `checkEnrollment` courseId logic; fix error mode env var name |
| **Missing APIs** | Add routes for Reviews, Notifications, SystemSettings, ContentProgress |
| **Cascade Deletes** | When deleting a Level, also delete its Months, Sessions, and Content |
| **Auto-Updates** | Increment `enrollmentCount` on approval; update `meta` counters; set `lastLogin` |
| **Payments** | Integrate a real payment gateway (Stripe, Paymob, etc.) or define the manual transfer review process |
| **Certificates** | Implement certificate generation logic |
| **Testing** | No tests exist at all (`npm test` runs an error script). Add unit + integration tests. |
| **Cleanup** | Remove duplicate `enrollmen.*` files; remove `src/services/schedule-generator.js`; fix all typos |
| **Monitoring** | Add proper logging (Winston/Pino), health check endpoint, process manager (PM2) |
