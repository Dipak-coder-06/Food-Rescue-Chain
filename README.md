<<<<<<< HEAD
# Food Rescue Network 🥗

> A production-grade, real-time food redistribution platform connecting surplus food donors with NGOs within 5km.

![Tech Stack](https://img.shields.io/badge/Stack-React%20%7C%20Node.js%20%7C%20MongoDB%20%7C%20Socket.io-00d97e?style=flat-square&labelColor=050914)

---

## ✨ Features

| Feature | Implementation |
|---|---|
| **Geo-Fencing** | MongoDB `$near` with 2dsphere index, 5km radius |
| **Real-Time Sync** | Socket.io — donations appear/disappear instantly |
| **Atomic Claims** | `findOneAndUpdate` — race-condition proof |
| **QR Handshake** | UUID token → QR code → scan to verify pickup |
| **Expiry Guard** | Reject food cooked >4 hours ago at API level |
| **JWT Auth** | Role-based: `donor` / `ngo` |
| **Impact Dashboard** | Food saved, CO₂ reduced, top NGO leaderboard |

---

## 🚀 Quick Start

### Prerequisites
- Node.js ≥ 18
- MongoDB running locally (`mongod`)

### 1. Start MongoDB
```bash
mongod
```

### 2. Backend Setup
```bash
cd backend
npm install
node src/seed.js      # seed demo data
npm run dev            # starts on :5000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev            # starts on :5173
```

### 4. Open App
```
http://localhost:5173
```

---

## 🔑 Demo Credentials

| Role | Email | Password |
|---|---|---|
| **Donor** | donor@demo.com | demo123 |
| **NGO** | ngo@demo.com | demo123 |

---

## 🎬 Demo Flow (Hackathon Script)

```
1. Open two browser windows side-by-side

2. Window 1 → Login as DONOR (donor@demo.com)
   - Click "Donate Food"
   - Fill out food details + detect location
   - Submit

3. Window 2 → Login as NGO (ngo@demo.com)
   - Watch live notification appear in top-right
   - Open Map — see new marker pulsing
   - Click marker → "Claim Donation"
   - QR code appears in side panel

4. Window 1 → My Donations shows status → "Claimed" 

5. Window 2 → Go to QR Scanner
   - Click "Show QR" from My Claims
   - Use Manual Verify with donation ID + token
   - Watch success animation + impact stats

6. Both dashboards update in real-time — NO refresh needed
```

---

## 📁 Project Structure

```
Food-Rescue-Chain/
├── backend/
│   ├── src/
│   │   ├── config/       # DB connection
│   │   ├── controllers/  # Business logic
│   │   ├── middleware/   # Auth + Upload
│   │   ├── models/       # User + Donation schemas
│   │   ├── routes/       # API routes
│   │   ├── utils/        # Token generator
│   │   ├── server.js     # Main entry + Socket.io
│   │   └── seed.js       # Demo data seeder
│   └── uploads/          # Food images
└── frontend/
    └── src/
        ├── components/
        │   ├── dashboard/ # DonorDashboard, NGODashboard
        │   ├── donations/ # DonationCard, DonationForm, QRScanner
        │   ├── map/       # DonationMap (Mapbox)
        │   └── shared/    # Navbar
        ├── context/       # AuthContext, DonationContext
        ├── pages/         # Route-level pages
        └── services/      # API client + Socket singleton
```

---

## 🌐 API Endpoints

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/auth/me` | JWT | Current user |
| PUT | `/api/auth/location` | JWT | Update geo location |
| POST | `/api/donations` | Donor | Create donation + image |
| GET | `/api/donations/nearby?lat=&lng=` | NGO | Geo-fenced feed |
| GET | `/api/donations/my` | Donor | My donations |
| GET | `/api/donations/claimed` | NGO | My claims |
| POST | `/api/donations/:id/claim` | NGO | Atomic claim |
| POST | `/api/donations/:id/verify-qr` | JWT | QR pickup verify |
| GET | `/api/donations/stats` | Public | Impact statistics |

---

## 🔌 Socket.io Events

| Event | Direction | Payload |
|---|---|---|
| `donation:new` | Server → All | Full donation object |
| `donation:claimed` | Server → All | `{ donationId, claimedBy }` |
| `donation:pickedup` | Server → All | `{ donationId, quantity }` |

---

## 🛠️ Tech Stack

**Backend:** Node.js · Express · MongoDB · Mongoose · Socket.io · JWT · Multer · QRCode · UUID

**Frontend:** React 19 · Vite · Tailwind CSS v4 · Mapbox GL · Socket.io Client · React Router · date-fns · Lucide Icons · react-hot-toast
=======
# Food-Rescue-Chain
>>>>>>> b1cac92f5b44e8533f8a707a7fbdf577c3cceb45
