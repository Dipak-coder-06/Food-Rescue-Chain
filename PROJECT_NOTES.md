# Food Rescue Network — Project Notes

## Problem

Restaurants and other food donors can have safe surplus food while nearby communities need it. The project connects donors to nearby NGOs, coordinates pickup before food expires, and records completed pickups and impact.

## Users

- **Donor:** registers as a donor, posts food details/photo and pickup location, and tracks claims and completed pickups.
- **NGO:** registers as an NGO, finds available donations within 5 km, claims one, and verifies pickup by scanning the donor's QR code.
- **Public visitor:** can view platform impact statistics; registration is needed for donation workflows.

## Collections / data models

MongoDB currently has two Mongoose collections:

- **Users** (`backend/src/models/User.js`): name, email, password hash, role (`donor` or `ngo`), organization/contact fields, GeoJSON location and update time, and impact counters. Email is unique; location has a 2dsphere index.
- **Donations** (`backend/src/models/Donation.js`): donor reference, food/quantity/time/photo/address fields, GeoJSON pickup point, expiration, status (`available`, `claimed`, `picked_up`, `expired`), claimant/timestamps, and QR data. It has geospatial, status/expiry, donor/date, and claimant/date indexes.

There is no separate claims collection: claim state and pickup verification are fields on the donation document.

## Routes

All paths below are under `/api`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Create donor or NGO account |
| POST | `/auth/login` | Public | Sign in and receive JWT |
| GET | `/auth/me` | JWT | Load current profile |
| PUT | `/auth/location` | JWT | Save user's location |
| GET | `/donations/stats` | Public | Platform totals and NGO leaderboard |
| GET | `/donations/nearby?lat=&lng=` | NGO | Find available, unexpired donations within 5 km |
| GET | `/donations/my` | Donor | List own donations and summary |
| GET | `/donations/claimed` | NGO | List own claims and summary |
| POST | `/donations` | Donor | Create donation; multipart image is optional |
| GET | `/donations/:id` | Authorized user | Read donation if donor, claimant, or nearby NGO |
| POST | `/donations/:id/claim` | NGO | Claim available donation and generate pickup QR |
| POST | `/donations/:id/verify-qr` | Claiming NGO | Verify token and mark pickup complete |

## Claim, socket, QR, and location files

- **Claim:** `backend/src/controllers/donationController.js` (`claimDonation`); `backend/src/routes/donationRoutes.js`; frontend claim action in `frontend/src/components/map/DonationMap.jsx` and `frontend/src/context/DonationContext.jsx`.
- **Sockets:** authenticated Socket.IO setup and role/user rooms in `backend/src/server.js`; emitted donation events in `donationController.js`; client connection in `frontend/src/services/socket.js`; event handling/state refresh in `frontend/src/context/DonationContext.jsx`.
- **QR:** UUID and QR image creation plus one-time pickup transition in `donationController.js`; QR fields in `backend/src/models/Donation.js`; display in `frontend/src/components/donations/DonationCard.jsx`; camera/manual scan in `frontend/src/components/donations/QRScanner.jsx`.
- **Location:** save/validate in `backend/src/controllers/authController.js`; GeoJSON and indexes in `backend/src/models/User.js` and `backend/src/models/Donation.js`; radius helper in `backend/src/utils/geo.js`; nearby query and location checks in `donationController.js`; browser detection in `frontend/src/context/AuthContext.jsx`; map in `frontend/src/components/map/DonationMap.jsx`.

## My contribution (based on the current working tree)

The repository does not record individual authorship, so this is a summary of the current uncommitted implementation rather than a verified ownership record. The working tree shows changes across the API, models, authentication, upload validation, sockets, location-aware donation flow, dashboards, and documentation. Notable implementation work includes:

- Enforcing role and location requirements for donation operations and validating donation payloads and image content.
- Making claims and pickup verification conditional database updates, preventing two NGOs from claiming the same donation and preventing repeat QR completion.
- Adding live event delivery for nearby NGOs and donor/claimant dashboards, with JWT authentication on sockets.
- Adding nearby search and location consistency checks, including GeoJSON coordinate handling and 5 km radius filtering.
- Cleaning up an uploaded image when donation creation is rejected or fails before the record is saved.
- Adding regression tests for geospatial distance, payload validation, and database URI configuration.

## Three hardest bugs / edge cases handled

1. **Two NGOs racing to claim one donation.** A read-then-write flow could let both clients think they won. `findOneAndUpdate` matches only an unexpired `available` record and changes its status in one database operation; the loser gets a conflict response. QR generation happens before that state change so a generation error cannot strand a claim without a code.
2. **A pickup QR being reused or accepted by the wrong NGO.** Verification matches donation ID, token, `claimedBy`, current status, and expiration in one update. Only the NGO that owns the claim can transition it from `claimed` to `picked_up`, and the transition cannot succeed a second time.
3. **Stale/mismatched locations and leaked upload files.** Donation posting and nearby search compare submitted coordinates to the user's saved location and require a location update. Coordinates consistently use GeoJSON `[longitude, latitude]`; nearby results are bounded to 5 km. If validation or persistence fails after Multer writes a photo, the controller removes the unused file.

## Main files

- Backend entry and routes: `backend/src/server.js`, `backend/src/routes/`
- API logic and models: `backend/src/controllers/`, `backend/src/models/`
- Validation and geo utilities: `backend/src/utils/`
- Frontend pages and workflows: `frontend/src/pages/`, `frontend/src/components/`
- Frontend state and API/socket clients: `frontend/src/context/`, `frontend/src/services/`
- Setup and API summary: `README.md`
