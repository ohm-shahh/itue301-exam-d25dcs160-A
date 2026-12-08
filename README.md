# SwiftParcel

SwiftParcel is a full-stack courier booking and tracking system built with React (Vite), Express.js, and MongoDB (Mongoose). It provides role-based access for customers and dispatch agents, server-authoritative tariff calculation, in-memory hub caching, and asynchronous event-driven notifications.

## Features

- JWT authentication with bcrypt password hashing and role-based access control (`customer`, `agent`, `admin`)
- Customer parcel booking with operational hub validation and server-side charge calculation
- Live client-side tariff preview matching the server formula
- Parcel ledger with client-side status filtering and owner-only cancellation for `booked` shipments
- Strict sequential parcel status progression (`booked` -> `in-transit` -> `out-for-delivery` -> `delivered`)
- In-memory caching (`node-cache`) for dispatch hubs with `X-Cache` header reporting and cache invalidation on hub updates
- Asynchronous `EventEmitter` notification listener that runs after the HTTP `201` response is sent
- Lazy-loaded agent route (`React.lazy` + `Suspense`)

## Tech Stack

- **Frontend:** React 18, Vite, `react-router-dom`, Pure CSS
- **Backend:** Node.js, Express.js, Mongoose, `jsonwebtoken`, `bcrypt`, `node-cache`, `cors`, `dotenv`, Node `events`
- **Database:** MongoDB

## Folder Structure

```text
.
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── scripts/
│   │   ├── measureCache.js
│   │   └── seed.js
│   ├── utils/
│   │   ├── calcCharge.js
│   │   └── trackingId.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── docs/
│   ├── build-after-lazy.txt
│   ├── build-before-lazy.txt
│   ├── cache-timings.txt
│   ├── error-examples.txt
│   └── notify-log-evidence.txt
├── frontend/
│   ├── src/
│   │   ├── api/client.js
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AgentPanel.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyParcelsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js v18+ (tested on v20.17.0)
- npm v9+
- MongoDB (local service or MongoDB Atlas cluster)

## MongoDB Setup

- **Local:** Start the local MongoDB service (`mongod`) and set `MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel` in `backend/.env`.
- **Atlas:** Create a cluster on MongoDB Atlas, allow your IP in Network Access, and paste the `mongodb+srv://...` connection string into `MONGO_URI` in `backend/.env`.

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Express server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/swiftparcel` |
| `JWT_SECRET` | Secret key for signing JWTs | `replace_with_a_long_random_secret` |

### Frontend (`frontend/.env`)

| Variable | Description | Example |
| :--- | :--- | :--- |
| `VITE_API_URL` | Base URL for backend API v1 | `http://localhost:5000/api/v1` |

## How to Run Backend

```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm start
```

## How to Run Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Customer | `customer@swiftparcel.test` | `Customer@123` |
| Agent | `agent@swiftparcel.test` | `Agent@123` |

## API Endpoints

All routes are mounted under `/api/v1`:

| Method | Path | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Health check |
| `POST` | `/api/v1/auth/register` | Public | Register a new customer (role forced to `customer`) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and return 1h JWT + profile |
| `GET` | `/api/v1/hubs` | Public | List all hubs (cached with `X-Cache: HIT/MISS`) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle hub `isOperational` and invalidate cache |
| `POST` | `/api/v1/parcels` | Customer | Book a parcel with server-side charge & tracking ID |
| `GET` | `/api/v1/parcels/my` | Authenticated | List caller's parcels sorted newest-first |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner | Cancel a `booked` parcel |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Advance parcel status by one step in flow |

## Middleware Pipeline

Requests flow through `app.js` in strict order:
1. `requestLogger`: hooks `res.on('finish')` to log `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]`.
2. `cors`: enables cross-origin requests and exposes the `X-Cache` header.
3. `express.json()`: parses JSON request bodies.
4. Route handlers (`/api/v1/auth`, `/api/v1/hubs`, `/api/v1/parcels`), guarded per-route by `authGuard`, `authorize(...roles)`, and `validateParcel`.
5. `notFound`: returns JSON `404` for unmatched routes.
6. `errorHandler`: maps Mongoose `ValidationError` (`400`), duplicate key `11000` (`409`), `CastError` (`400`), JWT errors (`401`), and unexpected errors (`500`) without exposing stack traces.

## Business Rules

- **Tariff calculation:** `charge = Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1))`. For example, a `2 kg` express parcel costs `₹135`. Any client-sent `charge` is ignored.
- **Status flow:** `booked` -> `in-transit` -> `out-for-delivery` -> `delivered`. Transitions must advance exactly one step (`nextIndex === currentIndex + 1`). `cancelled` parcels cannot transition further.

## Richardson Maturity Model

**Level 2**
SwiftParcel models resources as noun-based URLs (`/hubs`, `/parcels`) and uses appropriate HTTP verbs (`GET`, `POST`, `PATCH`) alongside semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`).
It does not reach Level 3 because API responses return JSON payloads without HATEOAS hypermedia control links.

## Bundle Size (Lazy Loading Evidence)

| Build Mode | Main JS Bundle | Gzip Size | Lazy Chunk (`AgentPanel`) |
| :--- | :--- | :--- | :--- |
| Before lazy (static import) | `178.40 kB` | `57.71 kB` | None (bundled in main) |
| After lazy (`React.lazy` + `Suspense`) | `178.71 kB` | `58.02 kB` | `1.00 kB` (`0.52 kB` gzip) |

Full Vite build outputs are saved in [docs/build-before-lazy.txt](docs/build-before-lazy.txt) and [docs/build-after-lazy.txt](docs/build-after-lazy.txt).

## Cache Timing Evidence

Measured via `backend/scripts/measureCache.js` (measured via script, verified in Postman):

| Run | `MISS` (`X-Cache: MISS`) | `HIT` (`X-Cache: HIT`) |
| :--- | :--- | :--- |
| #1 | `3.38 ms` | `1.90 ms` |
| #2 | `2.79 ms` | `1.33 ms` |
| #3 | `2.72 ms` | `1.07 ms` |
| **Average** | **2.96 ms** | **1.43 ms** |

Serving `/api/v1/hubs` from `node-cache` cuts average response latency roughly in half (`1.43 ms` vs `2.96 ms`) by skipping the MongoDB query on cache hits. Raw output is in [docs/cache-timings.txt](docs/cache-timings.txt).

## Event-Driven Notification

After `POST /api/v1/parcels` saves the new parcel, it emits `parcel-booked` with `{ trackingId, destinationCity, email }` on a shared `EventEmitter` instance (`backend/events/parcelEvents.js`). The listener (`backend/listeners/notificationListener.js`) logs `[NOTIFY] start`, awaits a `2000 ms` delay, and logs `[NOTIFY] done` inside a `try/catch` block so the `201` HTTP response returns immediately without waiting for the notification work. See [docs/notify-log-evidence.txt](docs/notify-log-evidence.txt).

## Scaling Analysis (3 Instances Behind a Load Balancer)

With 3 backend instances behind a load balancer, `node-cache` is per-process, so each instance holds its own copy and invalidating `hubs:all` on one instance leaves stale hubs on the other two—replace it with a shared Redis cache. Similarly, an in-process `EventEmitter` only reaches listeners inside the same instance, drops pending events on crash or restart, and cannot be shared across instances—replace it with a durable message broker (such as RabbitMQ, or BullMQ backed by Redis) consumed by a separate worker process. Because JWT authentication is already stateless, moving cache and event state into external stores keeps every API instance completely stateless and horizontally scalable.

## Testing & Evidence

- [docs/build-before-lazy.txt](docs/build-before-lazy.txt) — Vite production build before `React.lazy`
- [docs/build-after-lazy.txt](docs/build-after-lazy.txt) — Vite production build after `React.lazy` showing `AgentPanel-*.js`
- [docs/cache-timings.txt](docs/cache-timings.txt) — 3 cache MISS and 3 cache HIT timings from `measureCache.js`
- [docs/notify-log-evidence.txt](docs/notify-log-evidence.txt) — Server log proving `POST /api/v1/parcels` `201` completes before `[NOTIFY] done`
- [docs/error-examples.txt](docs/error-examples.txt) — Real HTTP `400`, `403`, and `409` error responses
