# Task Manager API

**DecodeLabs Full Stack Development — Project 2: Backend API Development**
*"Project 1 was the skin. Project 2 is the life."*

A production-grade RESTful API built with **Express.js** and **MongoDB/Mongoose**, implementing every principle from the Project 2 specification: semantic status codes, two-layer validation ("The Gatekeeper Rule"), RESTful noun-based routing, centralized error handling, rate limiting, and graceful shutdown.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Response Envelope](#response-envelope)
- [HTTP Status Codes Used](#http-status-codes-used)
- [Validation: The Gatekeeper Rule](#validation-the-gatekeeper-rule)
- [Architecture Notes](#architecture-notes)
- [Testing the API](#testing-the-api)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js (≥18) |
| Framework | Express.js |
| Database | MongoDB + Mongoose ODM |
| Security | Helmet, CORS, express-rate-limit |
| Logging | Morgan |
| Config | dotenv |

---

## Project Structure

```
task-api/
├── config/
│   └── db.js                 # MongoDB connection + resilience handling
├── controllers/
│   └── taskController.js     # IPO model: Input → Process → Output
├── middleware/
│   ├── validateTask.js       # Semantic validation (Gatekeeper, layer 2)
│   ├── errorHandler.js       # Centralized error → status code translation
│   └── rateLimiter.js        # Circuit breaker / abuse protection
├── models/
│   └── Task.js                # Mongoose schema (Syntactic validation, layer 1)
├── routes/
│   ├── taskRoutes.js          # RESTful noun-based endpoints
│   └── healthRoutes.js        # Vital-sign / uptime check
├── utils/
│   ├── apiResponse.js         # Predictable JSON envelope helper
│   ├── ApiError.js            # Status-code-aware error class
│   ├── asyncHandler.js        # Removes repetitive try/catch
│   └── seed.js                # Sample data seeder
├── app.js                     # Express app / API Gateway ("Brain Stem")
├── server.js                  # Entry point, graceful shutdown
├── package.json
├── .env.example
└── README.md
```

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and set your MongoDB connection string (local or Atlas):

```env
MONGO_URI=mongodb://127.0.0.1:27017/taskmanager
```

### 3. (Optional) Seed sample data

```bash
npm run seed
```

### 4. Run the server

```bash
# Development (auto-restart on file change)
npm run dev

# Production
npm start
```

The API will be live at `http://localhost:5000`. Visit `http://localhost:5000/` for a self-documenting endpoint index, or `http://localhost:5000/api/health` for a vital-sign check.

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Port the server listens on | `5000` |
| `NODE_ENV` | `development` \| `production` | `development` |
| `MONGO_URI` | MongoDB connection string | — (required) |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in ms | `900000` (15 min) |
| `RATE_LIMIT_MAX` | Max requests per window per IP | `100` |

---

## API Reference

Base URL: `/api/v1/tasks`

### `GET /api/v1/tasks`
Retrieve all tasks. Supports filtering, search, sorting, and pagination via query params.

| Query Param | Type | Example | Description |
|---|---|---|---|
| `status` | string | `?status=pending` | Filter by `pending`, `in-progress`, `completed` |
| `priority` | string | `?priority=high` | Filter by `low`, `medium`, `high` |
| `search` | string | `?search=api` | Case-insensitive title search |
| `page` | number | `?page=2` | Pagination page (default `1`) |
| `limit` | number | `?limit=20` | Results per page (default `10`, max `100`) |
| `sort` | string | `?sort=-createdAt` | Mongoose sort string |

**Example Request:**
```bash
curl "http://localhost:5000/api/v1/tasks?status=pending&limit=5"
```

**Example Response — `200 OK`:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "66a1f2c3e4b0a1b2c3d4e5f6",
      "title": "Add rate limiting",
      "description": "Protect endpoints from abuse.",
      "status": "pending",
      "priority": "medium",
      "completed": false,
      "tags": ["security"],
      "createdAt": "2026-06-10T08:12:00.000Z",
      "updatedAt": "2026-06-10T08:12:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 5, "total": 1, "totalPages": 1 }
}
```

---

### `GET /api/v1/tasks/:id`
Retrieve a single task by its MongoDB ObjectId.

**Example Response — `200 OK`:**
```json
{ "success": true, "data": { "_id": "...", "title": "...", "...": "..." } }
```

**Error — `404 Not Found`:**
```json
{ "success": false, "error": { "message": "Task with id '...' was not found", "code": "NOT_FOUND" } }
```

**Error — `400 Bad Request`** (malformed id, e.g. `not-a-real-id`):
```json
{ "success": false, "error": { "message": "'not-a-real-id' is not a valid task id", "code": "INVALID_ID" } }
```

---

### `POST /api/v1/tasks`
Create a new task.

**Request Body:**
```json
{
  "title": "Deploy to production",
  "description": "Push to Render and connect MongoDB Atlas.",
  "status": "pending",
  "priority": "high",
  "dueDate": "2026-07-01T00:00:00.000Z",
  "tags": ["devops"]
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | string | ✅ | 3–120 characters |
| `description` | string | — | max 1000 characters |
| `status` | string | — | `pending` \| `in-progress` \| `completed` (default `pending`) |
| `priority` | string | — | `low` \| `medium` \| `high` (default `medium`) |
| `dueDate` | ISO date string | — | |
| `tags` | string[] | — | max 10 tags |

**Success — `201 Created`:**
```json
{ "success": true, "data": { "_id": "...", "title": "Deploy to production", "...": "..." } }
```

**Error — `400 Bad Request`** (validation failure):
```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "code": "VALIDATION_ERROR",
    "details": ["title is required and must be at least 3 characters long"]
  }
}
```

---

### `PUT /api/v1/tasks/:id`
Update an existing task. Partial updates are allowed — only send the fields you want to change (body cannot be empty).

**Request Body (example — partial update):**
```json
{ "priority": "low", "status": "in-progress" }
```

**Success — `200 OK`** → returns the updated document.
**Error — `400 Bad Request`** → empty body or invalid field values.
**Error — `404 Not Found`** → no task with that id.

---

### `PATCH /api/v1/tasks/:id/status`
Convenience endpoint to update **only** the status field (keeps `completed` boolean in sync automatically).

**Request Body:**
```json
{ "status": "completed" }
```

**Success — `200 OK`:**
```json
{ "success": true, "data": { "_id": "...", "status": "completed", "completed": true, "...": "..." } }
```

---

### `DELETE /api/v1/tasks/:id`
Remove a task permanently.

**Success — `204 No Content`** (empty body, per spec).
**Error — `404 Not Found`** → task doesn't exist.

---

### `GET /api/v1/tasks/stats/summary`
Aggregate task counts by status — a small "Portfolio Impact (Beyond CRUD)" demonstration of MongoDB's aggregation pipeline.

**Success — `200 OK`:**
```json
{ "success": true, "data": { "pending": 3, "in-progress": 2, "completed": 4, "total": 9 } }
```

---

### `GET /api/health`
Vital-sign endpoint for uptime/monitoring.

**Success — `200 OK`:**
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "uptimeSeconds": 1432,
    "database": "connected",
    "timestamp": "2026-06-14T10:00:00.000Z"
  }
}
```

---

## Response Envelope

Every response — success or failure — follows the same predictable shape, per the spec's *"Don't force the client to guess"* principle:

**Success:**
```json
{ "success": true, "data": { /* payload */ }, "meta": { /* optional pagination etc. */ } }
```

**Error:**
```json
{
  "success": false,
  "error": {
    "message": "Human-readable explanation",
    "code": "MACHINE_READABLE_CODE",
    "details": ["optional array of field-level issues"]
  }
}
```

---

## HTTP Status Codes Used

| Code | Meaning | Used When |
|---|---|---|
| `200` | OK | Successful GET / PUT / PATCH |
| `201` | Created | Successful POST |
| `204` | No Content | Successful DELETE |
| `400` | Bad Request | Validation failure, malformed id, malformed JSON, empty update body |
| `404` | Not Found | Resource doesn't exist, or route doesn't exist |
| `429` | Too Many Requests | Rate limit exceeded |
| `500` | Internal Server Error | Unhandled/unexpected errors |

---

## Validation: The Gatekeeper Rule

> *"Never Trust the Client."*

This API enforces **two independent validation layers**, exactly as specified:

1. **Syntactic Validation** (`middleware/validateTask.js`) — runs first, at the route level. Checks that the request *shape* is correct (types, required fields, enum membership, valid date strings) and fails fast with a clean `400` before touching the database.
2. **Semantic Validation** (`models/Task.js` — the Mongoose schema) — the database's own integrity rules (string length, enum constraints) act as a second, defense-in-depth layer in case anything ever calls the model directly (e.g. a future internal script or seed job).

Malformed MongoDB ObjectIds in `:id` route params are also caught **before** they reach Mongoose (`validateObjectId` middleware), turning what would otherwise be an ugly `CastError` → `500` into a clean `400 Bad Request`.

---

## Architecture Notes

- **API Gateway / "Brain Stem"** (`app.js`): centralizes cross-cutting concerns (Helmet security headers, CORS, body parsing, rate limiting, logging) before requests are routed to resource-specific route modules — mirroring the spec's *Gateway Architecture* principle.
- **Statelessness & Resilience**: `server.js` implements graceful shutdown on `SIGINT`/`SIGTERM`, and safety nets for `unhandledRejection` / `uncaughtException` so the process can be restarted cleanly by a process manager (PM2, Docker, Render) without leaving connections hanging.
- **Circuit Breaker**: `middleware/rateLimiter.js` isolates abusive traffic with a sliding window, returning `429` instead of letting load cascade into the database.
- **DX (Developer Experience)**: every endpoint is documented above with copy-pasteable example requests/responses — "if it isn't documented, it doesn't exist."

---

## Testing the API

With the server running, try these with `curl` (or import into Postman/Insomnia):

```bash
# Create a task
curl -X POST http://localhost:5000/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Learn REST APIs","priority":"high"}'

# List all tasks
curl http://localhost:5000/api/v1/tasks

# Get one task (replace :id)
curl http://localhost:5000/api/v1/tasks/<id>

# Update status only
curl -X PATCH http://localhost:5000/api/v1/tasks/<id>/status \
  -H "Content-Type: application/json" \
  -d '{"status":"completed"}'

# Delete a task
curl -X DELETE http://localhost:5000/api/v1/tasks/<id>

# Trigger a validation error (title too short)
curl -X POST http://localhost:5000/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"ab"}'
```

---

## Core Mandates

> Build with Integrity. Validate Everything. Communicate Clearly. Respect the Architecture.

---

**Author:** Abaidullah Ghouri — Full Stack Developer & Data Scientist
**Program:** DecodeLabs Industrial Training Kit, Batch 2026
