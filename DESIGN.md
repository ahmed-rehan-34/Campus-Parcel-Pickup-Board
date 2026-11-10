# Campus Parcel Pickup Board

## Design specification

The application replaces a paper parcel register with a searchable record of arrivals, notification status and collections. Its primary objective is to help mailroom staff process parcels and let students identify deliveries ready for pickup.

The scope is a responsive, single-page client application using semantic HTML, CSS and vanilla JavaScript. The interface provides two views through a shared header.

**Live application:** [Campus Parcel Pickup Board](https://ahmed-rehan-34.github.io/Campus-Parcel-Pickup-Board/)

## Users and tasks

| User | Main tasks |
|------|------------|
| Mailroom staff | Log arrivals, search/filter records, mark recipients notified, verify pickups, return unclaimed parcels and review activity history |
| Student | Search by name or student ID, check parcel status and obtain a pickup code when collection is available |

The Staff view is the initial screen. The view selector changes the visible interface; it does not authenticate users. Reopening Student view clears the previous lookup and results.

## Interface layout and wireframes

The wireframes outline the main content blocks and their arrangement. Sample data, individual field labels and detailed styling are omitted; colour and typography are specified separately below.

### Staff view

The desktop workspace places an arrival form beside a wider parcel register. Search and status controls appear above the register, with activity history below. Pickup verification opens within the relevant parcel row.

![Staff desktop layout: arrival form, search and register, inline verification and activity history](screenshots/wireframe-staff-desktop.svg)

Return confirmation also appears inline. Only one action panel is open at a time.

### Student view

A centred layout presents the lookup form, status filtering and matching results. Results remain hidden until a search is submitted. Staff actions, internal notes and activity history are excluded from this view.

![Student desktop layout: lookup, results and pickup information](screenshots/wireframe-student-desktop.svg)

Detailed screen mockups, including mobile layouts and component states, are available in the [visual design reference](design-artifact.html).

## Visual system

| Role | Colour | Use |
|------|--------|-----|
| Primary | `#021A00` | Header, headings, body text and focus indicators |
| Accent | `#FF7A14` | Action buttons, active view and attention details |
| Background | `#F1EDE3` | Page, form controls and parcel surfaces |
| Secondary | `#6FA05B` | Section rules and decorative borders |
| Highlight | `#E2D4B8` | Pickup-code area, notices and notification labels |

IBM Plex Sans provides the interface typography. IBM Plex Mono distinguishes parcel IDs, tracking numbers, timestamps and pickup codes. Body text is 16px, section headings 20px and the application title 24px. Supporting text uses a darker green-grey (`#515A55`); orange buttons use black text for contrast.

Fonts are bundled locally with system fallbacks. Primary actions use a stronger border and font weight than secondary actions. Orange buttons use black labels because light text has insufficient contrast. The secondary green is reserved for decorative borders and section rules; input boundaries use the darker supporting tone.

Spacing follows a 4, 8, 12, 16, 24 and 32px scale. Controls have a minimum height of 44px and a 4px corner radius. Flat fills, thin borders and consistent alignment establish hierarchy without gradients, shadows or decorative animation.

Status labels always include text: Arrived uses an outline, Notified uses sand, Collected uses deep green with cream text, Unclaimed uses sand with an orange outline, and Returned uses a neutral surface with muted text.

## Responsive behaviour

| Viewport | Layout |
|----------|--------|
| Above 900px | Staff form and register sit side by side in a centred content area, up to 1200px wide; activity history sits below |
| 601–900px | Staff sections stack in reading order; Student lookup and results retain a single content column |
| 600px and below | Header controls, filters, lookup controls and parcel details wrap or stack; page gutters reduce to 16px |

Long names and tracking numbers wrap within their containers. The page uses normal document scrolling rather than nested scrolling panels.

![Mobile layouts: Staff and Student content blocks stacked vertically](screenshots/wireframe-mobile.svg)

## Parcel workflow

| Current status | Event | Resulting status |
|----------------|-------|------------------|
| Arrived | Staff marks recipient notified | Notified |
| Notified | Pickup code matches | Collected |
| Arrived or Notified | Seven elapsed days since arrival | Unclaimed |
| Unclaimed | Pickup code matches | Collected |
| Unclaimed | Staff confirms return | Returned |

Staff add new arrivals manually through the logging form; no automatic arrival generator is included. Notification is a staff-recorded status, not an email/SMS delivery. Arrived parcels require notification before collection. An unclaimed parcel remains eligible for collection until it is returned. Collected and Returned are final states with no further status-change actions.

Each status change records an activity event with a timestamp and parcel ID; history is displayed newest first. An incorrect pickup code records a failed attempt without changing status or including the entered code in the log. Overdue checks run on page load and every minute; a parcel is flagged only once, and an open code entry retains its contents and focus.

## Forms, feedback and accessibility

| Input | Validation |
|-------|------------|
| Recipient and courier | Required text; surrounding whitespace is removed |
| Student ID | Four digits, a hyphen and three digits, such as `2024-001` |
| Tracking number | 3–40 letters, digits or hyphens; unique regardless of case |
| Internal note | Optional; up to 200 characters; Staff view only |
| Pickup code | Six letters/digits, generated when logged and unique across current records; whitespace and letter case are normalized before comparison |

Form values are trimmed before validation, including pasted values. A successful log clears the form; errors preserve the entry for correction. Logging automatically assigns the parcel ID, arrival timestamp and pickup code.

Staff search combines partial name/ID matching with status filtering. Student lookup supports case-insensitive partial names or an exact student ID. Only Notified and Unclaimed results display pickup codes; other results show their arrival or final outcome.

Required fields have visible labels and browser validation. Inline messages identify duplicate tracking numbers, incorrect codes and completed actions. Empty results provide an explanation rather than a blank register; Staff has a Clear filters action. Errors include explicit wording and are announced to assistive technology. Messages remain visible rather than disappearing on a short timer.

The heading order and keyboard sequence follow the visual reading order. A skip link and visible focus outlines support keyboard navigation. Opening pickup verification focuses the code field; cancellation returns focus to its action button. Completing an action moves focus to the updated parcel heading, or the register heading when filtering removes that row. Filtering keeps focus in the search control.

## Data and client–server boundary

The client holds eight fictional sample records and session changes in JavaScript arrays: two Arrived, two Notified, two Unclaimed, one Collected and one Returned. Sample dates are relative to page opening, and multiple deliveries for one student demonstrate lookup behaviour. Parcel records contain an ID, recipient, student ID, courier, tracking number, note, pickup code, status and event timestamps. Activity events contain the parcel ID, timestamp and event description. Refreshing restores the samples; records are not shared between browsers and do not persist in local storage.

The browser handles rendering, validation, filtering, code comparison and overdue checks. User-entered content is rendered as text. The app works locally without a server or internet connection; its deployed version is served as static files by GitHub Pages. The role selector and browser-stored codes demonstrate the workflow without providing authentication or secure verification. A future server-backed version would authenticate users, enforce permissions, verify codes and persist records in a shared database.
