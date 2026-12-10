# Development Guide: how the code actually works

This guide follows real requests through the code. Open the files as you read; every step names the file where it happens.

Contents: 1. Startup · 2. The request pipeline · 3. Registration · 4. bcrypt · 5. Prisma and PostgreSQL · 6. Login and JWT · 7. Protecting an API · 8. Errors · 9. How React calls the backend · 10. Keeping the user logged in on the frontend · 11. Listing opportunities · 12. Creating an opportunity · 13. How to add a feature · 14. Common problems

---

## 1. What happens when the backend starts

1. `npm run dev` runs `node --watch src/server.js`.
2. `server.js` imports `app.js`, which imports `config/env.js`.
3. `env.js` runs `dotenv/config` (copies `.env` into `process.env`) and validates it with Zod. If `JWT_SECRET` is missing or too short, it prints the problem and exits. Failing at boot is easier to debug than failing on the first login.
4. `app.js` creates the Express app and registers middleware **in order**, then routers, then `notFound` and `errorHandler`.
5. `server.js` calls `app.listen(PORT)`.

## 2. The request pipeline

Every request passes through the same chain, top to bottom, until something sends a response:

```
helmet -> cors -> express.json -> cookieParser -> originCheck -> [router] -> notFound -> errorHandler
```

- `helmet` adds security headers.
- `cors` tells browsers our frontend may call us with cookies.
- `express.json` turns the JSON text body into `req.body`.
- `cookieParser` turns the `Cookie:` header into `req.cookies`.
- `originCheck` blocks cross-site state-changing requests (section 7).
- The router matches the URL and runs that route's own chain, for example `validate -> authenticate -> controller`.
- If nothing matched, `notFound` creates a 404 error. If anything threw, `errorHandler` formats it.

A **middleware** is just `(req, res, next) => ...`. It either responds, throws, or calls `next()` to pass control on. Order is everything: `authorize` must come after `authenticate` because it reads `req.user`.

## 3. What happens when a student registers

```mermaid
sequenceDiagram
    participant B as Browser (React)
    participant V as Vite proxy
    participant E as Express
    participant Z as validate (Zod)
    participant S as auth.service
    participant P as Prisma
    participant D as PostgreSQL
    B->>V: POST /api/auth/register {name,email,password}
    V->>E: forward (same body, Origin: http://localhost:5173)
    E->>E: helmet, cors, json, cookies, originCheck
    E->>Z: validate(registerSchema)
    Z-->>E: req.validated.body (trimmed, lower-cased, unknown fields removed)
    E->>S: registerStudent(...)
    S->>P: user.findUnique(email)
    P->>D: SELECT ...
    S->>S: bcrypt.hash(password, 12)
    S->>P: user.create({... profile: {create: {}}})
    P->>D: INSERT User + StudentProfile (one transaction)
    D-->>P: new rows
    P-->>S: user (public fields only)
    S-->>E: user
    E->>E: signToken(user), Set-Cookie oh_token (HttpOnly)
    E-->>B: 201 {data:{user}} + cookie
```

Step by step, with files:

1. **React** (`pages/Register.jsx`) calls `register(form)` from `AuthContext`, which calls `api.post("/auth/register", ...)` (`api/auth.js`).
2. **Express receives it.** The path starts with `/api/auth`, so `app.js` hands it to `auth.routes.js`, which matches `POST /register`.
3. **Validation** (`middleware/validate.js` + `auth.schemas.js`). The schema describes `{ body: { name, email, password } }`.
   - `email` is trimmed, lower-cased, then checked as an email.
   - `password` must be 8 to 72 characters (bcrypt ignores everything past 72 bytes).
   - **Unknown fields are removed.** If someone sends `"role": "ADMIN"`, it vanishes here. Even so, the service ignores any role and hard-codes `STUDENT`.
   - On failure, `validate` throws `AppError(400, "Validation failed", details)`.
   - On success, the clean data is stored at `req.validated`. (Express 5 makes `req.query` read-only, so we do not overwrite `req`'s own properties.)
4. **Controller** (`auth.controller.js`): `register` calls the service and then sets the cookie and sends the response. It contains no business rules.
5. **Service** (`auth.service.js`):
   - Looks for an existing user with that email, else throws 409.
   - Hashes the password (section 4).
   - Calls `prisma.user.create` with a nested `profile: { create: {} }`, so the `User` and the `StudentProfile` rows are inserted together in one transaction.
   - `select: publicUserSelect` makes Prisma return only `id, name, email, role, createdAt`. The hash is never loaded into the returned object.
6. **Cookie** (`lib/jwt.js`, `lib/cookies.js`): a JWT is signed and attached as an `HttpOnly` cookie.
7. **Response:** `201` with the user. The browser stores the cookie; the JavaScript never sees it.

**Race condition worth understanding:** two requests could both pass the "does this email exist?" check at the same moment. The database `@unique` on `email` still rejects the second insert, and `errorHandler` turns Prisma's `P2002` error into a 409. The check gives a friendly message; the constraint gives the guarantee.

## 4. How bcrypt hashes a password

`bcrypt.hash("hunter22", 12)` does this:

1. Generates a random 16-byte **salt**.
2. Runs the Blowfish-based key setup `2^12` = 4096 rounds (the "cost"). This takes about 200-300 ms, deliberately.
3. Returns one string like `$2b$12$<22-char salt><31-char hash>`. The salt and cost are stored inside the string.

Why this design:

- **Salt:** two users with the same password get different hashes, so one cracked hash does not reveal others, and precomputed tables are useless.
- **Slowness:** an attacker with a stolen database can try only a few passwords per second per CPU core instead of billions.

To check a password, `bcrypt.compare(plain, storedHash)` reads the salt and cost out of the stored string, hashes `plain` the same way, and compares. You can never "decrypt" a bcrypt hash.

In `auth.service.js` login, if the email does not exist we still compare against a precomputed dummy hash. Otherwise "unknown email" would respond in about 1 ms and "wrong password" in about 250 ms, letting an attacker discover which emails are registered by timing alone.

## 5. How a user is stored in PostgreSQL through Prisma

- `prisma/schema.prisma` is the source of truth for tables.
- `npx prisma migrate dev --name init` reads it, writes SQL into `prisma/migrations/`, runs it on your database, and generates the **Prisma Client** (the JavaScript code behind `prisma.user.create(...)`).
- When you change the schema, run `migrate dev` again with a new name. Commit the `migrations/` folder.

`prisma.user.create({ data: { ..., profile: { create: {} } } })` turns into roughly:

```sql
BEGIN;
INSERT INTO "User" (email, "passwordHash", name, role, ...) VALUES (...) RETURNING id;
INSERT INTO "StudentProfile" ("userId", ...) VALUES (<id>, ...);
COMMIT;
```

Relations in the schema, read aloud:

- `profile StudentProfile?` on `User` plus `userId Int @unique` on `StudentProfile` = **one-to-one**. `@unique` on the foreign key is what stops a second profile.
- `UserSkill` has `@@id([userId, skillId])`: a **composite primary key**. The pair is the identity, so the same skill cannot be attached twice. This is the standard way to model **many-to-many**.
- `Application` has `@@unique([userId, opportunityId])`: duplicate applications are impossible at the database level, regardless of bugs in the code.
- `Submission` is its own table, so a proposal can sit in PENDING, be edited or rejected, and never touch published `Opportunity` rows.

## 6. Login and how JWT works

`POST /api/auth/login`:

1. `validate(loginSchema)` checks the shape.
2. `loginUser` finds the user, runs `bcrypt.compare`, and throws a generic 401 if either the user is missing or the password is wrong.
3. The controller signs a JWT and sets the cookie.

A JWT is three base64 parts joined by dots: `header.payload.signature`.

```
header   {"alg":"HS256","typ":"JWT"}
payload  {"role":"STUDENT","sub":"2","iat":1796000000,"exp":1796604800}
signature  HMAC-SHA256(header + "." + payload, JWT_SECRET)
```

- The payload is **readable by anyone** (it is only encoded). Never put secrets in it.
- The signature proves the payload was not changed. Only a holder of `JWT_SECRET` can produce a valid one.
- `exp` makes the token stop working after `JWT_EXPIRES_IN_DAYS`.
- `verifyToken` pins `algorithms: ["HS256"]` so a forged token cannot choose a weaker algorithm.

```mermaid
sequenceDiagram
    participant B as Browser
    participant E as Express
    participant D as PostgreSQL
    B->>E: POST /api/auth/login {email, password}
    E->>D: find user by email
    E->>E: bcrypt.compare
    E-->>B: 200 + Set-Cookie oh_token=JWT (HttpOnly, SameSite=Lax)
    Note over B: JS cannot read the cookie,<br/>the browser stores and resends it
    B->>E: GET /api/opportunities (Cookie: oh_token=...)
    E->>E: authenticate: verify signature + expiry
    E->>D: load user by id from token
    E-->>B: 200 data
```

## 7. How middleware protects an API

`middleware/authenticate.js`, line by line in plain words:

1. Read `req.cookies.oh_token`. None? Throw 401.
2. `verifyToken` it. Bad signature or expired? Throw 401.
3. Load the user by the token's `sub` (user id). Gone? Throw 401.
4. Set `req.user` and call `next()`.

Step 3 costs a query per request, but means that deleting a user or changing a role takes effect at once rather than when the token expires. This is a trade-off you can revisit (for example, caching).

`authorize("ADMIN")` returns a middleware that checks `req.user.role`. Two different failures:

- **401 Unauthorized** = "I don't know who you are" (not logged in).
- **403 Forbidden** = "I know who you are and you may not do this".

In `opportunities.routes.js`, `router.use(authenticate)` protects every route in that router, and `POST /` additionally has `authorize("ADMIN")`.

**CSRF in one paragraph.** Because the browser sends cookies automatically, a malicious page could make your browser submit a form to our API and the cookie would ride along. Defences here: `SameSite=Lax` (browser withholds the cookie on cross-site POSTs) and `originCheck` (reject state-changing requests whose `Origin` header is not our frontend). Production hardening you could add: a CSRF token, and exact-match checks on `Referer` as a fallback.

## 8. Error handling

Throw errors anywhere; one function responds.

- **Expected failures** use `throw new AppError(status, message, details?)`.
- **Express 5** catches errors thrown inside `async` functions and passes them to the error handler, so controllers need no `try/catch`.
- `errorHandler` converts: `AppError` to its status; bad JSON to 400; Prisma `P2002` (unique violation) to 409; `P2025` (record not found) to 404; everything else to 500, logging the real error on the server and hiding details in production.

The client therefore always sees `{ error: { message, details? } }`, and `api/client.js` has one helper that reads it.

## 9. How React calls the backend

```mermaid
flowchart LR
    Page["Page component<br/>(OpportunityList.jsx)"] --> Fn["api/opportunities.js<br/>fetchOpportunities(page)"]
    Fn --> Axios["api/client.js<br/>axios instance<br/>baseURL /api, withCredentials"]
    Axios --> Proxy["Vite proxy (dev)"]
    Proxy --> API["Express /api/opportunities"]
    API --> Axios
    Axios --> Page
```

- `api/client.js` creates **one** Axios instance. `baseURL: "/api"` means `api.get("/opportunities")` requests `/api/opportunities`. `withCredentials: true` makes the browser include cookies.
- In development, the browser asks Vite (`localhost:5173`) and `vite.config.js` forwards `/api/*` to `localhost:5000`. The browser only ever sees one origin, so there are no CORS preflights and the cookie is first-party.
- In production, serve the API and frontend under one domain (for example behind a reverse proxy), or set `VITE_API_BASE_URL` and configure CORS and cookie `SameSite` accordingly.
- Pages never call Axios directly; they call small functions in `src/api/`. That keeps URLs in one place.

## 10. How the logged-in user is tracked on the frontend

The browser **cannot read** the HttpOnly cookie, so React cannot decode the JWT to find out who is logged in. Instead:

1. `AuthProvider` (`context/AuthContext.jsx`) mounts when the app loads and calls `GET /api/auth/me`.
2. 200: store the user in state. 401: the user is `null`. `loading` is `true` until this finishes, so pages do not flash the wrong screen.
3. `login`, `register` and `logout` update that state.
4. Any component calls `useAuth()` to read `user`.
5. `ProtectedRoute` redirects to `/login` when `user` is `null`, remembering the page the visitor wanted.

Important: `ProtectedRoute` only improves the experience. A determined user can bypass any frontend check, so **the server middleware is the real security**.

## 11. How the opportunity listing is retrieved

`GET /api/opportunities?page=2&limit=9`:

1. `authenticate` confirms the user.
2. `validate(listOpportunitiesSchema)`: query strings arrive as text, and `z.coerce.number()` converts them. Defaults are page 1 and limit 10; limit is capped at 50 so nobody can request a million rows.
3. Controller calls `listPublished({ page, limit })`.
4. Service runs two queries in one transaction:
   - `findMany({ where: { status: "PUBLISHED" }, orderBy: [...], skip: (page - 1) * limit, take: limit, include: ... })`. `skip`/`take` become SQL `OFFSET`/`LIMIT`. `include` also loads skills (through the join table) and sources.
   - `count({ where })` for the total.
5. `toApiShape` flattens `[{ skill: { name } }]` into `["python", ...]`.
6. Response: `{ data: [...], meta: { page, limit, total, totalPages } }`.
7. React stores `result`, renders `OpportunityCard`s, and Previous/Next buttons change `page`. The `useEffect` in `OpportunityList.jsx` depends on `[page]`, so it refetches whenever the page changes.

Why `orderBy` has `id` as a second key: rows created in the same millisecond would otherwise have an undefined order, and a row could appear on two pages or none.

Known limitation: offset pagination gets slower on very large tables and can skip or repeat rows if data changes while someone pages. Cursor pagination is the usual upgrade.

## 12. How an opportunity is created

`POST /api/opportunities` (admin):

1. `authenticate`, then `authorize("ADMIN")`, then `validate(createOpportunitySchema)`.
2. The schema cleans the data: skill names are lower-cased and de-duplicated, `deadline` must be in the future, `applyUrl` must be a URL, `status` defaults to `PUBLISHED`.
3. `createOpportunity` makes one `prisma.opportunity.create` call with **nested writes**:
   - `skills.create[{ skill: { connectOrCreate: ... } }]`: reuse a `Skill` row if the name exists, otherwise create it, and insert the `OpportunitySkill` join row.
   - `sources.create`: insert `OpportunitySource` rows.
   Prisma wraps all of this in a transaction: either everything is saved or nothing is.

Admins cannot be created through the API. The first one comes from `npm run db:seed`, which reads `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from `.env`.

## 13. How to add a new feature (worked outline: "save an opportunity")

1. **Schema:** `SavedOpportunity` already exists. If you changed it, run `npx prisma migrate dev --name something`.
2. **Folder:** `backend/src/modules/saved/` with `saved.routes.js`, `saved.controller.js`, `saved.service.js`, `saved.schemas.js`.
3. **Schemas:** `params: { id: z.coerce.number().int().positive() }`.
4. **Service:** `prisma.savedOpportunity.upsert(...)` using the composite key `userId_opportunityId`; also check the opportunity is published and exists.
5. **Controller:** read `req.user.id` and `req.validated.params.id`, call the service, respond.
6. **Routes:** `router.use(authenticate)`; `PUT /:id`, `DELETE /:id`, `GET /`.
7. **Register** the router in `app.js`: `app.use("/api/saved", savedRoutes)`.
8. **Frontend:** add `src/api/saved.js`, a save button in `OpportunityCard`/`OpportunityDetails`, and fill in the "Saved opportunities" panel on the dashboard.
9. Test with Postman first, then the UI.

## 14. Common problems

| Symptom | Likely cause |
| --- | --- |
| Server exits immediately printing "Invalid environment configuration" | `.env` missing or `JWT_SECRET` shorter than 32 characters |
| `PrismaClientInitializationError` / "did not initialize yet" | Client not generated: run `npx prisma generate` (or `migrate dev`) |
| Cannot connect to the database | Wrong `DATABASE_URL`, PostgreSQL not running, or the database does not exist |
| Login works in Postman but the app stays logged out | You opened the frontend on a different origin than `CLIENT_ORIGIN`, or are bypassing the Vite proxy |
| 403 "Cross-origin request blocked" | The request's `Origin` header differs from `CLIENT_ORIGIN` (check the port) |
| 401 on every request in production | `Secure` cookies need HTTPS; check the proxy forwards the protocol |
| Seed says to set admin credentials | Fill `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env` |
| `bcrypt` fails to install | Needs a prebuilt binary or build tools; use a supported Node LTS version |
