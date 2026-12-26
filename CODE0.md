# Code0 development activity log

**Status — pending.** The Frigga CodeZero extension (frigga.code0 v2.3.9) was installed in VS Code. Restricted Mode blocked extension commands. The three prompts below are prepared for Code0. The checks were run independently during development. No Code0 responses have been recorded yet.

For each activity, record the specific advice Code0 gave, the change accepted or rejected and the observed outcome after rerunning the relevant check.

## 1. Review how vacancy changes affect students

**Prompt for Code0**

> Trace a listing with one bed through client/src/ListingForm.jsx, server/app.js and client/src/rooms.js when its owner sets available beds to zero. Look for cases where the student could still see it as available. Identify one small improvement and a way to verify it.

**How Code0 helped** — Pending extension response.

**Independent verification** — Created a room in Chrome, added it to Saved, set its vacancy count to zero, and checked that Explore hid it while Saved showed Full. The automated ownership test also checks the stored count and filtered results.

**Final outcome after review** — Pending.

## 2. Check authorization and concurrent edits

**Prompt for Code0**

> Review the ownership and version checks in server/app.js. Can a second browser change another owner's listing? Can an old tab overwrite a newer edit? Inspect server/app.test.js and suggest one missing regression test.

**How Code0 helped** — Pending extension response.

**Independent verification** — Ran npm test with two Supertest agents. An unrelated browser received 404 on edit and delete. A stale version received 409. The owner could delete the latest version, and MongoDB returned no matching document afterwards.

**Final outcome after review** — Pending.

## 3. Investigate data persistence after an immediate restart

**Prompt for Code0**

> Review server/database.js and the restart test in server/app.test.js. An early run lost a newly acknowledged listing after an immediate local MongoDB restart. Explain what journal acknowledgement changes, what the test proves, and one remaining failure case to test.

**How Code0 helped** — Pending extension response.

**Independent verification** — The first restart test failed because the reopened collection lacked the new listing. After enabling journal acknowledgement, two consecutive runs passed. The restored listing had the original ID and the browser retained edit access.

**Final outcome after review** — Pending.
