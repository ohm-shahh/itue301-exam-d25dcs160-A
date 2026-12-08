# SwiftParcel

SwiftParcel is a courier booking and tracking web application built with React (Vite), Express.js, and MongoDB (Mongoose). Customers can register, log in, book parcels from operational hubs, view live price estimates, track shipments, and cancel bookings. Dispatch agents can manage hub availability and advance parcel delivery statuses.

## Features

- User registration and login with bcrypt password hashing and JWT authentication
- Role-based access control for `customer` and `agent` accounts
- Parcel booking with operational hub validation and server-side charge calculation
- Live charge estimate in the booking form matching the backend formula
- Shipment list with client-side status filtering and cancel support for `booked` parcels
- Strict sequential status transitions (`booked` -> `in-transit` -> `out-for-delivery` -> `delivered`)
- In-memory caching of the hub list using `node-cache` with `X-Cache` response headers
- Asynchronous `EventEmitter` notification listener triggered after a parcel is saved
- Lazy-loaded agent page using `React.lazy` and `Suspense`

## Tech Stack

- **Frontend:** React, Vite, React Router (`react-router-dom`), plain CSS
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
│   ├── screenshots/
│   │   ├── manual/
│   │   └── ...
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

- Node.js (v18 or higher; tested with v20.17.0)
- npm
- MongoDB (local installation or MongoDB Atlas)

## MongoDB Setup

- **Local:** Start the local MongoDB service and set `MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel` in `backend/.env`.
- **Atlas:** Create a cluster in MongoDB Atlas, whitelist your IP address, and copy the `mongodb+srv://...` connection string into `MONGO_URI` in `backend/.env`.

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Port for the Express server | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/swiftparcel` |
| `JWT_SECRET` | Secret key used to sign JWT tokens | `replace_with_a_long_random_secret` |

### Frontend (`frontend/.env`)

| Variable | Description | Example |
| :--- | :--- | :--- |
| `VITE_API_URL` | Base URL for the backend API | `http://localhost:5000/api/v1` |

## Running the Backend

```bash
cd backend
npm install
npm run seed
npm start
```

Make sure `backend/.env` exists (copied from `backend/.env.example`) before running `npm run seed` and `npm start`.

## Running the Frontend

```bash
cd frontend
npm install
npm run dev
```

Make sure `frontend/.env` exists (copied from `frontend/.env.example`).

## Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Customer | `customer@swiftparcel.test` | `Customer@123` |
| Agent | `agent@swiftparcel.test` | `Agent@123` |

## API Endpoints

All endpoints are served under `/api/v1`:

| Method | Path | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Check if the API server is running |
| `POST` | `/api/v1/auth/register` | Public | Register a new customer (role is always set to `customer`) |
| `POST` | `/api/v1/auth/login` | Public | Verify credentials and return a 1-hour JWT and user object |
| `GET` | `/api/v1/hubs` | Public | Return all hubs (cached for 60s with `X-Cache: HIT/MISS`) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle hub `isOperational` and clear the hubs cache |
| `POST` | `/api/v1/parcels` | Customer | Book a parcel with server-side charge and unique tracking ID |
| `GET` | `/api/v1/parcels/my` | Authenticated | List the logged-in user's parcels sorted newest first |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner | Cancel a parcel if its current status is `booked` |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Advance parcel status to the next stage in the flow |

## Middleware Pipeline

Incoming requests pass through `backend/app.js` in this order:
1. `requestLogger`: logs `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` on response finish.
2. `cors`: allows cross-origin requests and exposes the `X-Cache` header.
3. `express.json()`: parses JSON request bodies.
4. Routers (`/api/v1/auth`, `/api/v1/hubs`, `/api/v1/parcels`), using `authGuard`, `authorize`, and `validateParcel` where required.
5. `notFound`: returns `404` JSON when no route matches.
6. `errorHandler`: converts Mongoose `ValidationError` (`400`), duplicate key `11000` (`409`), `CastError` (`400`), JWT errors (`401`), and unexpected errors (`500`) into JSON without stack traces.

## Business Rules

- **Charge calculation:** `charge = Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1))`. For a 2 kg express parcel, `(50 + 20 * 2) * 1.5 = 135`. The server always computes the charge and ignores any client-sent value.
- **Status flow:** `booked` -> `in-transit` -> `out-for-delivery` -> `delivered`. A parcel can only move one step forward at a time, and `cancelled` parcels cannot move.

## Screenshots

![Login page](docs/screenshots/login.png)
*Customer and agent sign-in and registration screen.*

![Book parcel page](docs/screenshots/book-parcel.png)
*Parcel booking form with operational hub selection and live charge estimate.*

![My parcels page](docs/screenshots/my-parcels.png)
*Customer parcel list showing status pills, EXPRESS tags, and status filter.*

## Richardson Maturity Model

Level 2
The API uses resource-based noun URLs (`/hubs`, `/parcels`) with standard HTTP methods (`GET`, `POST`, `PATCH`) and appropriate status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`). It is not Level 3 because responses do not include HATEOAS hypermedia links.

## Bundle Size

| Build | Main JS Bundle | Gzip Size | Separate Agent Chunk |
| :--- | :--- | :--- | :--- |
| Before lazy loading | `178.40 kB` | `57.71 kB` | None |
| After lazy loading (`React.lazy` + `Suspense`) | `178.71 kB` | `58.02 kB` | `AgentPanel-CXNIF0UE.js` (`1.00 kB`, `0.52 kB` gzip) |

Measured from `docs/build-before-lazy.txt` and `docs/build-after-lazy.txt`.

## Cache Timing

Measured with a Node script (`backend/scripts/measureCache.js`) and verified in Postman (see the X-Cache figures):

| Request | `MISS` (`X-Cache: MISS`) | `HIT` (`X-Cache: HIT`) |
| :--- | :--- | :--- |
| 1 | `3.38 ms` | `1.90 ms` |
| 2 | `2.79 ms` | `1.33 ms` |
| 3 | `2.72 ms` | `1.07 ms` |
| **Average** | **2.96 ms** | **1.43 ms** |

Serving `/api/v1/hubs` from `node-cache` reduced average response time from `2.96 ms` to `1.43 ms` by avoiding the MongoDB query on cache hits.

## Event-Driven Notification

When `POST /api/v1/parcels` saves a parcel, it emits a `parcel-booked` event on a shared `EventEmitter` (`backend/events/parcelEvents.js`). The listener (`backend/listeners/notificationListener.js`) logs `[NOTIFY] start`, waits `2000 ms`, and logs `[NOTIFY] done` asynchronously, so the `201` HTTP response is logged in `11 ms` before `[NOTIFY] done` appears ~2 seconds later (`docs/notify-log-evidence.txt`).

## Error Handling Examples

Real HTTP error responses for `400` validation errors, `409` duplicate email, `400` `CastError` on an invalid ID, `403` non-owner cancel, and `400` skipped status transitions are saved in `docs/error-examples.txt`.

## Scaling Analysis

With 3 backend instances behind a load balancer, `node-cache` is stored per process, so invalidating `hubs:all` on one instance leaves stale hub data on the other two instances; it should be replaced with a shared Redis cache. Similarly, the in-process `EventEmitter` only reaches listeners inside the same Node process and drops events if an instance crashes, so it should be replaced with a message queue such as RabbitMQ or BullMQ with a separate worker process. Since JWT authentication is already stateless, moving cached data and background jobs into external stores keeps every API instance stateless and safe to scale horizontally.

## Testing and Evidence

- `docs/build-before-lazy.txt` — Vite build output before `React.lazy`
- `docs/build-after-lazy.txt` — Vite build output after `React.lazy`
- `docs/cache-timings.txt` — 3 MISS and 3 HIT timings from `backend/scripts/measureCache.js`
- `docs/notify-log-evidence.txt` — Server console output showing `201` logged before `[NOTIFY] done`
- `docs/error-examples.txt` — Captured HTTP `400`, `403`, and `409` error responses
- `docs/screenshots/` — Automated Playwright UI and terminal PNGs, plus manual Postman, DevTools, and Compass screenshots in `docs/screenshots/manual/`
