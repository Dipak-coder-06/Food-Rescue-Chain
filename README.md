# Food Rescue Network

A food redistribution platform connecting surplus food donors with nearby NGOs.

## Architecture

- **Frontend:** React 19 and Vite. React contexts manage authentication and donation state; Axios calls the API; Socket.IO delivers live updates; MapLibre displays nearby donations.
- **Backend:** Node.js, Express, MongoDB/Mongoose, JWT authentication, Multer uploads, Socket.IO, and QR-based pickup verification.
- **Data:** Users and donations are stored in MongoDB. Donation locations use GeoJSON points and a 2dsphere index for 5 km discovery.

## Run locally

Requirements: Node.js 20.19+ (or 22.12+) and MongoDB.

1. Start MongoDB.
2. Configure the backend environment in `backend/.env`:

   ```dotenv
   MONGO_URI=mongodb://localhost:27017/food-rescue
   JWT_SECRET=replace-with-a-long-random-secret
   CLIENT_URL=http://localhost:5173
   ```

   Keep this file private and do not commit real secrets. `MONGO_URI` defaults to the local URI above when omitted. `JWT_SECRET` is required.

3. Start the backend:

   ```bash
   cd backend
   npm install
   npm run seed   # Adds demo data without deleting existing records
   npm run dev
   ```

4. In another terminal, start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

5. Open `http://localhost:5173`.

The Vite development server proxies API, upload, and Socket.IO traffic to `http://localhost:5000`. For a separate production API, configure `VITE_API_URL` (including `/api`) and optionally `VITE_SOCKET_URL` in the frontend build environment.

## Production deployment

Deploy the frontend and backend as separate services and use a managed MongoDB deployment (for example, MongoDB Atlas).

1. Create a backend service with `backend/` as its root directory. Install with `npm ci` and start with `npm start`. Copy `backend/.env.example` to the service's environment settings and set:
   - `NODE_ENV=production`
   - `MONGO_URI` to the managed database connection string; allow the backend host in the database network access settings.
   - `JWT_SECRET` to a unique random value of at least 32 bytes. Generate one with `openssl rand -base64 48`.
   - `CLIENT_URL` to the exact deployed frontend origin (scheme and hostname, no path). Multiple origins may be comma-separated.
   - `PORT` is supplied by most hosting providers; the backend defaults to `5000` if omitted.
2. Create a frontend static site with `frontend/` as its root directory. Install with `npm ci`, build with `npm run build`, and publish the `dist` directory. Set `VITE_API_URL` to the backend URL ending in `/api`, and `VITE_SOCKET_URL` to the backend origin. These values are embedded in the public frontend bundle; never put secrets in `VITE_` variables.
3. Configure the backend service's health check as `/api/health`. Confirm the frontend's origin matches `CLIENT_URL` exactly.
4. The app stores uploaded donation photos under `backend/uploads`. Configure persistent storage at that directory on the backend host, or replace local uploads with durable object storage before deploying to an environment with ephemeral filesystems. Do not rely on the container filesystem to retain photos across restarts or deploys.
5. Do not run `npm run seed` in production; it creates demo accounts and donations. Use it only for a local development database.

For local development, copy each `.env.example` to `.env` and replace the example values. The backend ignores `.env` files through `.gitignore`.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Donor | `donor@demo.com` | `demo123` |
| NGO | `ngo@demo.com` | `demo123` |

## Existing workflows

- Donors register, create donations with a food photo and pickup location, and see donation status and pickup QR details.
- NGOs register, browse available donations within 5 km, claim a donation, and scan its QR token to verify pickup.
- Donor and NGO dashboards show donation and pickup summaries; platform impact data is aggregated from completed donations.
- Socket.IO requires a valid user JWT. Donation events are sent to authenticated clients, and new-donation events go to NGO clients.

## API overview

| Method | Route | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register donor or NGO |
| `POST` | `/api/auth/login` | Public | Login |
| `GET` | `/api/auth/me` | JWT | Current user |
| `PUT` | `/api/auth/location` | JWT | Update location |
| `POST` | `/api/donations` | Donor | Create donation |
| `GET` | `/api/donations/nearby?lat=&lng=` | NGO | Find available nearby donations |
| `GET` | `/api/donations/my` | Donor | Recent donations and full summary |
| `GET` | `/api/donations/claimed` | NGO | Recent claims and full summary |
| `POST` | `/api/donations/:id/claim` | NGO | Atomically claim donation and create QR |
| `POST` | `/api/donations/:id/verify-qr` | Claiming NGO | Verify pickup once |
| `GET` | `/api/donations/stats` | Public | Platform impact statistics |

## Checks

Run backend regression tests with `npm test` from `backend/`. The frontend provides `npm run lint` and `npm run build` scripts.
