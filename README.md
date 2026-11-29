# Campus Parcel Pickup Board

Assignment 2 extends idea **39**, Campus Parcel Pickup Board, with PHP 8.5, PDO, SQLite locally or a MySQL-compatible hosted database, sessions and Fetch. Staff manage the parcel register; signed-in students see only their own deliveries.

**Vercel demo:** [parcelpickupcampus.vercel.app](https://parcelpickupcampus.vercel.app/). See the deployment status below for the PHP version.

## What changed in Assignment 2

Assignment 1 provided the responsive HTML, CSS and JavaScript interface with dummy parcel data. Assignment 2 keeps the same mailroom problem, parcel records and visual identity, and connects the interface to a PHP server and persistent database. SQLite remains the local default; the Vercel configuration uses PDO's MySQL driver for TiDB Cloud.

- Staff can create, read, edit and delete arrivals, record notification, verify pickup codes and return unclaimed parcels. Recent activity records these changes.
- Students sign in to view their own deliveries and obtain collection codes. PHP checks access and validates every change.
- Fetch and async/await update the register without a full-page reload, with loading, success, empty and error feedback.
- The interface has aligned section headings, compact action buttons, clearer form hints and responsive layouts. Orange brand text, panel borders, workflow controls and notification labels balance the green and cream surfaces. Typography uses locally bundled Source Sans 3 and DM Mono.

The source is organised into `app/`, `database/` and `public/`, with a small Vercel entry point in `api/`, screenshots and ignored local storage alongside them. Automated test scripts and temporary review files were removed after verification; the results and manual walkthrough remain in [TESTING.md](TESTING.md).

## Run locally

Requirements: PHP 8.5 with PDO SQLite. No framework, package installation or build step is needed for local execution. Leave the hosted `DB_DSN` variable unset to use SQLite.

From the repository folder:

```powershell
php -d extension=pdo_sqlite database/seed.php
php -d extension=pdo_sqlite -S 127.0.0.1:8000 -t public public/router.php
```

Open **http://127.0.0.1:8000/login.php**. Leave the server terminal running.

The seed script creates eight fictional parcels and nine accounts. Use these demonstration logins for assessment:

| Role / recipient | Username | Password | Parcel student ID |
|------------------|----------|----------|-------------------|
| Mailroom staff | `staff` | `staff123` | — |
| Ayesha Khan | `student1` | `student@123` | `2024-001` |
| Hamza Ali | `student2` | `student@123` | `2024-002` |
| Sara Ahmed | `student3` | `student@123` | `2024-003` |

These are public demo credentials for fictional records. Passwords are still stored as hashes in the database. Login usernames are separate from the student IDs used when logging and searching parcels. Other seeded recipients keep their student ID as their username (`2024-004`, `2024-005`, `2024-006`, `2024-008`, `2024-099`) and use `student@123`. A local copy of the account details is saved in ignored `storage/demo-accounts.txt`.

If you already have a database from the earlier version, apply the new logins without discarding parcels or activity:

```powershell
php -d extension=pdo_sqlite database/seed.php --update-accounts
```

If PDO SQLite is already enabled, omit `-d extension=pdo_sqlite`. On Windows, the supplied PHP distribution needs `php_pdo_sqlite.dll` and `libsqlite3.dll`; the PHP extension directory must be configured correctly.

Running the seed script again keeps the existing database. To intentionally discard local records and generate a fresh demo, stop the server and run:

```powershell
php -d extension=pdo_sqlite database/seed.php --reset
```

Resetting restores the same demonstration logins. All parcel changes normally survive refreshes and server restarts.

## What to try

1. Sign in as `staff` and log a parcel for `2024-099`, using a unique tracking number.
2. Edit its courier or note. Refresh the page to check that the change remains.
3. Log a second mistaken arrival and use Delete. Cancelling keeps it; confirming removes it and retains its activity history.
4. Mark the first arrival Notified. Sign out, then sign in as `2024-099` to obtain its pickup code.
5. Sign back in as staff and use Verify pickup. Try a wrong code, then the correct one.
6. Check that Collected parcels cannot be collected again. Try returning one of the seeded Unclaimed parcels.

The Arrived state allows correction and deletion. After notification or overdue flagging, the normal collection/return workflow applies. Collected and Returned are final states. A notification is recorded by staff; this app does not send email or SMS.

The demo uses existing student accounts. A parcel's student ID must match one of the listed accounts. Staff can search by partial name or student ID; students can search only within their own records.

## Database and protection

`database/schema.sql` defines the local SQLite tables; `database/schema-mysql.sql` defines their hosted equivalents and a shared session table. The seed script anchors sample dates once and generates pickup codes on the server. PHP flags Arrived/Notified parcels as Unclaimed after seven elapsed days when the board is read or a parcel action is handled. While open, the board refreshes once per minute.

| Table | Stores |
|-------|--------|
| `users` | Staff/student identities, password hashes and student IDs |
| `parcels` | Recipient, courier, tracking number, staff note, pickup code, status and timestamps |
| `activity` | Parcel labels, actions, responsible users and event times; history remains after deletion |
| `sessions` (hosted) | Hashed session IDs, PHP session data and expiry times, shared across Vercel instances |

Every query containing request data uses PDO prepared statements. PHP validates field types, lengths, formats, ownership and permitted status changes. Tracking numbers are unique regardless of letter case. Parcel mutations and activity entries share a transaction. Deleted parcel IDs are retained in history and are not reused.

Passwords are hashed. Sessions use HttpOnly/SameSite cookies and expire after 30 minutes of inactivity; HTTPS and Vercel enable Secure cookies. Local execution uses PHP session files; a configured MySQL connection uses `app/sessions.php` to share sessions through the database. Login, logout and parcel mutations use CSRF protection. Five incorrect login or pickup-code attempts cause a one-minute pause. Student JSON omits staff notes; staff JSON omits pickup codes. User text is escaped in PHP HTML and displayed with text nodes in JavaScript.

The only browser storage value is the selected status filter, a non-sensitive preference. Credentials, parcel records and pickup codes are not stored there. The database and local account-details file stay in ignored `storage/`, outside the public document root.

## JSON endpoints

| Method and path | Purpose |
|-----------------|---------|
| `GET api/parcels.php?q=&status=all` | Authorized parcel search/filter; students receive only their own records |
| `POST api/parcels.php` | Staff actions: create, edit, delete, notify, collect and return; JSON body and CSRF header required |
| `GET api/activity.php` | Staff-only recent activity |

Parcel requests use Fetch and async/await. Loading, success, empty and error messages appear without reloading the board. Failed saves preserve the form. Refresh and retry controls recover from network errors. Sign-in and sign-out use ordinary PHP form submissions.

## Files and fonts

```text
app/                 database, session, login and parcel functions
api/index.php        Vercel entry point for allowed pages and public assets
database/            SQLite/MySQL schemas and seed.php
public/              PHP pages, API endpoints, style.css, app.js and fonts/
public/fonts/        Source Sans 3 and DM Mono webfonts, licences and sources
screenshots/         desktop, tablet and mobile captures
storage/             ignored local database and demo passwords
vercel.json          PHP runtime and request routing
composer.json        PHP requirement and hosted build seed command; no libraries
```

The font files are bundled so the interface works without internet access or system font installation. Only Source Sans 3 and DM Mono are used; no IBM fonts are included.

## Verification

See [TESTING.md](TESTING.md) for the completed checks and a manual walkthrough covering validation, updates, ownership, pickup codes and persistence. Automated test scripts have been removed from the submitted source; running the application needs only PHP and a browser.

## Screenshots

![Desktop staff register](screenshots/desktop.png)

![Tablet student deliveries](screenshots/tablet.png)

![Mobile student collection slip](screenshots/mobile.png)

## Assignment branches and demonstration

Assignment 1 is preserved on `Assignment-1/responsive-interactive-web-app`. Assignment 2 extends it on `Assignment-2/PHP-and-Fetch-App`, the development branch. Vercel production tracks `main`; Assignment 2 changes reach production after final review, an approved merge into `main`, and a push. The assignment branches remain preserved separately.

The existing [GitHub Pages site](https://ahmed-rehan-34.github.io/Campus-Parcel-Pickup-Board/) remains the static Assignment 1 version. A [Vercel demo](https://parcelpickupcampus.vercel.app/) is also online. The local commands above run the PHP Assignment 2 application for development, testing and class demonstration.

Before the PHP deployment changes on 29 November 2026, the Vercel home page returned HTTP 200 and loaded the earlier static interface through `js/data.js` and `js/app.js`. Direct requests to `/login.php` and `/api/parcels.php` returned HTTP 403. These checks do not establish a working PHP deployment. The checkout now includes runtime, database and session support, with setup instructions below; hosted verification remains pending.

## Deploy the PHP version to Vercel with TiDB Cloud

The repository now includes the deployment code. No new framework or application library is used. `vercel.json` runs `api/index.php` through the [PHP 8.5 community runtime](https://github.com/vercel-community/php). The entry point allows only the existing pages, JSON endpoints and public assets. Helpers, database scripts, local records and credentials are not public routes; `.vercelignore` also excludes local storage and environment files.

1. In TiDB Cloud, use a MySQL-compatible instance and create `campus_parcels`. Copy its connection parameters. If its database password was shared in a screenshot, rotate it before using the connection.
2. In Vercel Project Settings, choose Framework Preset **Other**, Node.js **22.x**, and the repository root as Root Directory. Leave custom Build/Install Command overrides disabled so the PHP runtime can run Composer's build hook. The committed configuration sets the output directory and routing.
3. Under **Settings → Environments → Production → Branch Tracking**, select `main`. Keep `Assignment-2/PHP-and-Fetch-App` as the development branch; its deployments are previews. Changing Vercel's branch setting does not merge any code.
4. Under **Settings → Environment Variables**, add the values below for Production and Preview. Use the database password, not a demo sign-in password. Do not put these values in Git.

| Variable | Value |
|----------|-------|
| `DB_DSN` | `mysql:host=YOUR_TIDB_HOST;port=4000;dbname=campus_parcels;charset=utf8mb4` |
| `DB_USER` | The complete username copied from TiDB Cloud, including its prefix |
| `DB_PASSWORD` | Your current, privately stored database password |
| `DB_SSL_CA` (optional) | Path to a trusted CA bundle; normally leave unset on Vercel |

The connection requires TLS and verifies the server certificate. The app detects the runtime's trusted CA bundle; TiDB's `<CA_PATH>` is a placeholder for such a file path, not a value to copy into ENV. See [TiDB TLS requirements](https://docs.pingcap.com/tidbcloud/secure-connections-to-serverless-clusters/). `PARCEL_DATABASE` remains an optional local SQLite path and is not needed on Vercel.

5. Push Assignment 2 changes for preview testing. After final review and explicit approval, merge the completed work into `main` and push `main` to trigger production deployment. The runtime executes Composer's `vercel` script, which runs `database/seed.php`. The script creates missing tables and adds the eight fictional parcels only when the users table is empty. Later builds keep records, account changes and activity. Hosted `--reset` is disabled; build failures do not print connection credentials.
6. Check the build logs, then sign in using the demo accounts above. Verify create/edit/delete, student ownership, pickup verification and logout. Sign back in later to confirm persistence. Keep this hosted verification separate from the completed local results in TESTING.

If setup reports authentication rejection, copy the complete TiDB username directly as text, including the exact case of its prefix, and verify the current database password. Seed failures report the setup stage, SQLSTATE and driver code without printing connection credentials. A corrected local `.env` must also be re-imported or updated in Vercel before redeploying.

Environment-variable changes apply only to new deployments, so redeploy after changing them. See [Vercel environment variables](https://vercel.com/docs/environment-variables). A SQLite file, including one under `/tmp`, is unsuitable for persistent Vercel data; see [filesystem support](https://vercel.com/docs/functions/runtimes#file-system-support).

To check the Vercel entry point locally with SQLite, use:

```powershell
php -d extension=pdo_sqlite -S 127.0.0.1:8001 api/index.php
```

For a direct local TiDB connection, enable `pdo_mysql` and `openssl`, set the three required database variables in the current terminal, and supply `DB_SSL_CA` if your local PHP installation lacks a trusted CA bundle. Run the seed script before starting PHP. This uses the remote database, so leave `DB_DSN` unset when testing local SQLite.

No additional instructor rule or data variant applies, as confirmed by the student. The original seven-day overdue and pickup-code rules are retained. Requirements and visual design carry forward from Assignment 1; this version adds persistence and server permissions. Local testing and a direct TiDB check were completed on 29 November 2026. The TiDB schema, seed preservation, staff/student access, CRUD and shared session persistence were verified through a local PHP server connected to the real database. Production verification on Vercel remains pending after its corrected environment settings are deployed. Detailed results are recorded in TESTING.

## Attribution and AI assistance

AI assistance was used for UI refinement, PHP/database and JavaScript implementation, documentation, and API/browser verification. The student should review the code and be ready to explain or modify it during the walkthrough.

Source Sans 3 by Adobe and DM Mono by Colophon Foundry are bundled under the SIL Open Font License 1.1. Original source links and licences are in `public/fonts/`. All sample recipients and deliveries are fictional. No real credentials or private student data are included in the source.
