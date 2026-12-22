<div align="center">

# 🥗 Food Rescue Network

### Turn surplus food into nearby meals.

Connect food donors with local NGOs, coordinate pickup on a live map, and verify each handoff with a QR code.

<p>
  <a href="#-get-started">Get started</a> ·
  <a href="#-try-the-demo">Try the demo</a> ·
  <a href="#-how-it-works">How it works</a> ·
  <a href="#-api-reference">API reference</a>
</p>

![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-ESM-43853d?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Geospatial-47a248?logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-Live_updates-010101?logo=socketdotio&logoColor=white)

</div>

---

## Contents

- [Why this project](#-why-this-project)
- [Features](#-features)
- [How it works](#-how-it-works)
- [Try the demo](#-try-the-demo)
- [Get started](#-get-started)
- [Project map](#-project-map)
- [API reference](#-api-reference)
- [Live events](#-live-events)
- [Configuration and deployment](#-configuration-and-deployment)
- [Tech stack](#-tech-stack)
- [Known limitations](#-known-limitations)

## 🌱 Why this project

Good food is often discarded while nearby communities need it. Food Rescue Network gives donors a way to post surplus food and gives NGOs a way to find, claim, and collect it before its pickup window closes.

| For donors | For NGOs |
|---|---|
| Post food details, quantity, photo, and pickup location | Find available donations on a nearby map |
| Track claims and completed pickups | Claim a donation and get a pickup QR code |
| See the recorded impact of rescued food | Scan the donor's code to confirm collection |

## ✨ Features

<details open>
<summary><strong>Explore the main workflows</strong></summary>

| Capability | What it does |
|---|---|
| 📍 Nearby discovery | Stores locations as GeoJSON and uses MongoDB's `2dsphere` index to find donations within 5 km. |
| ⚡ Live updates | Socket.IO sends donation, claim, and pickup events to connected clients. |
| 🔒 Claim protection | A conditional database update lets only one NGO move an available donation into the claimed state. |
| 📷 Pickup verification | A one-time, high-entropy token is encoded in a QR code; only the assigned NGO can redeem it. |
| ⏳ Food freshness | Donations expire four hours after their cooked time; expired food is excluded from the available feed. |
| 📊 Impact summaries | Dashboards display donation and pickup totals, food saved, estimated CO₂ reduction, and NGO rankings. |
| 🖼️ Food photos | Donors can attach an image; uploads are limited to 5 MB and JPEG, PNG, or WEBP. |

</details>

## 🔄 How it works

```mermaid
flowchart LR
    D[Donor posts surplus food] --> L[Save pickup location]
    L --> N[Nearby NGOs see donation]
    N --> C[One NGO claims it]
    C --> Q[Pickup QR is created]
    Q --> S[NGO scans donor's QR]
    S --> P[Pickup is recorded]
    P --> I[Dashboards and impact update]
```

### Demo walkthrough

<details>
<summary><strong>Click to expand the two-account demo</strong></summary>

1. Open the app in two browser windows.
2. Sign in to one as the donor and post a donation with a recent cooked time and location.
3. Sign in to the other as the NGO and open the map. Find and claim the donation.
4. Show the generated QR code from the donor's donation card.
5. In the NGO window, open **QR Scanner** and scan the code (or use manual verification).
6. Confirm the donation and dashboard show the pickup as complete.

</details>

## 🧪 Try the demo

The seed script creates demo users and example donations near Bangalore.

| Role | Email | Password |
|---|---|---|
| Donor | `donor@demo.com` | `demo123` |
| NGO | `ngo@demo.com` | `demo123` |

> **Data warning:** `npm run seed` deletes the existing `users` and `donations` in the database named by `MONGO_URI` before inserting demo records. Use a disposable local database. Never run the seed command against data you need to keep.

## 🚀 Get started

### Requirements

- Node.js 20.19+ or 22.12+
- npm
- MongoDB running locally or a MongoDB connection string

### 1. Configure the backend

Copy `backend/.env.example` to `backend/.env`:

```dotenv
MONGO_URI=mongodb://localhost:27017/food-rescue
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_URL=http://localhost:5173
PORT=5000
```

Use a private random value for `JWT_SECRET`. Keep `.env` files out of source control.

### 2. Start the backend

```bash
cd backend
npm install
npm run seed   # Optional: resets this database and loads demo data
npm run dev
```

The API listens on `http://localhost:5000`. Check it at [`/api/health`](http://localhost:5000/api/health).

### 3. Start the frontend

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open [`http://localhost:5173`](http://localhost:5173). Vite proxies `/api` and `/uploads` to the backend.

<details>
<summary><strong>Useful development commands</strong></summary>

Run from `frontend/`:

```bash
npm run lint
npm run build
npm run preview
```

Run the backend:

```bash
npm run dev
npm start
npm run seed
```

</details>

## 🗂️ Project map

```text
Food-Rescue-Chain/
├── backend/
│   ├── src/
│   │   ├── config/         # MongoDB connection
│   │   ├── controllers/    # Auth and donation workflows
│   │   ├── middleware/     # JWT role checks and image uploads
│   │   ├── models/         # User and Donation schemas
│   │   ├── routes/         # Express API routes
│   │   ├── utils/          # JWT generation and helpers
│   │   ├── seed.js         # Demo data seeder (resets collections)
│   │   └── server.js       # Express and Socket.IO entry point
│   └── uploads/            # Uploaded food photos
└── frontend/
    └── src/
        ├── components/    # Dashboards, forms, QR scanner, map, navbar
        ├── context/       # Authentication and donation state
        ├── pages/         # Route-level screens
        └── services/      # HTTP and Socket.IO clients
```

## 🌐 API reference

All routes are prefixed with `/api`. Protected routes expect `Authorization: Bearer <token>`.

<details open>
<summary><strong>Authentication</strong></summary>

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register as `donor` or `ngo` |
| `POST` | `/auth/login` | Public | Sign in and receive a JWT |
| `GET` | `/auth/me` | JWT | Get the current user |
| `PUT` | `/auth/location` | JWT | Update the user's GeoJSON location |

</details>

<details>
<summary><strong>Donations</strong></summary>

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/donations/stats` | Public | Get platform impact statistics |
| `POST` | `/donations` | Donor | Create a donation; accepts multipart form data and optional `image` |
| `GET` | `/donations/nearby?lat=&lng=` | NGO | Find available donations within 5 km |
| `GET` | `/donations/my` | Donor | List the donor's donations |
| `GET` | `/donations/claimed` | NGO | List donations claimed by the NGO |
| `GET` | `/donations/:id` | JWT | Get one donation |
| `POST` | `/donations/:id/claim` | NGO | Claim an available donation and generate a QR |
| `POST` | `/donations/:id/verify-qr` | NGO that claimed the donation | Atomically redeem `{ "token": "..." }` once and record pickup |

</details>

## 🔌 Live events

The Socket.IO client connects to the backend at `http://localhost:5000` during local development.

| Event | Emitted when | Payload summary |
|---|---|---|
| `donation:new` | A donor posts food | Donation document |
| `donation:claimed` | An NGO claims a donation | `donationId`, `claimedBy`, `status` |
| `donation:pickedup` | Pickup verification succeeds | `donationId`, `quantity`, `unit`, `status` |

## ⚙️ Configuration and deployment

For production, set backend `MONGO_URI`, `JWT_SECRET` (at least 32 characters), `CLIENT_URL` (the allowed frontend origin), `NODE_ENV=production`, and the platform's `PORT`. Startup fails if the production secrets and origin are missing. The API waits for MongoDB before listening, and `/api/health` returns HTTP 503 until the database is connected. `backend/.env.example` and `frontend/.env.example` document the local and hosted settings; copy them as needed and never commit real secrets.

If the frontend and API use different origins, set these at frontend build time:

```dotenv
VITE_API_URL=https://api.example.com/api
VITE_SOCKET_URL=https://api.example.com
```

`VITE_SOCKET_URL` is optional when `VITE_API_URL` is set; the socket origin is derived from the API URL. When frontend and API share an origin, both can be omitted. The backend `CLIENT_URL` may contain comma-separated exact origins.

Photos are saved to `backend/uploads` (resolved relative to the backend source). Mount durable storage there, or replace disk storage with an object store before using ephemeral or multi-instance hosts. Multi-instance backends also require a shared Socket.IO adapter and shared upload storage.

When `VITE_API_URL` points to a separate API origin, uploaded photo paths are resolved against that API host. The Vercel configuration in `frontend/vercel.json` routes client-side app paths back to `index.html`.

<details>
<summary><strong>Production checklist</strong></summary>

- Set a managed MongoDB `MONGO_URI` and a strong private `JWT_SECRET`.
- Set `CLIENT_URL` to the exact frontend origin allowed by CORS.
- Set `NODE_ENV=production` and use the host-provided `PORT` where applicable.
- Build the frontend with `npm run build` and serve its `dist/` output as static files.
- Configure durable storage for uploaded images.
- Do not run the seed script on production data.
- Socket connections require a valid JWT and are assigned role and user rooms by the server; arbitrary room joins are not supported.
- Use HTTPS for the frontend and API, and configure the hosting platform to serve SPA routes by falling back to `index.html`.
- Use a durable upload volume or object storage and a shared Socket.IO adapter when running more than one API instance.
- Run `npm test` in `backend/`, plus `npm run lint` and `npm run build` in `frontend/`, before release.

</details>

## 🧰 Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS |
| Maps and QR | MapLibre GL JS, `html5-qrcode`, `qrcode` |
| API | Node.js, Express, Mongoose |
| Database | MongoDB with GeoJSON and 2dsphere indexes |
| Auth and uploads | JWT, bcryptjs, Multer |
| Live updates | Socket.IO |

See [STACK_RATIONALE.md](STACK_RATIONALE.md) for the stack choices and alternatives.

## ⚠️ Known limitations

- The demo seeder clears the database collections before inserting sample data.
- Uploaded images use local disk storage and need persistent storage in deployment.
- Pickup QR tokens are random, one-time bearer credentials stored as SHA-256 digests. The QR remains visible only to the donor and the NGO that claimed it, and verification is limited to that NGO.
- This repository is an active project; review configuration and security behavior for your deployment before exposing it publicly.

---

<div align="center">

Built to help good food reach people who can use it. 🥗

</div>
