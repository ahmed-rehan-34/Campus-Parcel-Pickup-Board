# Campus Parcel Pickup Board

## Design specification

The application replaces a paper parcel register with a searchable record of arrivals, notification status and collections. Its primary objective is to help mailroom staff process parcels and let students identify deliveries ready for pickup.

The application keeps its semantic HTML, CSS and vanilla JavaScript interface and adds PHP 8.5 and PDO. SQLite is used locally; the hosted configuration uses TiDB Cloud through the MySQL driver. Staff and student workspaces share a header and use session-based access.

Assignment 2 refines the existing design rather than replacing it: section headings align, result counts sit beside headings, secondary actions use quieter styling and form hints are shorter. The sign-in form uses the same typography, colours and controls as the board. Current screenshots show this implementation.

**Vercel demo:** [parcelpickupcampus.vercel.app](https://parcelpickupcampus.vercel.app/). The live home page currently serves the earlier static interface; see README and TESTING for the PHP deployment status. The design described here reflects the local Assignment 2 implementation.

**Local application:** http://127.0.0.1:8000/login.php (see README setup).

## Users and tasks

| User | Main tasks |
|------|------------|
| Mailroom staff | Log arrivals, search/filter records, mark recipients notified, verify pickups, return unclaimed parcels and review activity history |
| Student | Search by name or student ID, check parcel status and obtain a pickup code when collection is available |

Sign-in opens the workspace for the authenticated role. Staff manage the shared register; students see only their own deliveries. The header shows the signed-in identity and a protected Sign out form.

For assessment, staff sign in as `staff`; the first three student logins are `student1`, `student2` and `student3`. Their underlying parcel IDs remain `2024-001`, `2024-002` and `2024-003`. Demo passwords and setup steps are listed in the README.

## Interface layout

Staff view and Parcel register begin at the same vertical position on desktop. The staff heading and description sit in the left column above the arrival form. On tablet and mobile, the columns stack in reading order. Current screenshots are included in the README.

### Staff view

The desktop workspace places an arrival form beside a wider parcel register. The result count sits beside the register heading, above search and status controls. Activity history appears below. Pickup verification opens within the relevant parcel row. A footer identifies the fictional demonstration data.

Return confirmation also appears inline. Only one action panel is open at a time.

### Student view

A centred layout presents the lookup form, status filtering and matching results. The signed-in student's deliveries load immediately; searching and status filtering narrow those results. Staff actions, internal notes and activity history are excluded from this view.

## Visual system

| Role | Colour | Use |
|------|--------|-----|
| Primary | `#23432B` | Header, headings, body text and focus indicators |
| Accent | `#FF7A14` | Brand text, panel rules, primary actions, notification labels and footer divider |
| Background | `#F1EDE3` | Page, form controls and parcel surfaces |
| Highlight | `#E2D4B8` | Inline confirmations, notices and overdue labels |

Source Sans 3 provides the interface typography. DM Mono distinguishes parcel IDs, tracking numbers, timestamps and pickup codes. Body text is 16px, section headings 20px, form headings 18px and the application title 24px. Supporting text uses a darker green-grey (`#515A55`); orange buttons use black text for contrast.

Fonts are bundled locally with system fallbacks. Orange appears in the shared brand, form panel rules and footer divider, as well as solid submission buttons and notification labels. Notify and Verify pickup buttons use orange outlines and a light orange tint; the student collection slip uses the same tint. Editing, deletion, cancellation and clearing filters use a quieter underlined treatment. Delete sits at the edge of the action row. Text remains dark on light surfaces for contrast; thin rules separate sections without adding shadows.

Spacing follows a 4, 8, 12, 16, 24 and 32px scale. Controls have a minimum height of 44px and a 4px corner radius. Flat fills, thin borders and consistent alignment establish hierarchy without gradients, shadows or decorative animation.

Status labels always include text: Arrived uses an outline, Notified uses orange with black text, Collected uses deep green with cream text, Unclaimed uses sand with an orange outline, and Returned uses a neutral surface with muted text. Labels use a 2px radius.

Parcel details are grouped into labelled columns: three on wide desktops, two in the standard layout and one on screens up to 380px. Notes can span columns. Student pickup details form a compact collection slip with a dashed divider between the code and instructions; these stack on mobile. Activity entries align their timestamp, parcel ID and description in columns, with descriptions wrapping onto a separate row on mobile.

## Responsive behaviour

| Viewport | Layout |
|----------|--------|
| Above 900px | Staff form and register sit side by side in a centred content area, up to 1200px wide; activity history sits below |
| 601–900px | Staff sections stack in reading order; Student lookup and results retain a single content column |
| 600px and below | Header controls, filters, lookup controls and parcel details wrap or stack; page gutters reduce to 16px |

Long names and tracking numbers wrap within their containers. The page uses normal document scrolling rather than nested scrolling panels.

## Parcel workflow

| Current status | Event | Resulting status |
|----------------|-------|------------------|
| Arrived | Staff marks recipient notified | Notified |
| Notified | Pickup code matches | Collected |
| Arrived or Notified | Seven elapsed days since arrival | Unclaimed |
| Unclaimed | Pickup code matches | Collected |
| Unclaimed | Staff confirms return | Returned |

Staff add new arrivals manually through the logging form. Arrived parcels have Edit details and Delete actions. Editing reuses the arrival form; deletion requires inline confirmation and retains activity history. Notification is a staff-recorded status, not an email/SMS delivery. Arrived parcels require notification before collection. An unclaimed parcel remains eligible for collection until it is returned. Collected and Returned are final states with no further status-change actions.

Each status change records an activity event with a timestamp and parcel ID; history is displayed newest first. An incorrect pickup code records a failed attempt without changing status or including the entered code in the log. PHP reconciles overdue records on board reads and mutations; the open board refreshes every minute. A parcel is flagged only once, and an open code entry retains its contents and focus.

## Forms, feedback and accessibility

| Input | Validation |
|-------|------------|
| Recipient and courier | Required text; surrounding whitespace is removed |
| Student ID | Four digits, a hyphen and three digits, such as `2024-001` |
| Tracking number | 3–40 letters, digits or hyphens; unique regardless of case |
| Internal note | Optional; up to 200 characters; Staff view only |
| Pickup code | Six letters/digits, generated when logged and unique across current records; whitespace and letter case are normalized before comparison |

Form values are trimmed before validation, including pasted values. A successful log clears the form; errors preserve the entry for correction. Logging automatically assigns the parcel ID, arrival timestamp and pickup code.

Staff search combines partial name/ID matching with status filtering. Student lookup searches within the signed-in student's records only. Only Notified and Unclaimed results display pickup codes; other results show their arrival or final outcome.

Required fields have visible labels and browser validation. Inline messages identify duplicate tracking numbers, incorrect codes and completed actions. Empty results provide an explanation rather than a blank register; Staff has a Clear filters action. Errors include explicit wording and are announced to assistive technology. Messages remain visible rather than disappearing on a short timer.

The heading order and keyboard sequence follow the visual reading order. A skip link and visible focus outlines support keyboard navigation. Opening pickup verification focuses the code field; cancellation returns focus to its action button. Completing an action moves focus to the updated parcel heading, or the register heading when filtering removes that row. Filtering keeps focus in the search control.

## Data and client-server boundary

Users, parcels and activity persist in SQLite outside the public document root locally, or in the configured hosted MySQL-compatible database. Hosted PHP sessions share a database table; local sessions use PHP's file storage. The Vercel entry point exposes only the existing public pages and assets. PHP enforces ownership, CSRF protection, field validation and all status transitions. User-supplied values use prepared statements. A mutation and its activity event share a transaction.

Student responses omit internal notes. Staff responses omit pickup codes. Only the owning student receives a code when collection is available; staff submit the presented code for server verification. Collected and Returned remain final states.

Fetch requests show loading, success, empty and error feedback. Failed saves preserve the form. Refresh and retry controls recover from network failures. Request sequence checks prevent older search responses from replacing newer results. Only the selected status filter is stored in localStorage.
