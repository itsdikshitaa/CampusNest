# CampusNest

CampusNest helps students in Bengaluru find a room or paying guest accommodation near college. A student can check the rent, deposit, meal plan and bed count before contacting the owner. An owner can mark the last bed as taken without deleting the listing.

## Run locally

Use Node.js 22.13+ or Node.js 24 and npm. From the repository root run the following commands.

```sh
npm ci
npm run dev
```

Open [CampusNest](http://127.0.0.1:3000). On first use the local MongoDB launcher downloads a real MongoDB binary. On the Windows test machine the archive was about 782 MB. Allow time and disk space for the download and extraction. Later runs reuse the binary. The local WiredTiger database persists under `~/.campusnest/data`. Run one copy of the app at a time. Stop it with Ctrl+C.

For an existing MongoDB deployment, set the environment variable `MONGODB_URI` to a connection string containing a dedicated database name before starting the app. For example, in PowerShell use `$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/campusnest'`. Set `SEED_DEMO=false` to skip inserting the nine demo rooms on startup. This preserves existing data. Set `PORT` to change the port.

To run the production build, stop the development server first.

```sh
npm run build
npm start
```

## Two-minute demo

1. Search for **PGs near Christ University**. The nine sample records give eight available beds at six properties within 3 km. Choose **Within 1 km** to see Maple Residency and Skyline PG with three beds between them. Return to 3 km and choose **Up to ₹8,000** and **Meals included**. Open **Olive House PG** to see the deposit and vacancies.
2. Save it with the heart, check **Saved**, then reload to show that the shortlist persists.
3. Click **List a room**. Enter a Bengaluru locality, college, distance, monthly rent, deposit, one available bed and an example email. Optionally attach a photo. Publish the listing.
4. Open **Explore**, clear filters and save the new room. Under **My listings**, open it, select **Edit listing**, set available beds to zero and save.
5. Explore hides full properties by default. Search for the new listing by name to see **Full**, then switch to **Available only** to see the vacancy message. It also remains marked **Full** under Saved and My listings. Change the bed count back or delete the demo listing from its edit form.

## How search works

- Type a college, locality or PG name. Select a suggestion with a click or the arrow keys and Enter. Selecting an area or PG shows college links with the shortest distance from matching listings. For example, try **Koramangala**.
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

Run `npm test`. Tests use disposable databases even when `MONGODB_URI` is set. They cover duplicate seeding, combined filters and sorting, input validation, database writes, stale updates, ownership, deletion, database error handling and immediate restart recovery.

The browser checks covered filtering, no results, saved rooms across reloads, uploading and viewing a photo, publishing, marking a listing full, deleting, and recovering from a failed API request. The layout was checked at widths from 320 to 1440 pixels.

## Known limitations

- The nine sample listings, email addresses and distances are fictional. The campus artwork and room photos are AI-generated. Owners supply their own distances and vacancy counts. Only the four demo campuses have approximate map pins. Additional colleges are searchable through their listings. Straight-line distances may differ from travel distances.
- This is a local demo. Listing management depends on a browser cookie that expires after 90 days. Clearing it loses edit access. Saved IDs live in local storage on that device. There is no account recovery or cross-device sync.
- Contact emails are public. The app opens the user's email client. It does not manage bookings or send email.
- The browser downloads listing metadata and filters it locally. For a larger dataset, move filtering and pagination into the API. Photos are resized to JPEG in the browser and stored with their listing.
- The development server requires a manual restart after backend changes. Refresh the page for client changes.

See [Code0 activity log](CODE0.md) for the status of the required extension work.

<details>
<summary>Demo image credits and generation prompts</summary>

The built-in ImageGen tool generated the [campus banner](client/public/images/campus.webp) and the nine room photos in [client/public/images](client/public/images). The room sheet was split into individual WebP assets for the cards.

**Campus banner**

Generate a very wide panoramic editorial illustration 3:1 aspect ratio. This is a banner art asset (no text) for a student housing site in Bengaluru. Very pale pastel mint green sky and soft sunlit airy clouds. A sweeping charming illustrated street scene with a small group of young adult Indian students walking with backpacks, a parked mint scooter, lush green leafy tropical street trees and tall coconut palms, coral peach and golden university residence buildings, a clock tower in background, distant soft city skyline, tiny birds. Carefully composed hand-painted gouache with fine clean ink linework and very subtle paper grain, warm modern travel poster, beautifully crafted pastel details, sunlit, sophisticated, natural, joyful. The scene extends along the lower half, figures large enough to see on right foreground. Arrange the important buildings and people center-right, tallest palms at right. Far left edge fades to pale mint as it will be blended out. Keep top 15% sky. No writing, no typography, no signage, no borders, no UI. Landscape ultra wide.

**Room photos**

One high resolution photographic contact sheet for a property rental website exactly 3 columns x 3 rows (9 separate photographs), equal-sized edge-to-edge rectangular panels, NO spaces between images, NO frames, no text or graphics, no people. Entire sheet landscape 3:2 aspect ratio, each panel landscape 3:2. Each photograph a distinct stylish affordable student room in Bengaluru India with plenty of clear bright daylight and warm natural colors, compelling interior photography, authentic Indian upper middle class PG, neat, personal touches, realistic, not luxury. Top left: cozy twin room two single wooden beds with white sheets and warm muted terracotta throws, a tall sunlit window on left, hanging plant, framed prints. Top center: different bright modern single bed, sage green wall, soft white duvet and muted green pillow, small desk to right facing window with city trees outside. Top right: two side by side wooden beds blue blankets, large sunlit windows with tan curtains and warm ivory walls, viewed from foot. Middle row: sunny boho bedroom rattan details single bed, triple beds with mustard yellow throws, twin student room with bright white walls and plants. Bottom row: airy single bed desk and plants, neat triple beds pale blues, charming peach and white twin bedroom. Equal thirds in both axes, zero gutters, realistic photographs fill every panel.

</details>
