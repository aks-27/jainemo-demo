# DSA Sheet — System Design Document

> **Last updated:** 2026-03-24
> **Stack:** MERN (MongoDB · Express · React · Node.js)
> **Target scale:** 10 000 – 50 000 active users

---

## 1. High-Level System Design (HLD)

### Architecture Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                        CLIENT (React SPA)                        │
│  Vite · React 18 · React Router v6 · Tailwind · Axios          │
│  Context API (Auth + Progress) · react-hot-toast               │
└────────────────────────────┬─────────────────────────────────────┘
                             │ HTTPS  +  X-Request-ID header
                             │ (JWT Bearer Token)
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│                  LOAD BALANCER (AWS ALB / Nginx)                 │
│         Health checks · SSL Termination · Round-robin           │
└────────────────────────────┬─────────────────────────────────────┘
                             │
           ┌─────────────────┼─────────────────┐
           ▼                 ▼                 ▼
┌───────────────────────────────────────────────────────┐
│              Express API Server (Node.js 20 LTS)      │
│                                                       │
│  ① Correlation ID   → injects X-Request-ID            │
│  ② Request Timeout  → 30 s hard limit                 │
│  ③ Rate Limiter     → per-route IP limits             │
│  ④ Auth Middleware  → JWT verify + 5 s DB timeout     │
│  ⑤ Circuit Breaker  → wraps every MongoDB call        │
│  ⑥ Error Handler    → maps errors + logs correl. ID   │
└───────────────────────┬───────────────────────────────┘
                        │
          ┌─────────────┴──────────────┐
          ▼                            ▼
┌──────────────────┐        ┌──────────────────────┐
│   MongoDB Atlas  │        │   Redis ElastiCache  │
│   M10+ (Primary  │        │   (Sessions, caching,│
│   + 2 Replicas)  │        │   rate-limit counters│
└──────────────────┘        └──────────────────────┘
```

### Request Flow

1. **Static Assets** → Served from CDN (CloudFront) → React SPA loads in browser
2. **Every request** → Correlation ID middleware assigns `X-Request-ID` (UUID), echoed in response header
3. **Login Request** → Rate limiter (20/15min) → Express → Validates credentials → MongoDB → Returns JWT pair
4. **Protected API Call** → Client attaches `Authorization: Bearer <accessToken>` → Auth middleware (5 s DB timeout) → Circuit breaker wraps DB call → Returns data
5. **Token Expiry** → Client interceptor catches 401 `TOKEN_EXPIRED` → Sends validated refresh token to `/api/auth/refresh` → Gets new token pair → Retries original request transparently
6. **Progress Toggle** → ObjectId validated at route layer → Optimistic UI update → Circuit breaker executes upsert → Confirm or rollback
7. **Slow / hanging request** → 30 s request timeout fires → 503 returned with `REQUEST_TIMEOUT` code before Node event loop stalls
8. **DB failures** → Circuit breaker trips after 5 consecutive 5xx failures → subsequent requests fail-fast with 503 for 30 s cooldown → auto-recovers via HALF_OPEN probe

---

## 2. Authentication Mechanism

### JWT Dual-Token Strategy

```
Login
  │
  ├─► Access Token  (15 min TTL) — stateless, stored in memory/localStorage
  └─► Refresh Token (7 day TTL)  — stored in DB, invalidated on logout
```

- **Access Token**: Short-lived. Used on every API request. If stolen, expires quickly.
- **Refresh Token**: Long-lived. Used only to get new access tokens. Stored server-side (can be revoked).
- **Rotation**: Each refresh cycle issues a new refresh token (old one invalidated). Detects token theft.
- **Validation on refresh**: Body-level regex `/^[\w-]+\.[\w-]+\.[\w-]+$/` rejects malformed tokens before any DB call.
- **Brute Force Protection**: Rate limiter on `/api/auth/login`, `/api/auth/register`, and `/api/auth/refresh` — 20 req/15min per IP.

---

## 3. Database Schema (LLD)

### Collections

#### `users`
```json
{
  "_id": ObjectId,
  "name": "John Doe",
  "email": "john@example.com",          // unique index
  "password": "$2b$12$...",             // bcrypt(12 rounds)
  "role": "student | admin",
  "refreshToken": "...",                // stored token (rotation on each refresh)
  "isActive": true,
  "lastLogin": ISODate,
  "createdAt": ISODate,
  "updatedAt": ISODate
}
// Indexes: email(unique), createdAt(desc)
```

#### `topics`
```json
{
  "_id": ObjectId,
  "name": "Arrays",
  "slug": "arrays",                     // unique index
  "description": "...",
  "icon": "📊",
  "order": 1,                           // display order
  "totalProblems": 10,                  // denormalized count
  "isActive": true,
  "createdAt": ISODate
}
// Indexes: slug(unique), order(asc)
```

#### `problems`
```json
{
  "_id": ObjectId,
  "topicId": ObjectId,                  // ref: topics
  "title": "Two Sum",
  "slug": "two-sum",                    // unique index
  "subtopic": "Hashing",
  "difficulty": "Easy | Medium | Hard",
  "description": "...",
  "resources": {
    "youtube": "https://...",
    "leetcode": "https://leetcode.com/...",
    "codeforces": "https://codeforces.com/...",
    "article": "https://geeksforgeeks.org/..."
  },
  "tags": ["array", "hash-map"],
  "order": 1,
  "isActive": true
}
// Indexes: (topicId + order) compound, slug(unique), difficulty
```

#### `userprogresses`
```json
{
  "_id": ObjectId,
  "userId": ObjectId,                   // ref: users
  "problemId": ObjectId,                // ref: problems
  "topicId": ObjectId,                  // ref: topics (denormalized for query speed)
  "completed": true,
  "completedAt": ISODate,
  "notes": "My solution approach...",   // HTML-stripped, max 1000 chars
  "createdAt": ISODate,
  "updatedAt": ISODate
}
// Indexes:
//   (userId + problemId) unique compound  → O(1) toggle lookup
//   (userId + topicId)                    → topic progress query
//   (userId + completed)                  → stats aggregation
```

### Entity Relationships

```
User  ──┐
        │ 1:N
        └──► UserProgress ◄──── Problem ◄──── Topic
                                    │
                                    └── resources (embedded)
                                    └── tags (embedded array)
```

---

## 4. Indexing Strategy

| Collection       | Index                            | Type     | Purpose                              |
|-----------------|----------------------------------|----------|--------------------------------------|
| users           | email                            | Unique   | Login lookup                         |
| users           | createdAt                        | Desc     | Admin user listing                   |
| topics          | slug                             | Unique   | URL slug lookup                      |
| topics          | order                            | Asc      | Ordered topic listing                |
| problems        | (topicId, order)                 | Compound | Fetch problems for a topic           |
| problems        | slug                             | Unique   | Problem URL lookup                   |
| problems        | difficulty                       | Single   | Difficulty filter                    |
| userprogresses  | (userId, problemId)              | Unique   | Toggle progress, prevent duplicates  |
| userprogresses  | (userId, topicId)                | Compound | Topic progress aggregation           |
| userprogresses  | (userId, completed)              | Compound | Stats aggregation                    |

---

## 5. Scalability Design (10k–50k Active Users)

### Horizontal Scaling

```
Target: 50k active users, ~500 concurrent, ~100 req/s peak

AWS Setup:
  - EC2 Auto Scaling Group (t3.medium → c5.large)
  - Min: 2 instances, Max: 10 instances
  - Scale-out: CPU > 70% for 2 min
  - Application Load Balancer (Layer 7)
```

### Caching Strategy (Redis)

```
Cache Layer (Redis ElastiCache r6g.medium):

1. Topics List  → Cache 5 min (rarely changes)
   Key: "topics:list"

2. Single Topic + Problems → Cache 10 min
   Key: "topic:{slug}:problems"

3. User Progress → Cache 1 min (frequently updated)
   Key: "progress:{userId}"

4. Rate Limit counters → Redis incr/TTL
   Key: "rl:{ip}:{windowMs}"
```

### Database Scaling

```
MongoDB Atlas:
  - M10 Dedicated Cluster → M30 for 50k users
  - 1 Primary + 2 Secondary Replicas
  - Read preference: secondaryPreferred (for read-heavy progress queries)
  - Connection pooling: maxPoolSize=10, minPoolSize=2 per server instance
  - heartbeatFrequencyMS=10000 for fast failure detection
  - Atlas Search for full-text problem search (future)
```

### CDN & Static Assets

```
CloudFront CDN:
  - React SPA served from S3 + CloudFront
  - Cache-Control: max-age=31536000 (1 year) for hashed assets
  - index.html: no-cache
  - Global edge locations → < 50ms TTFB globally
```

---

## 6. Resilience & Fault Tolerance

### Circuit Breaker

```
States:  CLOSED ──(5 failures)──► OPEN ──(30 s cooldown)──► HALF_OPEN
                                                                  │
                                          (2 successes) ◄── CLOSED
                                          (1 failure)  ──► OPEN

Config (env-overridable):
  CB_FAILURE_THRESHOLD = 5   consecutive 5xx errors before tripping
  CB_SUCCESS_THRESHOLD = 2   consecutive successes to recover
  CB_TIMEOUT_MS        = 30000  cooldown period (ms)

Scope: wraps every MongoDB call via req.withBreaker(fn)
4xx errors (client errors) do NOT count as circuit failures.
```

**Behaviour under failure:**
| Scenario | Without CB | With CB |
|---|---|---|
| DB down | Every req waits 45 s (socket timeout) then 503 | After 5 fails, all reqs get instant 503 |
| DB recovering | All reqs keep hammering the DB | One probe every 30 s; reqs queue-free |
| DB restored | Eventually works | Auto-closes after 2 successful probes |

### Request Timeout

Every route has a hard 30 s ceiling enforced in `middleware/requestTimeout.js`.
- If `res.finish` or `res.close` fires before 30 s → timeout cleared (no leak)
- Heavy aggregation queries (`getProgressStats`) carry their own `maxTimeMS: 8000` at the DB level, giving MongoDB 8 s to respond before the 30 s wall

### DB Connection — Exponential Backoff Retry

```
Attempt | Delay (base 2^n + jitter)
      1 | immediate
      2 | ~1 s
      3 | ~2 s
      4 | ~4 s
      5 | ~8 s
      6 | ~16 s
      — | process.exit(1)  (prevents zombie process with no DB)
```

### Graceful Shutdown

```
SIGTERM / SIGINT received
    │
    ├─► server.close()       stop accepting new connections
    ├─► await disconnectDB() drain & close Mongoose connection pool
    ├─► process.exit(0)      clean exit
    │
    └─► (safety net) if still alive after 30 s → process.exit(1)
        Uses .unref() so the timer itself never blocks the event loop
```

Handles: `SIGTERM`, `SIGINT`, `unhandledRejection`, `uncaughtException`

### Query-Level Timeouts

| Operation | maxTimeMS |
|---|---|
| `User.findById` (auth middleware) | 5 000 ms |
| `Problem.findById` | 5 000 ms |
| `UserProgress.findOne / findOneAndUpdate` | 5 000 ms |
| `UserProgress.aggregate` (stats) | 8 000 ms |
| `getUserProgress` (full progress fetch) | 8 000 ms |

### Correlation IDs

Every request is assigned a UUID (`X-Request-ID`) in `middleware/correlationId.js`:
- Accepts upstream `x-request-id` or `x-correlation-id` from ALB/nginx (pass-through)
- Echoed in response header and every error JSON body (`"correlationId": "..."`)
- Logged with every 5xx error for cross-service tracing

---

## 7. API Design

### Base URL: `/api`

| Method | Endpoint                          | Auth | Rate Limit        | Description                        |
|--------|-----------------------------------|------|-------------------|------------------------------------|
| POST   | /auth/register                    | No   | 20/15min          | Create account                     |
| POST   | /auth/login                       | No   | 20/15min          | Login, receive JWT pair            |
| POST   | /auth/refresh                     | No   | 20/15min          | Refresh access token               |
| POST   | /auth/logout                      | Yes  | 200/15min         | Invalidate refresh token           |
| GET    | /auth/me                          | Yes  | 200/15min         | Get current user                   |
| GET    | /topics                           | Yes  | 200/15min         | Get all topics + progress          |
| GET    | /topics/:slug                     | Yes  | 200/15min         | Get topic + problems + progress    |
| GET    | /progress                         | Yes  | 300/15min         | Get all user progress (map)        |
| GET    | /progress/stats                   | Yes  | 300/15min         | Get aggregated stats               |
| POST   | /progress/:problemId/toggle       | Yes  | 300/15min         | Toggle problem completion          |
| PUT    | /progress/:problemId/notes        | Yes  | 300/15min         | Save notes for a problem           |
| GET    | /health                           | No   | —                 | DB ping + circuit breaker state    |

### Response Format (consistent)
```json
{
  "success": true,
  "data": { "..." : "..." },
  "message": "Optional message",
  "correlationId": "85fe8b0c-2d75-40a1-9112-fbd1197f48b7"
}
```

### Error Response Format
```json
{
  "success": false,
  "message": "Human-readable message",
  "code": "MACHINE_READABLE_CODE",
  "correlationId": "85fe8b0c-2d75-40a1-9112-fbd1197f48b7"
}
```

### Error Codes

| code | HTTP | Cause |
|---|---|---|
| `VALIDATION_ERROR` | 400 | express-validator failure |
| `INVALID_ID` | 400 | Malformed MongoDB ObjectId |
| `INVALID_TOKEN` | 401 | JWT signature invalid |
| `TOKEN_EXPIRED` | 401 | Access token TTL expired |
| `AUTH_TIMEOUT` | 503 | DB slow during token verification |
| `CIRCUIT_OPEN` | 503 | Circuit breaker is open |
| `REQUEST_TIMEOUT` | 503 | 30 s wall-clock timeout hit |
| `DB_CONNECTION_ERROR` | 503 | ECONNRESET / ECONNREFUSED |
| `DUPLICATE_KEY` | 409 | Unique index violation |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

---

## 8. Trade-offs & Design Decisions

| Decision                          | Choice Made             | Trade-off                                                |
|----------------------------------|-------------------------|----------------------------------------------------------|
| Token storage                    | localStorage            | Simple; XSS risk mitigated by short TTL + CSP headers   |
| Progress storage per problem     | Separate collection     | Flexible queries vs embedded in user doc (doc size)     |
| `topicId` in UserProgress        | Denormalized            | Faster aggregation vs data redundancy                   |
| `totalProblems` in Topic         | Denormalized count      | O(1) read vs maintaining sync on inserts                |
| Optimistic UI updates            | Yes                     | Snappy UX vs potential temporary inconsistency          |
| Access token TTL                 | 15 min                  | Security vs frequent refresh overhead                   |
| Mongoose connection pool         | maxPoolSize=10          | Memory efficiency vs throughput under load              |
| React Context vs Redux           | Context + useReducer    | Simpler for this scale; Redux overkill here             |
| Circuit breaker library          | Custom (no opossum)     | Zero extra deps; less feature-rich than opossum         |
| Rate limit key                   | x-forwarded-for → IP    | Works behind ALB; can be spoofed if proxy not trusted   |
| Refresh token storage            | Plain string in DB      | Simple; hash it (bcrypt) for stricter compliance        |
| Notes sanitization               | Regex strip HTML tags   | Lightweight; use DOMPurify for richer HTML allowlists   |
| Request timeout                  | 30 s (res events)       | Simple; use `server.setTimeout()` for socket-level cut  |

---

## 9. AWS Deployment Architecture

```
Route53 (DNS)
    │
    ▼
CloudFront (CDN)
    ├── /api/* → ALB (Express servers on EC2)
    └── /*     → S3 (React SPA)

EC2 Auto Scaling Group
    ├── Node.js process: PM2 cluster mode (one worker per CPU)
    └── Security Group: port 5000 from ALB only

MongoDB Atlas (Multi-AZ M10)
    └── VPC Peering with EC2 VPC

Redis ElastiCache (r6g.medium, Multi-AZ)
    └── Same VPC as EC2

S3 Buckets:
    ├── dsa-sheet-frontend (static hosting)
    └── dsa-sheet-uploads  (future: user avatars)

Monitoring:
    ├── CloudWatch (metrics, alarms)
    ├── AWS X-Ray (distributed tracing via X-Request-ID)
    └── MongoDB Atlas monitoring (query performance advisor)
```

---

## 10. Security Checklist

- [x] Passwords hashed with bcrypt (12 rounds)
- [x] JWT access + refresh token rotation
- [x] Rate limiting on auth endpoints (20 req/15min)
- [x] Rate limiting on progress endpoints (300 req/15min)
- [x] Global rate limiting (200 req/15min per IP)
- [x] Rate limit key uses `x-forwarded-for` (proxy-aware)
- [x] Refresh token body validated with JWT regex before DB call
- [x] Helmet.js security headers
- [x] CORS restricted to known origin with exposed `X-Request-ID`
- [x] Input validation (express-validator) on all mutation routes
- [x] ObjectId format validated before any DB query (`isMongoId()`)
- [x] Notes field HTML-stripped (stored XSS prevention)
- [x] MongoDB injection prevention (Mongoose typed schemas)
- [x] Environment variables (never hardcoded secrets)
- [x] Body size limit (10kb) to prevent payload DoS
- [x] Request timeout (30 s) prevents slow-loris / hanging requests
- [x] Circuit breaker prevents cascading DB failure
- [x] Graceful shutdown (SIGTERM, SIGINT, uncaughtException, unhandledRejection)
- [x] DB query timeouts (maxTimeMS) prevent runaway aggregations
- [x] Correlation IDs on all requests and error responses
- [x] Auth middleware DB lookup capped at 5 s
