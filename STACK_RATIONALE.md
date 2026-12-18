# Why This Tech Stack Fits Food Rescue Network

## How to read this comparison

There is no universally “perfect” stack. This project is a small, location-aware web app with two user roles, donation records, near-real-time updates, map discovery, image uploads, and QR pickup checks. The current stack is a practical fit for those requirements because the frontend and backend both use JavaScript, MongoDB supports the project's GeoJSON queries, and the app can be deployed as a static frontend plus an API service.

The alternatives below are viable. The better choice changes with team experience, expected traffic, hosting constraints, reporting needs, and whether the product becomes a mobile app or a regulated service.

## Current architecture at a glance

| Area | Current choice | What it does here |
|---|---|---|
| Browser UI | React 19 | Reusable donor, NGO, map, form, dashboard, and scanner components |
| Frontend tooling | Vite | Local development server, React integration, and production asset build |
| Navigation and state | React Router; React Context | Page navigation and shared authentication/donation state |
| Browser API calls | Axios | Sends HTTP requests to the backend and attaches the saved bearer token |
| Live events | Socket.IO client/server | Updates clients when donations are posted, claimed, or picked up |
| Maps | MapLibre GL JS | Renders the interactive donation map and markers |
| Styling | Tailwind CSS plus project CSS | Utility styling and shared visual rules |
| Backend runtime/API | Node.js and Express 4 | Runs the JSON API, auth middleware, file handling, and Socket.IO server |
| Database | MongoDB with Mongoose 8 | Stores users and donation documents, with GeoJSON and 2dsphere indexes |
| Authentication | JWT and bcryptjs | Bearer-token API/socket authentication; salted password hashing |
| Image upload | Multer | Receives and validates donor food photos |
| QR verification | `qrcode`, `html5-qrcode`, UUID | Creates a per-claim QR token, scans it in the browser, and verifies pickup |
| Hosting shape | Static frontend + backend service + MongoDB | Separates the built browser app, API process, and database |

## Why the current choices fit

### React + Vite for the frontend

React fits a screen-based product where forms, cards, dashboards, map panels, and dialogs are composed from reusable pieces. It also fits the existing frontend because the app already uses React Context for shared user and donation state. Vite supplies a development server with fast refresh and a production build; it keeps the browser app deployable as static files. React describes its component model in its [official documentation](https://react.dev/), and Vite documents its dev-server/build workflow in the [Vite guide](https://vite.dev/guide/).

**Alternatives:** Vue or Svelte would also support this UI and may feel simpler to some teams. Angular provides a more prescriptive full framework, useful for larger teams that want built-in conventions, but it is heavier for this app. Next.js or another server-rendering framework helps when public pages need search indexing, server rendering, or server-side workflows; this app's main value is authenticated dashboards and interactive maps, so a client-rendered SPA is straightforward. Create React App is not a good new-project default compared with Vite's current build workflow.

### Node.js + Express for the API

Node lets the browser and server share the same language and data shapes. Express is a small HTTP layer that matches the project's compact REST API and makes it easy to attach auth, upload, and role middleware. Running Socket.IO alongside the API also keeps the initial deployment architecture simple.

**Alternatives:** Fastify is a good Node option when stronger schema-driven validation and higher request throughput are priorities. NestJS adds dependency injection and a more structured architecture for a growing team, at the cost of more concepts and boilerplate. Django/DRF or FastAPI can be better when Python skills, admin tooling, or data/ML integrations dominate. Spring Boot or ASP.NET Core may be preferable in organizations already standardized on Java or .NET. None is automatically faster to build with than the language and conventions a team already knows.

### MongoDB + Mongoose for users and donations

The central records are mostly self-contained documents: a donation has food details, status, location, timing, and claim/verification fields. MongoDB stores GeoJSON points and supports `2dsphere` indexes and nearby queries, which match the 5 km discovery flow. Mongoose adds schemas, validation, references, and indexes in the Node code. See MongoDB's [geospatial index](https://www.mongodb.com/docs/manual/core/indexes/index-types/index-geospatial/) and [geospatial query](https://www.mongodb.com/docs/manual/geospatial-queries/) documentation.

**Alternatives:** PostgreSQL with PostGIS is the strongest alternative if the product needs relational integrity, richer multi-table reporting, complex joins, or advanced spatial analysis. It is often the better fit for audited transaction and analytics-heavy workflows, though it requires relational schema design and SQL knowledge. MySQL can store spatial values but is less commonly selected for advanced GIS work than PostGIS. Firebase/Firestore offers managed realtime features and fast prototyping, but geospatial radius searches and relational reporting often require extra indexing patterns or additional services. Redis is useful for caching/presence, not as the primary durable source of truth for these records.

**Trade-off to watch:** claims and pickup state live on the donation document, which makes a single conditional update simple and race-safe. If a future version needs full claim history, disputes, cancellations, audit trails, or multiple pickup attempts, add explicit event/history records or move to a relational/event-oriented model. Do not choose MongoDB solely because its schema is flexible; choose it because the document and geo query patterns fit.

### Socket.IO for live updates

The product needs server-initiated updates so nearby NGOs and the donor can see state changes without refreshing. Socket.IO provides event-based client/server communication, reconnection, and a fallback transport when WebSocket cannot be used. The app authenticates sockets with the same JWT and emits targeted events to role/user rooms. See the [Socket.IO overview](https://socket.io/).

**Alternatives:** Server-Sent Events (SSE) are simpler and work well when updates only travel server-to-browser; browser actions still use HTTP. Native WebSockets are a smaller protocol layer but require more reconnect, event, and fallback behavior to be implemented by the app. Short polling is easiest to operate but wastes requests and makes updates feel delayed. A managed pub/sub or realtime service can help with multiple backend instances, but adds a provider dependency and cost. If deploying multiple API instances, configure a Socket.IO-compatible adapter/message broker; the in-memory room state in one process is not enough to broadcast across instances.

### MapLibre GL JS for the map

The map is a core NGO discovery surface, and MapLibre supports interactive vector-tile maps and custom marker/layer rendering in the browser. It is open source and does not lock the renderer to a single commercial map vendor; a style and tile source still have to be selected and operated. The [MapLibre GL JS docs](https://maplibre.org/maplibre-gl-js/docs/) describe browser rendering and style documents.

**Alternatives:** Leaflet is lightweight and easy to learn, especially for simpler raster-tile maps; it may suit a basic marker map with less custom rendering. Mapbox GL JS offers a polished commercial ecosystem and hosted services, but introduces vendor terms, account configuration, and potentially usage-based cost. Google Maps offers familiar maps and strong place services, but is also a commercial API with billing and key restrictions. OpenLayers is feature-rich and suited to more GIS-heavy interfaces, though it can be more than this project needs. In all cases, map rendering library and map data/tile provider are separate choices; check provider terms, attribution, quotas, and reliability before production.

### JWT, bcryptjs, and role middleware

JWT bearer tokens are straightforward for the browser API and Socket.IO handshake, and the server checks user identity and role. bcryptjs hashes passwords before storage. Role middleware keeps donor-only and NGO-only routes explicit.

**Alternatives:** Server-side sessions with secure, HttpOnly cookies make token revocation and browser storage safer to manage, but require session storage and careful cross-site cookie/CSRF configuration. A managed identity provider (Auth0, Clerk, Cognito, Firebase Auth, etc.) can reduce password-reset, MFA, and account-security work, but adds vendor integration and cost. For a production service, revisit token storage, rotation/revocation, refresh behavior, rate limits, account recovery, MFA, and audit needs; JWT is a format, not a complete identity system.

### Multer and local uploads

Multer fits Express multipart forms and is enough for the current donor photo flow. The implementation limits file size, checks accepted extensions/MIME types and inspects image signatures. The README already notes that local `backend/uploads` storage needs persistent disk in production.

**Alternatives:** Object storage such as S3-compatible storage, Google Cloud Storage, or Azure Blob is usually a stronger production choice for durable photos, horizontal scaling, CDN delivery, and lifecycle policies. A direct browser-to-object-storage upload using signed URLs can keep large files away from the API, but adds setup and upload-state handling. A hosted image service adds resizing and transformations but creates a provider dependency. Local disk is simplest for development and a single persistent server, but ephemeral hosting filesystems can lose files at restart/deploy and multiple instances do not share them.

### QR code libraries

The backend generates the QR image at claim time; the browser scanner reads the payload and posts the token to the API. A random UUID token is tied to the donation and claiming NGO, and the server performs the actual authorization/state transition. The QR is therefore a transport for a verification token; the client scan alone never proves pickup.

**Alternatives:** A numeric pickup code supports manual entry when camera access is unavailable, but is easier to mistype and can be guessed unless rate-limited. NFC or a deep link can improve a native mobile flow but depends on device support and app installation. A signed QR payload could avoid storing some token data, but it would still need expiration, one-time-use tracking, and authorization checks. The current QR implementation is a reasonable web MVP choice; production should avoid exposing reusable secrets beyond the intended pickup and consider token expiry/rotation and rate limiting.

### Supporting libraries

- **Axios vs `fetch`:** Axios centralizes base URL, auth headers, and response handling. Native `fetch` removes a dependency and is enough for this API, but common error handling and interceptors need to be built explicitly.
- **React Router vs framework routing:** React Router is adequate for the current client-side pages and role-gated flows. File-system routing in Next.js or Remix becomes attractive with server rendering and server actions.
- **Tailwind vs CSS Modules/design system:** Tailwind makes component styling quick and keeps many decisions near markup. CSS Modules or plain CSS provide familiar semantic styles and less utility-class density. A component library/design system improves consistency as the app grows, but can constrain bespoke UI and adds dependency choices.
- **`html5-qrcode` vs native camera APIs:** The library handles camera/scanner setup across browsers. Direct `BarcodeDetector`/MediaDevices use can reduce dependencies but has browser support and decoding details to manage; a manual token field remains useful as a fallback.
- **Mongoose vs MongoDB driver:** Mongoose provides model schemas and middleware that match this codebase. The official driver offers more direct control and less ODM behavior, but validation and model conventions must be designed separately.

## Why this is a good fit for the current project

The stack makes the main workflow direct: React handles role-based screens; Express exposes a small REST API; MongoDB queries nearby GeoJSON donations; Socket.IO sends state changes; and the QR token completes a server-authorized pickup transition. JavaScript across the client and server keeps the initial team/tooling footprint small. The pieces are also replaceable: map tile provider, upload storage, database, or live-event transport can change without redesigning every screen.

This is a fit judgment, not proof that the stack is objectively better than every alternative. The most likely reasons to revisit decisions are:

- Choose **PostgreSQL/PostGIS** if reporting, relational constraints, and auditability become dominant.
- Choose **object storage** before deploying photos to ephemeral or multi-instance infrastructure.
- Add a **Socket.IO adapter or managed event service** when the backend runs on multiple instances.
- Choose **managed authentication** when MFA, account recovery, social login, or compliance requirements become significant.
- Reassess **MapLibre and its tile source** based on attribution, uptime, quotas, and actual deployment traffic.
- Consider **TypeScript** if the team grows or API payload/state bugs become costly; the current app is JavaScript, so this adds migration effort and build/type conventions.

## Sources

- [React documentation](https://react.dev/)
- [Vite guide](https://vite.dev/guide/)
- [MongoDB geospatial indexes](https://www.mongodb.com/docs/manual/core/indexes/index-types/index-geospatial/)
- [MongoDB geospatial queries](https://www.mongodb.com/docs/manual/geospatial-queries/)
- [Socket.IO](https://socket.io/)
- [MapLibre GL JS documentation](https://maplibre.org/maplibre-gl-js/docs/)
