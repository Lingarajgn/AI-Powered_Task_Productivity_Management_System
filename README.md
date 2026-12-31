# FocusFlow — AI-Powered Task & Productivity Management System

FocusFlow is a full-stack task management and productivity application. Users can manage their own tasks, review database-backed productivity analytics, and use an AI assistant to draft descriptions, break down work, suggest priorities, and plan a day.

> This repository contains application source and local development configuration. No deployment is claimed or configured here.

## Problem statement

Task lists often separate planning, deadlines, and progress reporting. Users can lose track of what is urgent, what is complete, and how their work is moving over time. Generic AI tools also lack the user’s current task context and can expose provider credentials if called directly from a browser.

## Project objectives

- Provide a clear, responsive workspace for personal task management.
- Isolate tasks and analytics by authenticated user.
- Keep authentication and AI provider credentials on the server.
- Surface useful progress statistics from MongoDB records.
- Make AI suggestions reviewable and editable before they become tasks.
- Keep the code organized into maintainable frontend and backend modules.

## Key features

- Registration, login, session restoration, logout, and protected routes.
- User-scoped task create, read, update, and delete operations.
- Task search, status/priority/category filters, sorting, and pagination.
- Dashboard cards, recent tasks, upcoming deadlines, and completion progress.
- Analytics charts for weekly activity, status, daily completions, and categories.
- AI task description generation, task breakdown, priority suggestions, and daily planning.
- Gemini provider integration on the server, with a deterministic mock provider for local development.
- Loading, empty, success, and error states across data-backed views.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React 18, Vite, Tailwind CSS 4, React Router, Axios, Lucide React, Recharts |
| Backend | Node.js 20.19+, Express 4, Mongoose |
| Database | MongoDB |
| Authentication | JWT, bcryptjs, HttpOnly cookie, optional bearer-token support |
| AI | Gemini API from the server, or deterministic mock service |
| Security and middleware | Helmet, CORS allowlist, express-rate-limit, dotenv |

## Application architecture

```mermaid
flowchart LR
    Browser[React application] -->|Axios, JSON, credentials| API[Express REST API]
    API --> Auth[JWT authentication middleware]
    API --> Controllers[Controllers]
    Controllers --> Services[Domain services]
    Services -->|Mongoose queries and aggregations| Mongo[(MongoDB)]
    Services -->|Server-side request when Gemini is enabled| Gemini[Gemini API]
    Services -->|Otherwise| Mock[Deterministic mock provider]
```

The browser uses one Axios instance configured with the API base URL, credentials, and request timeout. Express validates the session before private routes. Controllers translate HTTP requests to service calls; services own validation, ownership checks, database work, analytics calculations, and AI provider behavior. The AI service returns a provider-independent response contract, so the frontend does not know which provider generated a suggestion.

## Folder structure

```text
.
├── src/
│   ├── components/       # Layout, shared UI, protected routes, task modal
│   ├── context/          # Authentication state and session restoration
│   ├── pages/            # Login/register, dashboard, tasks, analytics, AI, settings
│   ├── services/         # Axios client and task, analytics, AI API wrappers
│   ├── App.jsx           # Route tree and shared workspace data loading
│   ├── data.js           # Small shared UI helpers
│   └── styles.css        # Tailwind entry and global styles
├── server/
│   ├── src/
│   │   ├── config/       # Environment and MongoDB setup
│   │   ├── controllers/  # HTTP request/response handlers
│   │   ├── middleware/   # Authentication, errors, and 404 handling
│   │   ├── models/       # Mongoose User and Task schemas
│   │   ├── routes/       # Auth, tasks, analytics, AI, and health routes
│   │   ├── services/     # Business logic and provider adapter
│   │   ├── app.js        # Express middleware and route registration
│   │   └── server.js     # Database connection and HTTP startup
│   ├── postman/          # API collections; local environment files are ignored
│   └── .env.example      # Backend configuration template
├── .env.example         # Frontend Vite configuration template
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

## MongoDB schemas

### User

| Field | Type | Notes |
| --- | --- | --- |
| `name` | String | Required, trimmed, 2–80 characters |
| `email` | String | Required, normalized to lowercase, unique index, format validation |
| `password` | String | Required, bcrypt hash, excluded from normal query results |
| `createdAt` | Date | Mongoose-managed creation time |

Passwords are hashed before save with bcryptjs. Authentication selects the password only for credential comparison. API serializers return only public user fields.

### Task

| Field | Type | Notes |
| --- | --- | --- |
| `title` | String | Required, trimmed, maximum 160 characters |
| `description` | String | Optional, maximum 5,000 characters |
| `priority` | String | `Low`, `Medium`, or `High` |
| `status` | String | `Pending`, `In Progress`, or `Completed` |
| `category` | String | Optional, defaults to `General` |
| `dueDate` | Date/null | Optional deadline |
| `completedAt` | Date/null | Set on completion and cleared when reopened |
| `user` | ObjectId | Required reference to the task owner |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

Indexes support user/status/deadline filtering, user/status/completion analytics, and user/creation-date sorting. Queries for an individual task always include both its ID and authenticated owner ID.

## REST API

Private endpoints accept the HttpOnly session cookie. API clients can also send `Authorization: Bearer <token>`. Successful responses use `{ "success": true, "data": ... }`; errors use `{ "success": false, "error": { "code": "...", "message": "..." } }`.

### Authentication

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account and session |
| POST | `/api/auth/login` | Validate credentials and create a session |
| GET | `/api/auth/me` | Return the authenticated public user |
| POST | `/api/auth/logout` | Expire the session cookie |

Registration body: `{ "name": "A User", "email": "user@example.com", "password": "at-least-8-characters" }`. Login body contains `email` and `password`. Passwords are not returned.

### Tasks

All task routes are user-scoped.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/tasks` | Create a task |
| GET | `/api/tasks` | List tasks, optionally filtered and paginated |
| GET | `/api/tasks/:id` | Read one owned task |
| PUT | `/api/tasks/:id` | Replace task fields |
| DELETE | `/api/tasks/:id` | Delete one owned task |

Task body fields are `title`, `description`, `priority`, `status`, `category`, and `dueDate`. List query parameters include `search`, `priority`, `status`, `category`, `sortBy`, `sortOrder`, `page`, and `limit`. `sortBy` accepts `createdAt` or `dueDate`; `sortOrder` accepts `asc` or `desc`. `page` defaults to 1 and `limit` defaults to 100 with a maximum of 100. The response includes `tasks`, `total`, `page`, `limit`, and `pages`.

### Analytics

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/analytics` | Return the authenticated user’s productivity data |

The response contains summary totals, completion percentage, seven UTC daily completion buckets, eight ISO-week activity buckets, status/category distributions, recent tasks, and upcoming deadlines. MongoDB aggregation pipelines group and count task records after matching the authenticated user. Completion percentage is completed tasks divided by total tasks, multiplied by 100. Empty accounts return zero totals and chart buckets.

### AI assistant

| Method | Endpoint | Request fields | Result |
| --- | --- | --- | --- |
| POST | `/api/ai/description` | `title` | `suggestion.description` |
| POST | `/api/ai/breakdown` | `task` | `suggestion.steps[]` |
| POST | `/api/ai/priority` | `title`, optional `description`, optional `deadline` | `suggestion.priority`, `suggestion.explanation` |
| POST | `/api/ai/daily-plan` | No body | `plan.items[]` for the user’s active tasks |

AI inputs are bounded and provider responses are validated. The daily planner loads only that user’s pending and in-progress tasks. Provider timeouts, rate limits, unavailable services, and invalid output map to explicit API errors.

### Health

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/v1/health` | Report API and MongoDB health |

## AI integration and privacy

`server/src/services/aiService.js` is the provider boundary. Set `AI_PROVIDER=mock` for predictable local suggestions without an external request. Set `AI_PROVIDER=gemini` and provide `GEMINI_API_KEY` to enable Gemini. The key stays in the backend environment and is never configured as a `VITE_*` variable. When Gemini is enabled, task content included in a request is sent to Google’s Gemini API; configure this according to your data-handling requirements.

The frontend only calls FocusFlow’s `/api/ai/*` endpoints. It can review and edit suggestions before saving them through the task API.

## Installation and local development

### Requirements

- Node.js 20.19 or newer
- npm
- A local MongoDB server or an authorized MongoDB connection string

### 1. Install dependencies

From the project root:

```bash
npm install
cd server
npm install
```

### 2. Configure environment files

From the root, copy the templates:

```bash
# macOS/Linux
cp .env.example .env
cp server/.env.example server/.env
```

PowerShell:

```powershell
Copy-Item .env.example .env
Copy-Item server/.env.example server/.env
```

Set `JWT_SECRET` in `server/.env` to a private random value of at least 32 bytes. For example, generate one locally with Node:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use a MongoDB URI you control. The sample points to local MongoDB. Never commit either `.env` file.

### 3. Run the backend

In one terminal:

```bash
cd server
npm run dev
```

The API defaults to `http://localhost:5000`. Check `http://localhost:5000/api/v1/health` after MongoDB connects.

### 4. Run the frontend

In another terminal from the project root:

```bash
npm run dev
```

Vite defaults to `http://localhost:5173`. The frontend API URL defaults to `http://localhost:5000/api`; change `VITE_API_URL` in the root `.env` if needed. Keep the frontend origin in the backend `CLIENT_ORIGIN` allowlist. Multiple exact origins can be comma-separated.

### 5. Production build and API collections

```bash
# Frontend production build
npm run build

# Backend syntax check (PowerShell)
Get-ChildItem server/src -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
```

Postman collections for authentication, tasks, and analytics are in `server/postman/`. Their local environment files are ignored. If using Newman, ensure the API and a disposable local database are running first.

## Screenshots

No screenshots are included yet. Add reviewed captures under `docs/screenshots/` and link them here before submission. Suggested captures:

- `dashboard.png` — dashboard with representative task data
- `tasks.png` — search, filters, and task list
- `analytics.png` — charts populated from sample records
- `ai-assistant.png` — edited AI suggestion before saving
- `mobile.png` — narrow viewport layout

Use seeded or synthetic data and avoid showing real user information, tokens, or environment values.

## Major technical decisions

1. **MVC plus service layer:** controllers stay small while domain rules and provider integration remain testable and replaceable.
2. **User-scoped database operations:** ownership is applied in each query, and a foreign user’s task returns 404 to avoid confirming its existence.
3. **HttpOnly cookie with bearer compatibility:** browser requests use credentials and do not store tokens in local storage. Bearer support remains available for API clients.
4. **MongoDB aggregation for analytics:** counts and grouped distributions are derived from persisted tasks rather than duplicated frontend state.
5. **Bounded pagination and AI inputs:** list responses and provider prompts have limits to constrain memory, payload, and provider usage.
6. **Provider-neutral AI contract:** a mock mode supports local development; switching to Gemini does not require frontend changes.
7. **Explicit UTC analytics buckets:** daily and weekly chart boundaries are predictable across server time zones.
8. **No deployment assumptions:** the project documents local setup only and contains no invented service URLs.

## Future enhancements

- Add a backend settings API for profile edits and cross-device preferences.
- Add automated unit, API integration, and browser responsive-layout tests to CI.
- Add a refresh-token/session revocation strategy for longer-lived sessions.
- Add cursor pagination and query-plan monitoring as task volumes grow.
- Add notification delivery and configurable reminder scheduling.
- Add analytics caching or pre-aggregation when measured database load justifies it.
- Add an opt-in data-retention and provider-consent flow for external AI processing.
- Add accessible keyboard navigation and screen-reader audits across all views.

## Suggested Git commit messages

1. `feat: scaffold responsive React workspace and shared UI`
2. `feat: add Express API configuration and MongoDB models`
3. `feat: implement JWT authentication and protected routes`
4. `feat: add user-scoped task CRUD, filters, and pagination`
5. `feat: add MongoDB-backed dashboard analytics`
6. `feat: add provider-based AI productivity assistant`
7. `fix: harden auth validation and standardize API errors`
8. `docs: prepare GitHub project documentation and setup templates`

## Final GitHub submission checklist

- [ ] Set a private, random `JWT_SECRET` outside source control.
- [ ] Confirm root and backend `.env` files are ignored; retain only placeholder templates.
- [ ] Check Postman local environments and test data are not staged.
- [ ] Review dependency versions and run an audit in the intended release environment.
- [ ] Run the frontend production build and API checks with a disposable database.
- [ ] Manually inspect desktop, tablet, and mobile layouts in a browser.
- [ ] Add screenshots under `docs/screenshots/` with synthetic data.
- [ ] Review AI provider data handling before enabling Gemini for real task content.
- [ ] Add a license if the repository is intended for reuse.
- [ ] Initialize/push the repository and add a remote only when you choose the destination.
- [ ] Do not add deployment claims or URLs until a deployment exists.

## Technical interview questions and answers

1. **How is a task isolated to its owner?** Every task lookup, update, and delete filters by both task ID and the authenticated user ID from the verified JWT. A foreign task is reported as not found.
2. **Why hash passwords with bcrypt?** Bcrypt stores a salted, deliberately expensive one-way hash, which slows offline guessing if password records are exposed. The application never returns the password field.
3. **Why use an HttpOnly cookie?** Browser JavaScript cannot read it, reducing token theft through some XSS paths. `SameSite=Lax`, `Secure` in production, and an explicit CORS allowlist support the browser session model.
4. **Why does the API also accept bearer tokens?** It keeps non-browser clients and API tools usable. Browser code uses the cookie-based Axios configuration.
5. **How are task inputs validated?** The service rejects unknown fields, checks types and length bounds, validates enum values, and converts acceptable due dates before persistence.
6. **What does PUT mean in this task API?** It replaces task fields. Omitted optional fields return to their documented defaults, so clients send the full editable task payload.
7. **How does task pagination work?** The service validates page and limit, caps limit at 100, applies sort/skip/limit in MongoDB, and returns total and page metadata.
8. **How is completion percentage calculated?** MongoDB counts completed and total user tasks; the service returns completed divided by total times 100, with zero for an empty account.
9. **Why use MongoDB aggregation for charts?** Grouping and conditional counting happen close to persisted data and avoid transferring every task to the browser for analytics.
10. **How is an overdue task defined?** It has a due date before the current time and a status other than Completed.
11. **How is a completion date tracked?** `completedAt` is set when a task enters Completed and cleared when reopened. Older completed records fall back to `updatedAt`, which makes their historical completion date approximate.
12. **How can the AI provider be changed?** Provider selection and request/response validation are in the backend AI service. The frontend depends on FocusFlow’s stable endpoint response shape.
13. **What happens if Gemini is rate-limited or slow?** Rate limits map to HTTP 429 and timeouts to 504. Provider failures are returned without exposing the API key or raw provider internals.
14. **How are duplicate emails handled?** The email is normalized and protected by a unique MongoDB index. Duplicate-key errors become HTTP 409.
15. **How would you scale the API across multiple instances?** Use a shared rate-limit store, deploy behind a correctly configured proxy, add monitoring, and evaluate indexed query plans and database capacity. Analytics may need caching or pre-aggregation at much larger task volumes.

