# SupportHub

**Smart Complaint & Support Ticket Management System** — a full-stack MERN application (MongoDB, Express, React, Node.js).
Built for the Frigga Cloud Software Developer Intern technical assessment.

## Problem statement

Customers raise complaints by email, chat and phone, so issues get lost, nobody knows who owns them, and users cannot see progress. Support teams lack one place to prioritise, assign and resolve tickets.

## Objectives

- Let users submit complaints and track them through *Pending → In Progress → Resolved*.
- Give administrators one dashboard to triage, prioritise, assign and resolve every ticket.
- Allow users and admins to communicate on each ticket.
- Keep the system secure (JWT, role-based access, ownership checks) and maintainable (MVC, validation, central error handling).

## Features

**Users:** register / login / logout · create, edit, delete own tickets · search, filter (status, priority), paginate · dashboard with live counts · ticket detail with history timeline · comment thread with admin replies · profile.

**Admins:** dashboard (total / pending / in-progress / resolved / high-priority / registered users) · view & search all tickets · change status, priority, assignee inline · one-click resolve · view all users with ticket counts · full per-ticket change history.

**Platform:** bcrypt password hashing · JWT auth with expiry · role-based authorization · ownership verification on every ticket/comment API · input validation · central error handling · rate-limited auth endpoints · Helmet + CORS whitelist · atomic unique ticket IDs (`TKT-000001`) · one-time protected admin bootstrap.

## Technologies

| Layer | Stack |
|---|---|
| Frontend | React 18, Vite, React Router 6, Axios, plain CSS (blue/white theme, responsive) |
| Backend | Node.js, Express 4, Mongoose 8, bcryptjs, jsonwebtoken, express-rate-limit, helmet, cors |
| Database | MongoDB Atlas |
| Testing | Jest, Supertest, mongodb-memory-server, Postman collection |
| Deployment | Vercel (frontend), Render (backend), MongoDB Atlas |

## Architecture

```mermaid
flowchart LR
  B[Browser<br/>React + Vite] -- "HTTPS / JSON + Bearer JWT" --> A[Express API]
  subgraph API [Backend - MVC]
    A --> M[Middleware<br/>helmet, cors, rate limit,<br/>protect, authorize]
    M --> R[Routes] --> C[Controllers] --> V[Validators/utils]
    C --> D[(Mongoose models)]
  end
  D -- "mongodb+srv" --> DB[(MongoDB Atlas<br/>users, tickets, comments, counters)]
  A --> E[Central error handler]
```

## Folder structure

```
SupportHub/
├── backend/
│   ├── app.js                 # Express app (CORS, helmet, routes, error handling)
│   ├── server.js              # Entry point: env check, DB connect, listen
│   ├── config/db.js           # MongoDB connection
│   ├── controllers/           # auth, ticket, comment, admin
│   ├── middleware/            # authMiddleware (protect/authorize), errorMiddleware, rateLimiter
│   ├── models/                # User, Ticket, Comment, Counter
│   ├── routes/                # authRoutes, ticketRoutes, commentRoutes, adminRoutes
│   ├── utils/                 # ApiError, asyncHandler, validators, query helpers, constants
│   ├── tests/                 # unit.test.js, api.test.js
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/        # Layout (Navbar+Sidebar), UI (cards, table, search, pagination),
│   │   │                      # Badges, TicketForm, TicketFilters, Comments, ProtectedRoute, Feedback
│   │   ├── context/           # AuthContext, ToastContext
│   │   ├── pages/             # Auth, User, TicketDetails, Admin, Profile
│   │   ├── services/api.js    # centralized Axios instance + API functions
│   │   └── utils/
│   ├── vercel.json
│   └── .env.example
├── postman/SupportHub.postman_collection.json
├── render.yaml
├── CODE0_USAGE.md
└── README.md
```

## Database schemas

**users** — `username` (3-30), `email` (unique, lowercase), `password` (bcrypt hash, `select:false`), `role` (`user|admin`), `createdAt`

**tickets** — `ticketId` (unique, `TKT-000001`), `title` (3-120), `description` (10-2000), `category` (Technical Support | Account Issues | Billing | General Complaint | Other), `priority` (Low | Medium | High), `status` (Pending | In Progress | Resolved), `createdBy` → User, `assignedTo` → User (admin) or null, `history[]` (`action, from, to, by, at`), `createdAt`, `updatedAt`. Indexes: `ticketId` unique, `createdBy`, `{status, priority}`.

**comments** — `ticket` → Ticket, `user` → User, `text` (1-1000), `createdAt`. Index `{ticket, createdAt}`.

**counters** — `_id` (sequence name), `seq`. Incremented with an atomic `findOneAndUpdate` so concurrent ticket creation never produces duplicate IDs.

## API documentation

All responses are JSON: `{ "success": true, "message"?, "data": {...} }` or `{ "success": false, "message", "errors"? }`.
Protected routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/health` | public | Service + DB status |
| POST | `/api/auth/register` | public | Register (always role `user`) |
| POST | `/api/auth/login` | public | Login → `{user, token}` |
| POST | `/api/auth/setup-admin` | secret header, only while no admin exists | One-time admin bootstrap |
| POST | `/api/auth/logout` | auth | Stateless logout (client drops token) |
| GET | `/api/auth/me` | auth | Current user |
| POST | `/api/tickets` | auth | Create ticket |
| GET | `/api/tickets` | auth | Own tickets (admins: all). Query: `search, status, priority, category, page, limit` |
| GET | `/api/tickets/stats` | auth | Counts for own tickets |
| GET | `/api/tickets/:id` | owner/admin | Ticket + history |
| PUT | `/api/tickets/:id` | owner/admin | Update (users: title/description/category only; not once resolved) |
| DELETE | `/api/tickets/:id` | owner/admin | Delete ticket + its comments |
| POST | `/api/comments/:ticketId` | owner/admin | Add comment |
| GET | `/api/comments/:ticketId` | owner/admin | List comments (oldest first) |
| GET | `/api/admin/dashboard` | admin | Stats + latest tickets |
| GET | `/api/admin/tickets` | admin | All tickets; adds `assignedTo` filter (`unassigned` or user id) |
| GET | `/api/admin/users` | admin | Users with ticket counts; `search, role, page, limit` |
| PATCH | `/api/admin/tickets/:id/status` | admin | `{status}` |
| PATCH | `/api/admin/tickets/:id/priority` | admin | `{priority}` |
| PATCH | `/api/admin/tickets/:id/assign` | admin | `{assignedTo: adminId \| null}` |

Status codes: 200/201 success · 400 validation / invalid ObjectId · 401 missing/invalid/expired token · 403 forbidden · 404 not found (also returned when a user requests someone else's ticket, so existence isn't leaked) · 409 duplicate · 429 rate limited · 500 generic error (no internals leaked).

A ready-made Postman collection is in `postman/` (import it, set `adminSetupSecret`, run folders top to bottom).

## Installation

Prerequisites: Node.js 18+ and a MongoDB Atlas cluster (free tier is fine).

```bash
git clone <your-repo-url> SupportHub
cd SupportHub
npm run install:all        # installs backend + frontend deps
```

## Environment configuration

`backend/.env` (copy from `.env.example`; **never commit it**):

```
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/supporthub?retryWrites=true&w=majority
JWT_SECRET=<long random string, 32+ chars>
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
ADMIN_SETUP_SECRET=<another long random string>
```

`frontend/.env`:

```
VITE_API_URL=http://localhost:5000/api
```

Generate secrets with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

In Atlas: create a database user, and under *Network Access* allow your IP (for Render use `0.0.0.0/0`, protected by the DB user's credentials).

## Running the backend

```bash
npm run dev:backend        # nodemon, http://localhost:5000
# or: cd backend && npm start
```

Create the first administrator (works once, then the route returns 404):

```bash
curl -X POST http://localhost:5000/api/auth/setup-admin \
  -H "Content-Type: application/json" \
  -H "x-setup-secret: <ADMIN_SETUP_SECRET>" \
  -d '{"username":"admin","email":"admin@example.com","password":"ChangeMe123"}'
```

## Running the frontend

In a second terminal (both run simultaneously):

```bash
npm run dev:frontend       # http://localhost:5173
```

Production build check: `npm run build:frontend`.

## Screenshots

> Add your own screenshots to `docs/screenshots/` after running the app locally, then reference them here. (None are bundled because they must come from your running instance.)

- `docs/screenshots/login.png`
- `docs/screenshots/user-dashboard.png`
- `docs/screenshots/ticket-details.png`
- `docs/screenshots/admin-dashboard.png`
- `docs/screenshots/manage-tickets.png`

## Testing

```bash
npm test                   # runs backend Jest suites
```

- `backend/tests/unit.test.js` — validators, query builders, role middleware, error handler, password-hash stripping, expired-JWT behaviour.
- `backend/tests/api.test.js` — end-to-end API tests against a real in-memory MongoDB (`mongodb-memory-server`, which downloads a `mongod` binary on first run, so it needs internet access): registration, duplicate email, login, invalid credentials, expired/forged tokens, admin bootstrap lock, ticket CRUD, concurrent unique IDs, search/filter/pagination, ownership isolation, admin-field protection, comments authorization, admin APIs, history, DB verification of every create/update/delete.
- Postman: import `postman/SupportHub.postman_collection.json`.
- Frontend: `npm run build:frontend` verifies the production build.

> Record your own run results here after executing the suites on your machine.

## Known limitations

- Logout is stateless: the JWT stays valid until it expires (default 1 day); there is no server-side token revocation or refresh-token flow.
- Token is stored in `localStorage` (simple, but exposed to XSS); httpOnly cookies would be stronger.
- No email notifications, file attachments, or real-time updates (comments require refresh/reload of the thread).
- Admin users can only be created via the one-time bootstrap; there is no UI to promote/demote users or to reset passwords.
- Tickets can only be assigned to administrators.
- Search uses case-insensitive regex, which is fine for small/medium data but not scalable; a MongoDB text/Atlas Search index would be better.
- Rate limiting is in-memory per instance (not shared across multiple servers).
- No automated frontend/component tests; the UI has been build-checked only.

## Future enhancements

Refresh tokens + httpOnly cookies · email notifications · file attachments · WebSocket live comments · SLA timers · admin role management · password reset · audit log UI · React Testing Library + Playwright E2E · Atlas Search.

## Deployment

**Database (MongoDB Atlas):** create a cluster, a DB user and a network rule; copy the connection string.

**Backend (Render):** New → Web Service (or use `render.yaml` blueprint), root directory `backend`, build `npm install`, start `npm start`, health check `/api/health`. Set env vars: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `ADMIN_SETUP_SECRET`, `CLIENT_URL=https://<your-vercel-domain>` (comma-separate multiple origins; no trailing slash).

**Frontend (Vercel):** import the repo, root directory `frontend`, framework Vite, build `npm run build`, output `dist`. Set `VITE_API_URL=https://<your-render-service>.onrender.com/api`. `vercel.json` rewrites all routes to `index.html` for React Router.

After deploying: open `https://<render>/api/health`, run the `setup-admin` curl against the Render URL, then test the full flow on the Vercel URL. Render's free tier sleeps when idle, so the first request can take ~30-60 s.

> Deployment has **not** been performed or tested as part of this repository's creation; verify it yourself before claiming it works.

## Code0 development experience

See [CODE0_USAGE.md](./CODE0_USAGE.md). It is a template: fill it with your real Code0 sessions (actual prompts and what you verified) before submitting.
