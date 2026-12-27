# CampusNest

CampusNest is a student PG marketplace that starts with Lovely Professional University in Phagwara. Students can search and compare homes, estimate stay costs, save listings, ask for visits and review properties. Owners manage property details, room types, bed status, pricing and visit requests. Admins review listings and feedback and verify owners and properties.

The app uses React 19 and Vite, Express 5, Mongoose 9 and MongoDB. The repo is an npm workspace with separate `client/` and `server/` projects.

## Run locally

Use Node.js 22.13+ and npm 10+. From the repository root:

```sh
npm install
npm run dev
```

Open [CampusNest on Vite](http://127.0.0.1:5173). Vite proxies `/api` to the Express server on port 3000. If `MONGODB_URI` is blank in development, the server starts a local persistent MongoDB instance at `~/.campusnest-marketplace/data`; its first start may download a MongoDB binary. To use a local MongoDB or Atlas, copy `server/.env.example` to `server/.env` and set `MONGODB_URI`.

With `SEED_DEMO=true`, startup idempotently seeds sample LPU-area and Bengaluru listings. Sample listings have demo labels. Public LPU directory references preserve source links, show only published price details, and mark source rates as starting prices when the publisher does. Unpublished prices and vacancies stay empty. Directory cards use clearly labelled sample photos; demo map pins, photos, room inventory and pricing are illustrative.

For a production build and local production server:

```sh
npm run build
npm start
```

The production server serves the built client and API from the same origin. Check `GET /api/health` for the service health response.

## Environment

- `server/.env.example` lists database, cookie/JWT, seed and optional first-admin settings. Production requires `MONGODB_URI`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`; the two JWT secrets must differ.
- `client/.env.example` supports `VITE_API_URL` for a separately hosted API. Leave it blank for the same-origin deployment in `render.yaml`.
- Set `CLIENT_ORIGIN` to a comma-separated list only when the browser client is hosted on separate origins. Same-origin requests are accepted automatically. Keep `COOKIE_SAME_SITE=lax` for the included same-origin Render deployment; use `COOKIE_SAME_SITE=none` for a cross-site HTTPS client and API. Production cookies are always `Secure`.
- Set `SEED_DEMO=false` to skip demo data. Existing records are not deleted.
- Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` privately once to bootstrap the first admin. The application only creates this account when the email is not already registered.

## Application areas

| Area | Main routes | Capabilities |
| --- | --- | --- |
| Home | `/` | LPU-first discovery, study-friendly, budget-friendly and pet-friendly searches, featured cards |
| Explore | `/explore` | Search and filters for city, location, rent, gender policy, room type, amenities and lifestyle |
| Property detail | `/property/:slug` | Gallery, live room/bed counts, rules, facilities, source links, visit request, reviews and true-cost calculator |
| Smart match | `/matches` | Preference-based match score with reasons |
| Saved homes | `/saved` | Account-backed wishlist |
| Compare | `/compare` | Side-by-side comparison of up to three selected properties |
| My visits | `/visits` | Student visit request status and cancellation |
| Owner studio | `/owner` | Listing CRUD, photo URLs, room/bed controls, pricing and visit decisions |
| Admin workspace | `/admin` | Listing and review moderation, owner/property verification and account suspension |

Browser geolocation is requested for distance labels. Haversine distances are calculated on the client and are not sent to the API. Public search includes only listings with a complete map pin, so each visible property can show a distance when location access is granted. The source-linked LPU directory pins match Google Maps place listings. Directory entries without a confirmed map place remain inactive until a pin is verified. Demo pins are illustrative. Location access can be declined; the app does not send device coordinates to the server.

## Architecture

```text
client/
  src/
    auth/          session and marketplace contexts
    components/    app shell, cards, shared UI, error boundary
    lib/           formatting and distance helpers
    pages/         home, explore, detail, tenant, owner and admin views
    api.js         credentialed API client and refresh retry
server/
  src/
    config/        environment and MongoDB connection
    controllers/   auth, properties, owner, tenant workflows and admin
    middleware/    role guards, request limits and origin validation
    models/        User, Property, Room, Bed, Visit and Review
    routes/        modular Express routers
    services/      token and property serialization logic
    schemas.js     Zod request schemas
    seed.js        idempotent demo data
  http/            REST Client API examples
```

### MongoDB relationships

- `User` has a role (`tenant`, `owner`, `admin`), a bcrypt password hash, an account status, verification state, a wishlist of `Property` references and one hashed refresh-token record.
- `Property` belongs to an owner when owner-created. It stores location, campus/locality, gender policy, amenities, photos, house rules, approval state, verification state and source references. A 2dsphere index supports geospatial queries.
- `Room` belongs to a property and stores type, capacity, monthly rent, deposit, electricity billing and add-on charges.
- `Bed` belongs to a room and stores bed type, occupancy state, optional tenant and availability date. Future dates stay out of today's vacancy count, and the next opening date is shown on the property detail. Vacancy counts are derived from bed records rather than a separately edited counter.
- `Visit` relates tenant, owner and property with a requested date and state transitions.
- `Review` relates a tenant and property, has a unique `(property, tenant)` index and a moderation state.

Models use timestamps and indexes for email, slug, role/status, property discovery, location, room rent/type, room vacancy and workflow queues.

### Authentication and authorization

Registration accepts tenant or owner roles; admin accounts come from the private bootstrap environment variables. Passwords use bcrypt. Short-lived access JWTs and rotating refresh JWTs use separate secrets and HTTP-only, same-site cookies. Refresh tokens are stored as hashes. Owner, tenant and admin routers use role guards and confirm resource ownership before writes. Authentication, API request rate limits, Helmet headers, Zod validation, body size limits and an origin guard are enabled.

## API

All routes are under `/api`. Protected browser requests use the HTTP-only session cookies.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Public | Health check |
| POST | `/auth/register` | Public | Register a tenant or owner |
| POST | `/auth/login` | Public | Sign in |
| POST | `/auth/refresh` | Refresh cookie | Rotate the session |
| POST | `/auth/logout` | Public | Revoke and clear the session |
| GET | `/auth/me` | Signed in | Current account |
| GET | `/properties` | Public | Search and filter approved properties |
| GET | `/properties/:identifier` | Public | Property detail and approved reviews |
| GET/POST/DELETE | `/wishlist` and `/wishlist/:propertyId` | Tenant | Read, add or remove saved homes |
| GET | `/matches` | Tenant | Rank listings against preferences |
| GET/POST | `/visits` | Tenant | List visits and request a viewing |
| PATCH | `/visits/:visitId/cancel` | Tenant | Cancel a pending or accepted visit |
| POST | `/properties/:propertyId/reviews` | Tenant | Submit a review for moderation |
| GET | `/owner/properties` | Owner | List owned properties |
| POST | `/owner/properties` | Owner | Create a property for review |
| PATCH/DELETE | `/owner/properties/:id` | Owner | Edit or archive an owned property |
| POST | `/owner/properties/:propertyId/rooms` | Owner | Add a room and initial beds |
| GET | `/owner/rooms/:roomId/beds` | Owner | Read bed occupancy and availability dates |
| PATCH/DELETE | `/owner/rooms/:roomId` | Owner | Update room settings or remove a room |
| PATCH | `/owner/beds/:bedId` | Owner | Change occupancy, bed type or availability date |
| GET/PATCH | `/owner/visits` | Owner | Review and decide on visit requests |
| GET | `/admin/overview`, `/admin/queue` | Admin | Counts and moderation queue |
| PATCH | `/admin/properties/:propertyId` | Admin | Approve or reject a listing |
| PATCH | `/admin/properties/:propertyId/verification` | Admin | Verify or unverify an approved property |
| PATCH | `/admin/reviews/:reviewId` | Admin | Approve or reject a review |
| GET/PATCH | `/admin/users` | Admin | List, verify or suspend accounts |

Invalid requests return field-level `400` responses. Missing records return `404`, stale or conflicting workflow changes return `409`, missing authentication returns `401`, and unauthorized roles return `403`. Internal errors return a generic message.

See [server/http/campusnest.http](server/http/campusnest.http) for request examples covering search, registration, room creation, visit scheduling, moderation and verification.

## Deploy on Render with MongoDB Atlas

`render.yaml` builds the client and starts the Express server as one web service. Configure `MONGODB_URI` with a dedicated Atlas database. Render generates independent JWT secrets from the Blueprint. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the service environment if the admin workspace is needed. Restrict Atlas network access to the deployment's outbound addresses. The health check is `/api/health`.

## Operational notes

- Photo fields accept HTTPS image URLs or the bundled sample image paths. For durable owner uploads, connect an object-storage provider and store its URLs; no uploaded file is stored on the app server.
- Owner-submitted properties and edits return to pending review. Both coordinates are required for a property submission or approval, and the owner can open its address in Google Maps to copy the exact pin. The owner remains responsible for accurate room prices and occupancy. Verification is an admin-managed marketplace signal, not an external identity check.
- Visit requests and review moderation are application workflows. Email/SMS delivery and payment collection are not configured.
- This repository includes API examples but does not include a test suite for the new marketplace routes.
