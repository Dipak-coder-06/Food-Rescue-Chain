# QR Pickup Verification

This document describes how the pickup QR flow works from an NGO claiming a donation through the one-time pickup confirmation.

## What the QR proves

The QR contains a donation ID and a high-entropy, one-time bearer token. A successful verification proves that:

1. The request came from an authenticated account with the NGO role.
2. That NGO is the one assigned to the donation.
3. The donation is still in the `claimed` state and its food pickup window has not expired.
4. The submitted token matches the token issued for that claim.
5. The token has not already been redeemed.

It records a digital pickup confirmation. The QR itself does not prove the physical identity of a person or that the food was physically handed over; that still depends on the people at pickup.

## End-to-end flow

### 1. Claim and issue the QR

An authenticated NGO calls `POST /api/donations/:id/claim`. The API:

- Validates the donation ID.
- Creates a cryptographically random 32-byte token (256 bits of entropy), encoded as 64 hexadecimal characters.
- Calculates the token's SHA-256 digest for storage.
- Builds a version 1 payload: `{ "version": 1, "donationId": "...", "token": "..." }`.
- Generates a QR image with a four-module quiet zone and high error correction.
- Atomically changes the donation from `available` to `claimed`, assigning the NGO and saving the QR image and token digest together.

Generating the QR before the database transition means QR generation failure does not leave the donation claimed without a usable code. The atomic state change ensures only one NGO can claim it.

The donor can show the QR to the assigned NGO. The assigned NGO can also retrieve/show the QR from its claimed donations. The QR image is a secret bearer credential, so it is delivered only through owner-authorized endpoints. The global `donation:claimed` socket event does not contain the QR. The donor dashboard fetches it from the protected donation endpoint after receiving the event.

### 2. Scan or enter the QR

The NGO uses the scanner at `/ngo/scanner`. The browser parses the JSON payload, checks its shape and version, then submits the donation ID and token to the API. The scanner prevents duplicate callbacks while one scan is being processed and reports camera startup errors.

Manual entry is available as a fallback. It uses the same API and server-side checks as camera scanning; it is not a separate or weaker verification path.

The frontend accepts the former versionless payload format so already-issued, unredeemed QR codes continue to work during rollout. New QR codes include `version: 1`.

### 3. Verify and consume the token

`POST /api/donations/:id/verify-qr` requires an authenticated NGO account. The server validates the donation ID and token input, hashes the submitted token, then makes one atomic database update whose conditions require:

- The donation ID matches.
- The current NGO is `claimedBy`.
- The status is `claimed`.
- `expiresAt` is in the future.
- The stored digest matches, or (for a legacy claim only) the old token matches.

The same update moves the donation to `picked_up`, sets `pickedUpAt` and `verifiedPickup`, and removes the token digest, legacy token, and QR image. Because the status transition and token check happen in one atomic update, only one simultaneous scan can redeem the code. Later attempts fail.

After a successful redemption, the server increments the assigned NGO's pickup and food-saved totals and emits `donation:pickedup` for live dashboard updates.

## Token and access protections

- **Unpredictable token:** 32 bytes from Node.js `crypto.randomBytes`; guessing a valid token is impractical.
- **No plaintext token at rest:** New token digests are stored in `qrTokenHash`; the raw token exists in the QR image and is returned only as part of that image.
- **One-time use:** Successful redemption clears the credential and changes the status in the same atomic operation.
- **Claimant binding:** A different NGO cannot redeem a copied QR, even if it has the token.
- **Role enforcement:** Donor accounts cannot call the verification route successfully.
- **Expiry enforcement:** A QR cannot complete a pickup after the donation expiry time.
- **Limited QR access:** The QR image is returned to the donor or assigned NGO; unrelated authenticated users do not receive it from the single-donation endpoint.
- **Legacy compatibility:** Existing unredeemed UUID tokens can still verify. Successful verification clears the legacy plaintext token.

## API summary

| Operation | Endpoint | Access | Result |
|---|---|---|---|
| Claim donation and issue QR | `POST /api/donations/:id/claim` | NGO | Claims an available, unexpired donation and returns its QR |
| Verify pickup | `POST /api/donations/:id/verify-qr` | NGO that claimed it | Atomically marks pickup complete and consumes QR |
| Read one donation | `GET /api/donations/:id` | Authenticated | QR image is included only for the donor or assigned NGO |

Verification request body:

```json
{
  "token": "the-token-read-from-the-qr"
}
```

## Source map

- `backend/src/controllers/donationController.js` — QR issuance, token hashing, atomic claim and verification, access filtering, and pickup effects.
- `backend/src/models/Donation.js` — QR image, hidden token digest, legacy token, and pickup state fields.
- `backend/src/routes/donationRoutes.js` — NGO-only claim and verification routes.
- `frontend/src/components/donations/QRScanner.jsx` — camera scanning, payload checks, manual entry, and result screens.
- `frontend/src/components/donations/DonationCard.jsx` — donor-facing QR display without exposing token text.
- `frontend/src/context/DonationContext.jsx` — refreshes the donor's authorized donation record after a claim without broadcasting QR credentials through sockets.

## Operational note

The QR is a bearer credential: anyone who can photograph or copy it can submit it. Claimant binding limits successful use to the assigned NGO, and one-time atomic redemption limits replay. Keep the QR private until handoff and use HTTPS in deployment so API credentials and QR data are protected in transit.
