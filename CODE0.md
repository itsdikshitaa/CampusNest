# Code0 development activity log

The review used the [Frigga CodeZero VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) v2.3.9. The **Git Tree** and **Diff** views showed the files in commit `23778c8` and the subsequent working changes. The findings below come from reading those diffs and running independent checks. CodeZero Chat returned no review because one provider failed to start and the other required a separate sign-in.

## 1. Debugging vacancy searches

**How Code0 helped.** The Git Tree diff for [search.js](client/src/search.js) showed the campus names, aliases and the rules in `searchTerms` together. The prefix list handled “vacancies” but left “vacant rooms” and “available PGs” in the place name. Reviewing the working diff also showed which campus labels would be used without an owner-supplied name.

**Independent check.** With one available bed, “Christ University” returned one bed while “vacant rooms near Christ University”, “available PGs near Christ University” and “Olive House PG vacancy” each returned zero. A separate case used a pinned room near Christ University whose owner named Jain University as the nearest campus. The original search missed that room when no listing named Christ University.

**Outcome.** All four failing cases now find the bed. Vacancy phrases default to available properties. The summary still counts full properties, and an explicit availability filter takes precedence. Mapped colleges remain searchable without a direct listing. In Brave, selecting the Christ University suggestion preserved **Available only** and showed six properties within 3 km on the demo data.

## 2. Testing simultaneous edits

**How Code0 helped.** Switching between [app.js](server/app.js) and [app.test.js](server/app.test.js) in the same commit exposed a gap in test coverage. The API checks the owner, listing ID and version in a single database operation. The original test waited for one edit to finish before submitting the stale edit.

**Independent check.** A new Supertest case submits two updates from the same owner with the same starting version using `Promise.all`. The requests set different bed counts. A separate GET reads back the saved listing.

**Outcome.** One update returned 200 and the other returned 409. The stored vacancy count matched the successful update, and the version increased exactly once. The existing test still rejects another browser's edit and delete with 404. No API change was needed.

## 3. Verifying ownership after MongoDB restarts

**How Code0 helped.** The CodeZero diff for [database.js](server/database.js) showed the persistent data path and journal acknowledgement. The restart test in the same Git Tree stopped after checking the listing ID and the `mine` flag. It never attempted an edit after reopening the database.

**Independent check.** The extended test creates a listing, closes MongoDB, reopens the same isolated data directory and reuses the original browser cookie to set the bed count to zero. It then queries MongoDB directly.

**Outcome.** The update returned 200. The stored room had zero beds available and its version increased from 1 to 2. This covers an orderly local restart. It does not simulate an Atlas outage or a power failure.

## Reproducing the checks

Run `npm ci`, `npm test` and `npm run build` from the repository root. All 11 tests passed in the verification run. The tests launch isolated MongoDB instances. The [README](README.md) includes the browser walkthrough.
