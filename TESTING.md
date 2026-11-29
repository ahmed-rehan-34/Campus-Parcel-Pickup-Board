# Assignment 2 testing

Verified locally on 29 November 2026 with PHP 8.5.12, PDO SQLite and Chrome, using fictional records. Local functional checks passed; final visual approval remains pending.

A demo is online at [parcelpickupcampus.vercel.app](https://parcelpickupcampus.vercel.app/). Read-only checks on 29 November 2026 found:

| Live request | Observed result |
|--------------|-----------------|
| `/` | HTTP 200; the earlier static interface loads `js/data.js` and `js/app.js` |
| `/login.php` | HTTP 403 |
| `/api/parcels.php` | HTTP 403 |

The PHP Assignment 2 workflows and persistence have therefore not been verified on Vercel. The original functional checks refer to local SQLite; a subsequent check against the actual TiDB database is recorded below.

The TiDB connection, MySQL schema, shared session handler and Vercel routing have now been added. After these changes, 31 integration checks passed locally through `api/index.php` with the database session handler tested on an isolated SQLite fixture. Separate checks verified shared session reads, hashed session keys, expiry cleanup and protection against a stale request recreating a logged-out session.

## Direct TiDB verification

On 29 November 2026, the initially incorrect connection username was corrected using the exact text from TiDB. TLS verification remained enabled. The real database was then checked through a local PHP 8.5 server using PDO MySQL and the Vercel entry point:

- The schema created all four tables, and the seed created eight fictional parcels and nine accounts. A second seed run kept the records.
- Staff and all three assessment student accounts signed in. Each student received only their own parcels, with no staff notes or access to staff operations.
- Missing input and invalid CSRF were rejected. Case-insensitive staff sign-in and duplicate tracking checks worked.
- A temporary test parcel was created, read, edited and deleted; the eight seeded parcels were preserved. Its activity history remains as designed.
- Parcel data and the staff session survived a PHP server restart. Student and staff logout ended access.
- Private routes returned 404, and the sign-in response contained rendered HTML rather than PHP source.
- Seed-error reporting identified authentication failures and their stage/codes without exposing synthetic test credentials.

These checks verify the TiDB connection and PHP workflows, but do not replace a final check on the public Vercel deployment after its environment values are updated.

## Completed checks

The API review passed 31 integration checks before the automated test scripts were removed. The browser walkthrough used a separate database so the main demo records stayed intact. After the final UI refinements, browser checks passed again for CRUD, pickup and return workflows, filtering, error recovery, session handling and responsive layout. Updated desktop, tablet and mobile screenshots are included in `screenshots/`.

| Case | Expected and observed result |
|------|------------------------------|
| Missing, malformed or wrong-type input | Server returns 422 with useful feedback; no invalid record is saved |
| Successful create and update | Parcel appears without reloading; the edited courier and note survive refresh |
| Duplicate tracking or unknown student ID | Rejected; the saved record stays unchanged |
| Signed-out request | 401; no parcel records returned |
| Student access to another recipient or staff action | Other recipients are excluded; staff actions return 403 |
| Missing or invalid CSRF token | 403; no parcel change |
| Invalid status change or missing parcel | 409 or 404; no repeated success event |
| Wrong and correct pickup codes | Wrong code is rejected; the correct code collects once |
| Delete cancellation and confirmation | Cancel preserves the parcel; confirmation removes it and retains history |
| Seven-day overdue and return | Unclaimed is recorded once; return persists as a final state |
| Restarting PHP and rerunning ordinary seed | Saved records and passwords remain intact |
| Updated demo logins | Staff and all three student usernames sign in successfully; wrong passwords are rejected |
| Updating existing accounts | Passwords remain hashed; `--update-accounts` preserves parcels, activity and user IDs, including on repeated runs |
| User text and private files | HTML-like text displays literally; database and credentials are inaccessible through the public server |
| Repeated password/code failures | A one-minute retry pause applies |
| Invalid JSON, request methods and oversized input | Appropriate errors returned; saved data stays intact |

## Browser review

- Staff view and Parcel register headings align on desktop.
- Layouts at 320, 390, 768, 1024 and 1280px have no horizontal overflow; narrow reflow and 44px control heights were checked.
- Source Sans 3 and DM Mono load locally. No IBM fonts are used.
- Orange brand text and panel rules appear on sign-in, staff and student views. Workflow outlines and Notified labels use orange; responsive layouts and desktop heading alignment passed again after this colour update.
- Loading, success, empty and error states appear during Fetch interactions.
- Search, status preferences, clearing filters and recipient autofill work. The board also works with browser storage blocked.
- Failed saves preserve input. Edit, delete, pickup and return cancellation preserve the record.
- Student accounts show only their own deliveries; final states omit pickup codes and further actions.
- Open pickup input retains its value and focus during refresh. Older search responses cannot replace newer results.
- Offline and malformed responses show errors; Refresh recovers. An ended session hides the protected workspace and offers sign-in.
- Keyboard skip links, focus placement and invalid sign-in feedback work. No JavaScript exceptions occurred.

## Manual walkthrough

1. Follow the README setup. Staff use `staff` / `staff123`; `student1`, `student2` and `student3` use `student@123`.
2. Sign in as staff. Submit a missing required field, then create a parcel for `2024-099` with a unique tracking number.
3. Edit its courier or note, reload and verify the stored change. Try reusing its tracking number on another arrival.
4. Create another arrival; cancel Delete once, then confirm it. Check Recent activity.
5. Mark the first parcel Notified. Sign in as `2024-099` to get its pickup code; search for another student's ID and confirm no records appear.
6. Return to staff. Verify pickup with an incorrect code first, then the correct code. Confirm collection cannot be repeated.
7. Cancel and then confirm a return on a seeded Unclaimed parcel. Check search, filtering and empty results.
8. Resize the window, navigate by keyboard and briefly disconnect the browser network to try Refresh recovery.
9. Sign out and visit `api/parcels.php`; expect a 401 response. Restart PHP and confirm the records remain after signing in again.

Do not use `--reset` unless you intend to discard demo changes. Use `--update-accounts` to apply the demo logins to an existing database while retaining parcels and activity. Keep database files and the local account-details file out of Git.
