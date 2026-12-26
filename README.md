# CampusNest

CampusNest helps students find rooms and paying guest accommodation near Lovely Professional University (LPU) in Phagwara and four campuses in Bengaluru. Students can check rent, deposit, meals and bed counts. Owners can mark the last bed as taken without deleting the listing.

[Open CampusNest](https://campusnest-9kpi.onrender.com/) · [Explore the LPU demo](https://campusnest-9kpi.onrender.com/?q=LPU)

## Try the LPU search

CampusNest now opens on **LPU, Phagwara**. It includes 33 public LPU-area directory entries, concentrated around Law Gate, Green Valley, Simar Enclave, University View and Maheru. Listings link to public sources and Google Maps area searches. Where sources do not publish current rent or vacancies, those fields are omitted. The browser requests location and calculates each displayed distance locally. These distances use sample property pins, and all cards use sample photos. The nine Bengaluru examples remain fictional demo listings and are available from the **Bengaluru** quick search. The **List a room** form pre-fills the selected campus and city.

The campus is in Phagwara, Punjab. [LPU contact information](https://www.lpu.in/contact-us/contact-us.php). The search uses an approximate campus point from [OpenStreetMap via Mapcarta](https://mapcarta.com/N1406003115). The neighbourhood names reflect the [area around LPU](https://theprint.in/india/education/around-lpu-how-a-rural-backwater-turned-into-a-student-hub-buzzing-with-activity-opportunity/3059441/). Bengaluru demo prices, properties, pins and vacancies are illustrative.

React renders the search and listing forms. A Node.js process serves the frontend and the Express API from one origin. The API uses the MongoDB driver to store listings, photos and ownership information.

## Run locally

Use Node.js 22.13+ or Node.js 24 and npm. From the repository root run the following commands.

```sh
npm ci
npm run dev
```

Open [CampusNest](http://127.0.0.1:3000). On first use the local MongoDB launcher downloads a real MongoDB binary. On the Windows test machine the archive was about 782 MB. Allow time and disk space for the download and extraction. Later runs reuse the binary. The local WiredTiger database persists under `~/.campusnest/data`. Run one copy of the app at a time. Stop it with Ctrl+C.

For an existing MongoDB deployment, set the environment variable `MONGODB_URI` to a connection string containing a dedicated database name before starting the app. For example, in PowerShell use `$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/campusnest'`. Set `SEED_DEMO=false` to skip inserting the 13 demo listings on startup. Existing records are preserved. Set `PORT` to change the port.

To run the production build, stop the development server first.

```sh
npm run build
npm start
```

## Deploy on Render with MongoDB Atlas

The [Render Blueprint](render.yaml) defines one Node.js web service on the free plan in Singapore. Its build runs `npm ci --include=dev && npm run build` and its start command is `npm start`. On Render the server requires a database URI and listens on the assigned port.

1. In Atlas, create or choose a database user with read and write access to the dedicated `campusnest` database. In the cluster's **Connect** dialog, choose **Drivers and Client Libraries** and copy the Node.js connection string. Insert the database credentials privately and set the path after the host to `/campusnest`. Preserve any query options. Follow MongoDB's [connection string rules](https://www.mongodb.com/docs/manual/reference/connection-string-formats/) for special characters.
2. Open [Render's Blueprint setup](https://dashboard.render.com/select-repo?type=blueprint), connect the GitHub repository, choose `main` and use the root `render.yaml`. Put the complete Atlas URI in **MONGODB_URI** when prompted. The Blueprint uses `sync: false` to keep this secret out of Git. Review the service plan before deploying. See [Render Blueprints](https://render.com/docs/infrastructure-as-code).
3. Once the service exists, copy its [outbound IP ranges](https://render.com/docs/outbound-ip-addresses) under **Connect → Outbound** into the [Atlas project IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/). If the first deploy timed out waiting for database access, redeploy after the access list is active.
4. Check that the public HTTPS homepage loads and `/api/rooms` returns a JSON array. An empty database with `SEED_DEMO=true` starts with 33 LPU directory entries and nine fictional Bengaluru examples. Run the walkthrough below to check writes, owner access and vacancy refresh. Only use fictional contact details for a public demo.

An existing local database is separate from Atlas. Startup creates the sample listings on Atlas and leaves personal local listings on the original machine.

## Two-minute demo

1. Search for **PGs near Christ University**. The Bengaluru examples give eight available beds at six properties within 3 km. Choose **Within 1 km** to see Maple Residency and Skyline PG with three beds between them. Return to 3 km and choose **Up to ₹8,000** and **Meals included**. Open **Olive House PG** to see the deposit and vacancies.
2. Save it with the heart, check **Saved**, then reload to show that the shortlist persists.
3. Click **List a room**. Check the college and city, then enter a property name, locality, distance, monthly rent, deposit, one available bed and an example email. Optionally attach a photo. Publish the listing.
4. Open **Explore**, clear filters and save the new room. Under **My listings**, open it, select **Edit listing**, set available beds to zero and save.
5. Explore hides full properties by default. Search for the new listing by name to see **Full**, then switch to **Available only** to see the vacancy message. It also remains marked **Full** under Saved and My listings. Change the bed count back or delete the demo listing from its edit form.

## How search works

- Type a college, city, locality or PG name. Select a suggestion with a click or the arrow keys and Enter. Selecting an area or PG shows college links with the shortest distance from matching listings. For example, try **Maheru** or **Koramangala**.
- Try **vacant rooms near Christ University** or **available PGs in SG Palya**. These phrases select **Available only** by default. Plain college searches include full properties too. Use the availability filter to override either default.
- Campus and **Near me** searches default to 3 km, nearest first. The radius, budget, room type, gender and meals narrow the matches. The summary counts available beds and full properties across those matches. Availability controls which cards appear.
- **Near me** uses the browser's location permission on demand. The React app computes distances locally. Each listing can include an optional public map pin. The owner's distance applies to the named campus. Additional campuses and location searches use straight-line distances between pins. Listings without coordinates remain searchable by name, area and the owner's college.
- Availability refreshes when a search is submitted, when the window regains focus and every 30 seconds while the page is visible.

## Structure

- `client/src/main.jsx` coordinates the Explore, Saved and My listings views. `Browse.jsx` renders filters, cards and details. `LocationSearch.jsx` handles place suggestions and browser location. `search.js` handles matching, distances, vacancy counts and sorting. `ListingForm.jsx` handles create, edit and delete. `rooms.js` contains API calls, image resizing and shared form choices.
- `server/index.js` starts Express and serves the React app through Vite in development or from `dist` after a build.
- `server/app.js` validates requests with Zod and uses the MongoDB Node.js driver. `database.js` manages the database lifecycle. `seed.js` inserts fictional examples once using upserts.
- `server/app.test.js` runs API and persistence tests against isolated MongoDB processes.

## API

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/rooms` | Listing metadata, including availability, photo URL and whether this browser owns each room |
| GET | `/api/rooms/:id/photo` | Uploaded JPEG for one listing |
| POST | `/api/rooms` | Validate and insert a room, returning 201 |
| PUT | `/api/rooms/:id` | Replace editable fields using the current version, preserving the existing photo if omitted |
| DELETE | `/api/rooms/:id` | Delete an owned listing using the current version, returning 204 |

The API accepts JSON. Invalid input returns 400, inaccessible or missing listings return 404, and stale updates return 409. Oversized bodies return 413. Database failures return 500 with a generic message. The browser sends an HTTP-only random cookie. MongoDB stores its hash as the owner identifier. Update and delete operations match the ID, owner and version in one write.

## Verification

Run `npm test`. The 14 tests use disposable databases even when `MONGODB_URI` is set. They cover duplicate seeding, LPU aliases and vacancies, city filters, sorting, cross-campus searches, input validation, database writes, competing updates, ownership, deletion, database errors and edits after an immediate restart.

The browser checks covered filtering, no results, saved rooms across reloads, uploading and viewing a photo, publishing, marking a listing full, deleting, and recovering from a failed API request. The layout was checked at widths from 320 to 1440 pixels.

## Known limitations

- The nine Bengaluru sample listings, their email addresses and distances are fictional. The 33 LPU-area directory entries were checked against public listings on 27 December 2026; they are not owner-verified, and prices, rooms and vacancies can change. Sample PG pins and photos are illustrative. Browser location is used only in client-side distance calculations and is not sent to the server. Additional colleges are searchable through their listings. Straight-line distances may differ from travel distances.
- Listing management depends on a browser cookie that expires after 90 days. Clearing it loses edit access. Saved IDs live in local storage on that device. There is no account recovery or cross-device sync.
- This demo allows anyone to publish a listing. A public marketplace would need moderation, abuse prevention and owner verification.
- Contact emails are public. The app opens the user's email client. It does not manage bookings or send email.
- The browser downloads listing metadata and filters it locally. For a larger dataset, move filtering and pagination into the API. Photos are resized to JPEG in the browser and stored with their listing.
- The development server requires a manual restart after backend changes. Refresh the page for client changes.

The [Code0 activity log](CODE0.md) documents three development reviews, independent checks and the resulting changes.

<details>
<summary>Demo image credits and generation prompts</summary>

The built-in ImageGen tool generated the [campus banner](client/public/images/campus.webp) and 13 room photos in [client/public/images](client/public/images). The first nine came from a single sheet. The four LPU images were generated individually and converted to WebP.

**Campus banner**

Generate a very wide panoramic editorial illustration 3:1 aspect ratio. This is a banner art asset (no text) for a student housing site in Bengaluru. Very pale pastel mint green sky and soft sunlit airy clouds. A sweeping charming illustrated street scene with a small group of young adult Indian students walking with backpacks, a parked mint scooter, lush green leafy tropical street trees and tall coconut palms, coral peach and golden university residence buildings, a clock tower in background, distant soft city skyline, tiny birds. Carefully composed hand-painted gouache with fine clean ink linework and very subtle paper grain, warm modern travel poster, beautifully crafted pastel details, sunlit, sophisticated, natural, joyful. The scene extends along the lower half, figures large enough to see on right foreground. Arrange the important buildings and people center-right, tallest palms at right. Far left edge fades to pale mint as it will be blended out. Keep top 15% sky. No writing, no typography, no signage, no borders, no UI. Landscape ultra wide.

**Room photos**

One high resolution photographic contact sheet for a property rental website exactly 3 columns x 3 rows (9 separate photographs), equal-sized edge-to-edge rectangular panels, NO spaces between images, NO frames, no text or graphics, no people. Entire sheet landscape 3:2 aspect ratio, each panel landscape 3:2. Each photograph a distinct stylish affordable student room in Bengaluru India with plenty of clear bright daylight and warm natural colors, compelling interior photography, authentic Indian upper middle class PG, neat, personal touches, realistic, not luxury. Top left: cozy twin room two single wooden beds with white sheets and warm muted terracotta throws, a tall sunlit window on left, hanging plant, framed prints. Top center: different bright modern single bed, sage green wall, soft white duvet and muted green pillow, small desk to right facing window with city trees outside. Top right: two side by side wooden beds blue blankets, large sunlit windows with tan curtains and warm ivory walls, viewed from foot. Middle row: sunny boho bedroom rattan details single bed, triple beds with mustard yellow throws, twin student room with bright white walls and plants. Bottom row: airy single bed desk and plants, neat triple beds pale blues, charming peach and white twin bedroom. Equal thirds in both axes, zero gutters, realistic photographs fill every panel.

**LPU room prompts**

Each LPU prompt used the common brief below followed by one scene.

> Use case: photorealistic-natural. Generate one 16:9 horizontal interior photograph for a fictional student PG listing near Phagwara, Punjab, India. Natural window light, realistic everyday materials, practical furnishings, tidy, welcoming and affordable. Eye-level wide lens, straight verticals. Keep all beds identifiable in the middle of the frame for a wide website card crop. One full bleed photograph. No people, words, brands, watermark or collage.

- [Room 10](client/public/images/room-10.webp) — Two separate single wooden beds along opposite walls, sage green patterned cotton bedspreads and off-white pillows, a little study table and chairs at the far window with a leafy neem tree outside. Matte cream plaster, simple tiled floor, a muted mustard curtain, sun filtering through the window.
- [Room 11](client/public/images/room-11.webp) — One single bed with a terracotta cotton throw against a warm ivory wall, a wood laminate desk with a small reading lamp by a grilled window to the left, a tan cupboard, pale stone tile floor, a compact private room viewed diagonally from the doorway in soft morning light.
- [Room 12](client/public/images/room-12.webp) — Three separate parallel single beds with denim blue and grey cotton sheets, wooden headboards, simple shared study desks, a tall blue steel wardrobe, pale cool walls, daylight through a broad barred window on the right. Wide view from the foot end clearly showing all three beds and the narrow aisles.
- [Room 13](client/public/images/room-13.webp) — One single light-wood bed with a soft yellow block print quilt and white pillow by a broad window overlooking trees, a light teal accent wall, a compact wooden desk with a chair and two unmarked books, and a simple shelf. Warm late afternoon sunlight. Wide view across the room.

</details>
