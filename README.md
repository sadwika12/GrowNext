# OpportunityHub

A starter codebase for a platform where college students discover internships, jobs, hackathons, coding competitions and research positions in one place.

> **This is deliberately about 20-25% of the full project.** It is a foundation to study, debug and extend, not a finished product. Section 13 lists exactly what works; section 14 lists what does not exist yet. Where something is not built, this README says so.

---

## 1. Project overview

OpportunityHub has two parts that talk over HTTP:

- **`backend/`**: a Node.js + Express REST API that stores data in PostgreSQL through Prisma.
- **`frontend/`**: a React single-page app (built with Vite) that calls the API with Axios.

## 2. Problem statement

Student opportunities are scattered across company career pages, college groups, hackathon platforms, social media posts and email forwards. Students miss deadlines because there is no single place to look, and no easy way to track what they applied to. OpportunityHub aims to centralise discovery first, then add saving, tracking and reminders.

## 3. Main features

Implemented now: registration, login/logout, current-user lookup, role-based route protection, admin creation of opportunities, paginated listing and detail view of published opportunities.

Planned (not implemented): see sections 13 to 15.

## 4. Technology stack and why

| Technology | Role | Why it is here |
| --- | --- | --- |
| React + Vite | Frontend UI and dev server | React models the UI as components that re-render when state changes. Vite gives instant dev reloads and a simple build. |
| Tailwind CSS (v4) | Styling | Utility classes keep styles next to the markup, so there is no separate CSS to keep in sync. |
| React Router | Client-side routing | Lets one HTML page show many "pages" without reloading, and supports protected routes. |
| Axios | HTTP client | Shared instance with a base URL and `withCredentials`, so cookies are sent on every call. |
| Node.js + Express 5 | API server | Minimal and widely used. Express 5 forwards errors from `async` handlers to the error handler automatically. |
| PostgreSQL | Database | Relational data (users, opportunities, many-to-many links) with real constraints. |
| Prisma | ORM | Describes tables in `schema.prisma`, generates a typed client, and manages migrations. |
| JWT (`jsonwebtoken`) | Session token | A signed token the server can verify without storing sessions. |
| bcrypt | Password hashing | Slow, salted hashing so a leaked database does not reveal passwords. |
| Zod | Validation | Describes the exact shape of valid requests, and converts and cleans input. |
| Helmet, CORS, cookie-parser | Hardening and plumbing | Security headers, cross-origin rules, and reading cookies. |

Future integrations (Redis/BullMQ, Nodemailer, RSS/APIs, AI recommendations) are intentionally **not** installed.

## 5. System architecture

A **modular monolith**: one deployable Express app, internally split into feature modules. Each module owns its routes, controller, service and validation schemas.

```mermaid
flowchart LR
    Browser["React app (browser)"] -- "Axios: /api/..." --> Vite["Vite dev server :5173<br/>(proxy /api)"]
    Vite -- "forwards" --> Express["Express API :5000"]
    subgraph Express
      MW["Global middleware<br/>helmet, cors, json, cookies, originCheck"] --> Routes["Routes"]
      Routes --> VM["validate (Zod)"] --> AM["authenticate / authorize"] --> Ctrl["Controller"] --> Svc["Service"]
    end
    Svc -- "Prisma Client" --> PG[("PostgreSQL")]
```

Layer responsibilities:

| Layer | Knows about | Must not |
| --- | --- | --- |
| Route | URL + method, which middleware runs | contain logic |
| Middleware | Cross-cutting checks (validation, auth) | talk to the database for business data |
| Controller | `req` and `res` | contain business rules |
| Service | Business rules and Prisma | touch `req` or `res` |

## 6. Folder structure and responsibilities

```
opportunityhub/
├── README.md                    This file
├── DEVELOPMENT_GUIDE.md         How the code works, step by step
├── .gitignore
├── backend/
│   ├── package.json             Dependencies and npm scripts ("type": "module" = ES modules)
│   ├── .env.example             Template for secrets and config (copy to .env)
│   ├── prisma/
│   │   ├── schema.prisma        The database: all 12 models, relations, constraints
│   │   └── seed.js              Creates the admin user and 3 demo opportunities
│   └── src/
│       ├── server.js            Starts listening; graceful shutdown
│       ├── app.js               Builds the Express app; middleware order lives here
│       ├── config/env.js        Reads and validates environment variables at startup
│       ├── lib/                 Small shared helpers
│       │   ├── prisma.js        The single PrismaClient instance
│       │   ├── jwt.js           signToken / verifyToken
│       │   ├── cookies.js       Set/clear the auth cookie with secure options
│       │   └── selects.js       Which User columns are safe to return (no passwordHash)
│       ├── middleware/
│       │   ├── validate.js      Runs a Zod schema over body/query/params
│       │   ├── authenticate.js  Verifies the cookie JWT, loads req.user
│       │   ├── authorize.js     Checks req.user.role against an allowed list
│       │   ├── originCheck.js   CSRF defence based on the Origin header
│       │   └── errorHandler.js  notFound + the one place errors become responses
│       ├── utils/AppError.js    Error class for expected failures (401, 404, ...)
│       └── modules/
│           ├── auth/            routes -> controller -> service, plus Zod schemas
│           └── opportunities/   same structure
└── frontend/
    ├── vite.config.js           React + Tailwind plugins, and the /api dev proxy
    ├── index.html               The one HTML page; React mounts into #root
    └── src/
        ├── main.jsx             Entry point; wraps the app in Router + AuthProvider
        ├── App.jsx              Route table
        ├── api/                 Axios instance and one function per endpoint
        ├── context/AuthContext.jsx   Who is logged in (user state + login/logout)
        ├── components/          Navbar, ProtectedRoute, OpportunityCard
        ├── lib/format.js        Date and label helpers
        └── pages/               Landing, Register, Login, Dashboard, OpportunityList, OpportunityDetails
```

**Rule of thumb for adding a feature:** create a new folder under `backend/src/modules/<name>/` with the same four files (`routes`, `controller`, `service`, `schemas`) and register its router in `app.js`.

## 7. Database entities and relationships

All 12 models exist in `schema.prisma`. Only the ones marked **used** are read or written by current code.

```mermaid
erDiagram
    User ||--o| StudentProfile : has
    User ||--o{ UserSkill : has
    Skill ||--o{ UserSkill : in
    Opportunity ||--o{ OpportunitySkill : requires
    Skill ||--o{ OpportunitySkill : in
    Opportunity ||--o{ OpportunitySource : "found on"
    User ||--o{ Opportunity : creates
    User ||--o{ Submission : submits
    Submission }o--o| Opportunity : "becomes (on approval)"
    User ||--o{ SavedOpportunity : saves
    Opportunity ||--o{ SavedOpportunity : "saved as"
    User ||--o{ Application : tracks
    Opportunity ||--o{ Application : "applied to"
    User ||--o{ Notification : receives
    User ||--o{ Report : files
    Opportunity ||--o{ Report : "reported in"
```

| Model | Purpose | Key constraints | Status |
| --- | --- | --- | --- |
| `User` | Account with a `Role` (STUDENT, CONTRIBUTOR, ADMIN) | `email` unique | **used** |
| `StudentProfile` | Extra student details | `userId` unique, which makes it one-to-one | created empty at registration |
| `Skill` | A skill name | `name` unique | **used** (via opportunities) |
| `UserSkill` | Join: users to skills | composite PK `(userId, skillId)` | schema only |
| `Opportunity` | A listing, with `status` DRAFT/PUBLISHED/ARCHIVED | indexes on status, type, deadline | **used** |
| `OpportunitySkill` | Join: opportunities to required skills | composite PK | **used** |
| `OpportunitySource` | Where a listing was found (many per opportunity) | unique `(opportunityId, url)` | **used** (created with an opportunity) |
| `Submission` | A proposed listing awaiting review, kept separate from `Opportunity` | has `status`, `reviewedBy`, optional `opportunityId` | schema only |
| `SavedOpportunity` | Bookmarks | composite PK `(userId, opportunityId)` | schema only |
| `Application` | Application tracking | **unique `(userId, opportunityId)`** prevents duplicates | schema only |
| `Notification` | In-app messages | index on `(userId, isRead)` | schema only |
| `Report` | "This listing is wrong" reports | indexes on status, opportunityId | schema only |

Foreign keys use `onDelete: Cascade` where child rows are meaningless without the parent (for example a user's saved items), and `SetNull` where history should survive (for example who created an opportunity).

## 8. Authentication workflow (step by step)

**Design chosen:** the JWT is stored in an **HttpOnly cookie**, not in `localStorage`.

- *Why a cookie:* JavaScript on the page cannot read an HttpOnly cookie, so a cross-site-scripting (XSS) bug cannot steal the token.
- *The cost:* browsers attach cookies automatically, which creates **CSRF** risk (another site making your browser send a request with your cookie). Two layers address this:
  1. `SameSite=Lax` on the cookie: browsers do not send it on cross-site POST/PUT/DELETE requests.
  2. `originCheck` middleware: any POST/PUT/PATCH/DELETE carrying an `Origin` header that is not `CLIENT_ORIGIN` is rejected with 403. Requests without an `Origin` header (Postman, curl) are allowed, because only browsers can be tricked this way.
- `Secure` is enabled automatically when `NODE_ENV=production` (HTTPS only).
- In development the Vite proxy makes the browser see one origin, so the cookie is first-party.

Steps:

1. **Register:** `POST /api/auth/register` with name, email, password. The server validates the body, hashes the password with bcrypt, creates the `User` (always role `STUDENT`) and an empty `StudentProfile`, signs a JWT, sets it as a cookie, and returns the user.
2. **Login:** `POST /api/auth/login`. The server finds the user by email, compares the password with the stored hash, and on success sets the same kind of cookie. Wrong email and wrong password give the **same** 401 message.
3. **Every later request:** the browser sends the cookie automatically (Axios `withCredentials: true`).
4. **Protected route:** `authenticate` reads the cookie, verifies the JWT signature and expiry, loads the user from the database, and attaches it as `req.user`. A missing or invalid token gives 401.
5. **Role check:** `authorize("ADMIN")` compares `req.user.role`; a mismatch gives 403.
6. **Page load:** React calls `GET /api/auth/me`. 200 means logged in; 401 means not.
7. **Logout:** `POST /api/auth/logout` clears the cookie.

Not implemented: refresh tokens, token revocation, rate limiting on login, email verification, password reset, Google login.

## 9. API endpoints implemented

Base URL: `http://localhost:5000/api`. Success responses look like `{ "data": ... }`; errors look like `{ "error": { "message": "...", "details": [...] } }`.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | none | Is the server up? |
| POST | `/auth/register` | none | Create a STUDENT account and log in |
| POST | `/auth/login` | none | Log in |
| POST | `/auth/logout` | none | Clear the cookie |
| GET | `/auth/me` | logged in | Current user |
| GET | `/opportunities?page=1&limit=10` | logged in | Paginated published opportunities, newest first (`limit` max 50) |
| GET | `/opportunities/:id` | logged in | One published opportunity (404 for drafts/archived) |
| POST | `/opportunities` | ADMIN | Create an opportunity |

## 10. Request and response examples

**Register**

```http
POST /api/auth/register
Content-Type: application/json

{ "name": "Asha Rao", "email": "asha@example.com", "password": "correct-horse-1" }
```

```http
201 Created
Set-Cookie: oh_token=<jwt>; Path=/; HttpOnly; SameSite=Lax

{ "data": { "user": { "id": 2, "name": "Asha Rao", "email": "asha@example.com", "role": "STUDENT", "createdAt": "2026-12-07T09:30:00.000Z" } } }
```

**Validation error (400)**

```json
{ "error": { "message": "Validation failed", "details": [
  { "field": "email", "message": "Enter a valid email address" },
  { "field": "password", "message": "Password must be at least 8 characters" } ] } }
```

**Login failure (401)**

```json
{ "error": { "message": "Invalid email or password" } }
```

**List opportunities**

```http
GET /api/opportunities?page=1&limit=2
```

```json
{
  "data": [
    {
      "id": 3, "title": "Summer Research Internship in Agricultural ML",
      "organization": "Example Research Lab (demo)", "type": "RESEARCH",
      "location": "Hyderabad", "isRemote": false, "applyUrl": "https://example.com/apply",
      "deadline": "2027-01-21T09:30:00.000Z", "status": "PUBLISHED",
      "skills": ["python", "machine learning", "data analysis"],
      "sources": [{ "id": 3, "name": "Example Source (demo)", "url": "https://example.com/..." }]
    }
  ],
  "meta": { "page": 1, "limit": 2, "total": 3, "totalPages": 2 }
}
```

(Some fields trimmed for space; the real response also includes `description`, `publishedAt`, `createdAt`, `updatedAt`, `createdById`.)

**Create an opportunity (admin)**

```http
POST /api/opportunities
Content-Type: application/json

{
  "title": "Data Science Intern", "organization": "Acme Analytics",
  "description": "Work with the analytics team on real datasets.",
  "type": "INTERNSHIP", "isRemote": true,
  "applyUrl": "https://acme.example/careers/ds-intern",
  "deadline": "2027-03-01", "skills": ["Python", "SQL"],
  "sources": [{ "name": "Acme careers", "url": "https://acme.example/careers" }]
}
```

Returns `201` with the created opportunity. A non-admin gets `403 { "error": { "message": "You do not have permission to do this" } }`.

## 11. Environment variables

`backend/.env` (copy from `.env.example`):

| Variable | Required | Meaning |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `JWT_SECRET` | yes | 32+ characters; signs tokens. Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN_DAYS` | no (7) | Token and cookie lifetime |
| `CLIENT_ORIGIN` | no (`http://localhost:5173`) | Frontend origin for CORS and the CSRF check |
| `PORT` | no (5000) | API port |
| `NODE_ENV` | no (development) | `production` turns on `Secure` cookies and hides error details |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | for seeding | First admin account (the seed refuses to run without a password) |

`frontend/.env` is optional: `VITE_API_BASE_URL` (default `/api`).

The server **refuses to start** if required variables are missing or invalid.

## 12. Installation and execution

Prerequisites: Node.js 20+ and a running PostgreSQL server.

```bash
# 1. Create the database (once)
createdb opportunityhub            # or use pgAdmin / psql

# 2. Backend
cd backend
npm install
cp .env.example .env               # then edit .env: DATABASE_URL, JWT_SECRET, SEED_ADMIN_PASSWORD
npx prisma migrate dev --name init # creates tables and generates the Prisma client
npm run db:seed                    # admin user + 3 demo opportunities
npm run dev                        # API on http://localhost:5000

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev                        # app on http://localhost:5173
```

Check it: open `http://localhost:5000/api/health` (expect `{"data":{"status":"ok"}}`), then the app at `http://localhost:5173`.

### Testing with Postman

1. Create a request `POST http://localhost:5000/api/auth/login` with a JSON body for the admin you seeded.
2. Postman stores the `oh_token` cookie automatically (see the "Cookies" link under Send). Later requests to `localhost:5000` send it.
3. Try `GET /api/auth/me`, `GET /api/opportunities`, then `POST /api/opportunities` with the example body above.
4. Log in as a normal student (register one) and repeat the POST to see the 403.
5. Clear the cookie (Cookies dialog) and repeat any protected call to see the 401.

## 13. Current implementation status

Implemented:

- Project setup: Vite + React + Tailwind, Express, env validation, Prisma schema, Axios client with dev proxy, `.gitignore` files
- Registration, login, logout, `/me`, bcrypt hashing, JWT in HttpOnly cookie, `authenticate`, `authorize`, origin-based CSRF check
- Centralised error handling and Zod request validation
- Opportunity create (admin), paginated list, get by id
- Six frontend pages connected to the API (landing, register, login, dashboard, list, details)
- Seed script (admin + clearly labelled demo opportunities)

**Verification honesty:** the frontend production build succeeds, all backend files pass a syntax check, and the validation, role check, origin check, error handling and JWT code were exercised with a small test harness. The parts that need the Prisma client and a live database (every actual query, migrations, the seed) were **not run** by the author because the Prisma engine could not be downloaded in the environment where this was generated. Expect to be the first to run `prisma migrate dev`; if something fails, the error message and `DEVELOPMENT_GUIDE.md` should point you to the cause.

## 14. Features intentionally left incomplete

Not implemented, on purpose: scraping, external APIs/RSS, duplicate detection, student submission workflow, admin approve/reject, saved opportunities, application tracking, deadline reminders, email notifications, AI recommendations, resume matching, skill gap analysis, analytics, admin dashboard. Also absent: profile editing, user skills endpoints, reports endpoints, filtering/search, update/delete opportunity, rate limiting, automated tests, Docker.

Where they fit:

| Feature | Where it goes |
| --- | --- |
| Saved opportunities | new `modules/saved/`; model `SavedOpportunity` exists; dashboard panel placeholder |
| Application tracking | `modules/applications/`; rely on the `(userId, opportunityId)` unique constraint and handle Prisma error `P2002` |
| Submissions + approval | `modules/submissions/`; approving creates an `Opportunity` and sets `Submission.opportunityId` inside one `prisma.$transaction` |
| Reports | `modules/reports/` |
| Reminders and email | a BullMQ job (Redis) that queries upcoming deadlines, writes `Notification` rows, and sends mail via Nodemailer |
| Scraping / RSS | a separate worker process that inserts into `Opportunity` and `OpportunitySource` |
| Duplicate detection | in the service that creates opportunities, using `OpportunitySource.url` and normalised titles |
| AI recommendations | a service reading `UserSkill` and `OpportunitySkill` |

## 15. Suggested implementation roadmap

1. Run the app end to end and fix anything the first run reveals.
2. Filtering and search on `GET /opportunities` (type, remote, keyword, deadline).
3. Saved opportunities (small, teaches join tables and per-user data).
4. Application tracking (teaches unique constraints and status workflows).
5. Update/delete (or archive) opportunities for admins.
6. Student submissions, then admin review (teaches transactions).
7. Student profile and skills.
8. Reports on incorrect listings.
9. Rate limiting, tests, then deployment.
10. Background jobs: reminders and email.
11. Automated collection, then recommendations.
