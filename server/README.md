# FocusFlow API

## Requirements
Node.js 20.19+, npm, and a local or hosted MongoDB instance.

## Setup (PowerShell)
```powershell
cd server
npm install
Copy-Item .env.example .env
npm run dev
```
Set JWT_SECRET to a random value of at least 32 bytes and edit MONGODB_URI if needed. CLIENT_ORIGIN accepts a comma-separated list of exact frontend origins. Visit http://localhost:5000/api/v1/health. HTTP 200 means MongoDB is connected. The app connects to MongoDB before listening.

## Configuration
NODE_ENV selects error output mode. PORT defaults to 5000. MONGODB_URI defaults to mongodb://127.0.0.1:27017/focusflow. CLIENT_ORIGIN defaults to http://localhost:5173. Keep .env out of version control.

## File map
- src/server.js starts the DB connection and HTTP listener.
- src/app.js configures Express and attaches middleware/routes.
- src/config/env.js loads dotenv and validates PORT.
- src/config/database.js opens the Mongoose connection.
- src/models/User.js validates user details, uniquely indexes email, hashes passwords, and exposes password comparison.
- src/models/Task.js validates task fields and adds timestamps and query indexes.
- src/controllers/healthController.js returns the health HTTP response.
- src/routes/healthRoutes.js maps the health route.
- src/services/healthService.js reports database state.
- src/middleware/notFound.js and errorHandler.js create consistent 404 and error responses.
- .env.example lists local environment settings.

## Authentication API

- POST /api/auth/register creates an account. Send JSON with name, email, and password. It returns 201, a public user object, and an access token.
- POST /api/auth/login checks email and password and returns 200 with a public user object and access token.
- GET /api/auth/me requires a valid session and returns the authenticated user's public information.
- POST /api/auth/logout clears the browser session cookie.

The API sets a 15-minute HttpOnly, SameSite=Lax cookie for browser sessions. API clients can also send the returned token as Authorization: Bearer <token>. Passwords are bcrypt-hashed. JWT_SECRET must be a random value of at least 32 bytes and must remain private.

## Postman checks

The Postman collection is in postman/FocusFlow Auth.postman_collection.json. The local environment file is ignored by Git and contains a disposable test identity plus an already expired signed token. With the API running, run the collection through Newman from this directory:

    npx --yes newman run "postman/FocusFlow Auth.postman_collection.json" --environment "postman/FocusFlow Local Auth.postman_environment.json"

The collection checks missing fields, registration, duplicate email, invalid credentials, login, authenticated user lookup, expired tokens, logout, and access after logout.

## Authentication file responsibilities

- src/controllers/authController.js validates auth input, issues cookies, and returns safe user data.
- src/routes/authRoutes.js exposes the register, login, me, and logout endpoints and limits repeated auth attempts.
- src/middleware/authenticate.js validates bearer tokens or the HttpOnly cookie and handles expired tokens.
- src/services/authService.js signs access tokens and selects public user fields.
- src/context/AuthContext.jsx restores the current session and exposes login, registration, and logout to React.
- src/services/apiClient.js configures Axios to include the session cookie.
- src/components/ProtectedRoute.jsx guards private pages and redirects guests to sign in.
- src/pages/AuthPage.jsx connects the login and registration forms to the backend.
- postman/FocusFlow Auth.postman_collection.json contains the API checks.

## Task API

All task routes require the authenticated session cookie or an Authorization Bearer token. Tasks are always queried and changed using both the task ID and the authenticated user ID. A task owned by another account returns 404.

- POST /api/tasks creates a task with title, description, priority, status, category, and dueDate.
- GET /api/tasks lists the signed-in user's tasks. It accepts `page` (default 1) and `limit` (default 100, maximum 100) and returns `total`, `page`, `limit`, and `pages` alongside `tasks`.
- GET /api/tasks/:id returns one task owned by the signed-in user.
- PUT /api/tasks/:id replaces task fields. A non-empty title is required. Omitted optional fields return to their defaults.
- DELETE /api/tasks/:id removes one task owned by the signed-in user.

The list route accepts search, priority, status, category, sortBy, sortOrder, page, and limit. Search matches task titles. sortBy accepts createdAt or dueDate, and sortOrder accepts asc or desc. Valid priority values are Low, Medium, and High. Valid status values are Pending, In Progress, and Completed.

The React task API calls live in src/services/taskService.js. The task page sends debounced searches and filters to the API. The create and edit dialog uses src/components/TaskModal.jsx, and task list state is loaded from the database in src/App.jsx.

## Task Postman checks

The task collection is postman/FocusFlow Tasks.postman_collection.json. Its local environment is ignored by Git. With the API running, run:

    npx --yes newman run "postman/FocusFlow Tasks.postman_collection.json" --environment "postman/FocusFlow Local Tasks.postman_environment.json"

The collection checks unauthenticated access, validation, CRUD, title search, filters, due-date sorting, missing IDs, and cross-account access.

## Productivity analytics

GET /api/analytics requires the authenticated session and returns task counts, completion percentage, seven daily completion buckets, eight weekly buckets, category counts, recent tasks, and upcoming deadlines. Every aggregation and query matches the authenticated user's ObjectId.

The summary uses a MongoDB aggregation pipeline with a user match followed by conditional sums for completed, pending, in-progress, and overdue tasks. Completion percentage is completed divided by total, multiplied by 100 and rounded to one decimal. An empty task list returns zero values.

Daily completions group completed tasks by UTC calendar day for the most recent seven days. Weekly productivity groups task creation and completion counts by ISO week for the most recent eight weeks. Category distribution groups by category and conditionally counts each status. Recent tasks and upcoming deadlines use user-scoped Mongoose queries and sorting.

Task.completedAt is set when a task enters Completed and cleared when it is reopened. Older completed records with no completedAt use updatedAt as a fallback, so historical dates for those records are approximate. The React dashboard cards and Recharts charts use only this API response. No chart series are hardcoded.

The Postman collection is postman/FocusFlow Analytics.postman_collection.json. Run it with the ignored local environment file using Newman:

    npx --yes newman run "postman/FocusFlow Analytics.postman_collection.json" --environment "postman/FocusFlow Local Analytics.postman_environment.json"

## AI Productivity Assistant

All AI routes require the normal JWT session cookie or bearer token. The browser calls the same API client and never receives a provider key.

| Method | Endpoint | Request | Response |
| --- | --- | --- | --- |
| POST | `/api/ai/description` | `{ "title": "Prepare a project review" }` | `{ "suggestion": { "description": "..." } }` |
| POST | `/api/ai/breakdown` | `{ "task": "Launch a product website" }` | `{ "suggestion": { "steps": ["..."] } }` |
| POST | `/api/ai/priority` | `{ "title": "...", "description": "...", "deadline": "ISO date or null" }` | `{ "suggestion": { "priority": "High", "explanation": "..." } }` |
| POST | `/api/ai/daily-plan` | no body | `{ "plan": { "items": [{ "taskId": "...", "suggestedTime": "...", "reason": "...", "task": {} }] }` |

Set `AI_PROVIDER=gemini` and `GEMINI_API_KEY` in the backend environment to use Gemini. `GEMINI_MODEL` and `AI_TIMEOUT_MS` are configurable. With `AI_PROVIDER=mock` (the `.env.example` default), deterministic local suggestions are returned and no external request is made. Provider selection and response validation live in `src/services/aiService.js`, so routes and frontend response contracts do not depend on Gemini.

Inputs are validated and bounded before a provider call. Provider responses are checked against the expected shape. Timeouts return 504, provider rate limits return 429, unavailable provider errors return a safe 502, and missing server configuration returns 503. Daily planning queries only the authenticated user's pending and in-progress tasks, with at most 100 considered and 8 returned.
