# Campus Parcel Pickup Board

**Assignment 3 · Idea 39.** Mailroom staff log parcels, record notifications, verify pickup codes and return unclaimed parcels. Students sign in to see their own deliveries. The new **Pickup today** feature lets a student tell the mailroom they plan to collect a ready parcel. Staff can see the count and filter the register to those parcels. Plans expire at midnight in `Asia/Karachi` and clear when a parcel is collected or returned.

The assigned workflow flags Arrived and Notified parcels as Unclaimed after seven elapsed days. Unclaimed parcels can still be collected with the right code or returned by staff. No additional instructor variant was assigned. Marking a parcel notified records the mailroom’s action in the board.

## Run the local demo

Use Node.js 24 LTS (Node.js 22.12 or newer in the 22.x line also works), npm and a MongoDB Atlas cluster or a running local MongoDB server. In PowerShell, run these commands from the repository root:

```powershell
git switch Assignment-3/MERN-App
npm.cmd ci
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
```

Add the following settings to the root `.env`. Use `mongodb://127.0.0.1:27017` for a local MongoDB server. Use the Atlas URI from the next section for a hosted database. The two demo passwords shown here are examples for a local demonstration. Set private values for any hosted demo.

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=campus_parcels
DEMO_STAFF_PASSWORD=staff-demo-3
DEMO_STUDENT_PASSWORD=student-demo-3
```

```powershell
npm.cmd run seed
npm.cmd run build
npm.cmd start
```

Open **http://127.0.0.1:3000/** and leave the terminal running. The seed command sets up collection validators and indexes and adds nine fictional users and eight parcels. Running it again keeps existing records and passwords.

| Demo account | Username | Password setting | Student ID |
| --- | --- | --- | --- |
| Mailroom staff | `staff` | `DEMO_STAFF_PASSWORD` | — |
| Ayesha Khan | `student1` | `DEMO_STUDENT_PASSWORD` | `2024-001` |
| Hamza Ali | `student2` | `DEMO_STUDENT_PASSWORD` | `2024-002` |
| Sara Ahmed | `student3` | `DEMO_STUDENT_PASSWORD` | `2024-003` |
| Demo Student | `2024-099` | `DEMO_STUDENT_PASSWORD` | `2024-099` |

For a live change, run `npm.cmd run dev:api` in one terminal and `npm.cmd run dev` in another, then open **http://127.0.0.1:5173/**. Change the pickup-plan button text in `client/ParcelCard.jsx` and save to see it update.

## Connect to Atlas

1. In Atlas, create a cluster and a database user. Give the database user the `readWrite` role for `campus_parcels`, or the database name you choose in `MONGODB_DB`.
2. In **Network Access**, add your current public IP. Under the cluster’s **Connect → Drivers**, choose Node.js and copy the connection string. Replace the username and password placeholders with the database user credentials. Percent-encode URI characters within the credentials, for example `@` becomes `%40`.
3. Save the URI as `MONGODB_URI` in the root `.env`. Leave `MONGODB_DB=campus_parcels` or set it to your chosen database. Then run `npm.cmd run seed` to create the database and demo records.

```dotenv
MONGODB_URI="mongodb+srv://YOUR_DB_USER:YOUR_ENCODED_PASSWORD@YOUR_CLUSTER.mongodb.net/?retryWrites=true&w=majority"
MONGODB_DB=campus_parcels
```

Keep `.env` private. The browser talks to `/api` on the same origin and never receives the MongoDB URI. Atlas database users and application demo accounts have separate credentials. [Connect to an Atlas cluster](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)

## Walkthrough

1. Sign in as `staff`. Log an arrival for `2024-099` using a unique tracking number. Edit the courier and refresh to check persistence. Try logging the same tracking number again.
2. Choose **Mark notified**. In a private browser window, sign in as `2024-099`. Open the delivery list, find the pickup code and choose **I’ll collect today**.
3. Refresh the staff register and choose **Pickup today**. Verify the pickup with an incorrect code first, then enter the student’s code. The parcel moves to Collected and leaves the pickup-today filter.
4. Cancel and then confirm the deletion of a different Arrived parcel. Check the activity history. Try the return flow on a seeded Unclaimed parcel.

## Screenshots

**Staff register on desktop**

![Staff register showing the arrival form, search, and pickup-today filter](screenshots/desktop.png)

**Student deliveries on mobile**

![Student delivery list showing a pickup code and active pickup plan](screenshots/mobile.png)

## PHP to MongoDB mapping

| Assignment 2 | Assignment 3 | What is stored |
| --- | --- | --- |
| `users` | `users` | Username, display name, role, student ID where applicable, and salted scrypt password hash |
| `parcels` | `parcels` | `P-###` ID, recipient and tracking details, note, status, pickup code, BSON dates and pickup-plan day |
| `activity` | `parcels.events[]` | Timestamped events with user IDs. Parcel changes and their events are written together. Deleted arrivals are marked inactive so their history can still be shown. |
| PHP sessions / `sessions` | `sessions` | Hash of the session token, user reference and expiry. MongoDB’s TTL index removes expired sessions. |
| Auto-increment and attempt limits | `counters`, `attempts` | Parcel number sequence and short-lived login and pickup attempt counts |

MongoDB enforces the main field types, status values and unique tracking numbers for active records. Express also checks that the student account exists, normalizes tracking numbers and validates each allowed status change. The API sends staff notes to staff and pickup codes only to the parcel’s student while it can be collected. The Assignment 3 database starts with the same fictional demo data. The mapping above describes the model change.

## REST API

JSON writes use `Content-Type: application/json`. Send `X-Parcel-Request: 1` with every write, including sign-in and sign-out. Browsers use the HttpOnly, SameSite session cookie on same-origin calls. Sessions last eight hours and sign-out revokes the session. See [the API reference](API.md) for request bodies and status codes.

## Run the tests

Use local MongoDB on port 27017, or set `TEST_MONGODB_URI` for a disposable MongoDB instance. The tests create and remove a uniquely named database.

```powershell
npm.cmd test
```

The seven integration tests cover password and database validation, authorization, full parcel handling, pickup planning, concurrent writes and persistence across server restarts. The production client was also checked in Edge from 320px to desktop widths, including search, empty results, staff create/edit/delete, student pickup planning and sign-out.

## Deploy a Vercel preview

1. Seed your Atlas database from your machine. Keep the demo account passwords available for sign-in. Vercel only needs `MONGODB_URI` and `MONGODB_DB` at runtime.
2. In the existing Vercel project, add those two variables for **Preview**, scoped to `Assignment-3/MERN-App` if available. The branch’s `vercel.json` selects Express and runs the Vite build. Use the repository root and Node.js 24.x.
3. Allow the preview’s database connections from Vercel in Atlas. If the project has Vercel Static IPs, add its configured egress IPs to the Atlas access list. The local Atlas demo above works with your own IP allowlisted. [Vercel Static IPs](https://vercel.com/changelog/static-ips-are-now-available-for-more-secure-connectivity)
4. Deploy the assignment branch as a preview. Verify staff and student sign-in and follow the walkthrough on that URL. Add the production environment variables before merging into `main`. [Express on Vercel](https://vercel.com/docs/frameworks/backend/express)

## Assignment history and attribution

| Stage | Branch | Stack |
| --- | --- | --- |
| 1 | `Assignment-1/responsive-interactive-web-app` | HTML, CSS and JavaScript |
| 2 | `Assignment-2/PHP-and-Fetch-App` | PHP, PDO, SQLite locally and TiDB for hosting |
| 3 | `Assignment-3/MERN-App` | React, Express, Node.js and MongoDB |

Assignment 3 reuses the earlier project’s workflow, sample records, palette and bundled fonts. Source Sans 3 by Adobe and DM Mono by Colophon Foundry are distributed under the SIL Open Font License. Licence files and original sources are in [client/fonts](client/fonts/SOURCES.txt).

AI assistance was used for planning, implementation, UI refinement, tests and documentation. The demo records and screenshots use fictional names, parcels and pickup codes.
