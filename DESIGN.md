# Campus Parcel Pickup Board: design review

Status: design approved, palette locked and manual verification confirmed by the student on 10 November 2026. All three implementation subphases are complete. New arrivals are added manually through the Staff logging form. TESTING.md records the completed checklist. The student will upload the source and handle deployment/submission. Use the locked palette below unless the student explicitly requests a change.

Open [design-artifact.html](design-artifact.html) in a browser for the visual review: coloured desktop and mobile mockups, typography, components and feedback states. It is a static design artifact with no parcel functionality. This document holds the supporting workflow details.

## 1. Page organisation

One page with Staff and Student view buttons in the header. Staff is the initial view. Switching views changes the visible content without navigation to another page. The toggle demonstrates roles; it does not authenticate anyone.

Staff work from a parcel register with a narrow logging form alongside it. Each parcel occupies a bordered row with labelled details and its available actions. This keeps tracking information readable without a grid of decorative cards. Student results use the same visual language, with more emphasis on pickup instructions.

Use normal document scrolling. No sidebar navigation, pop-up dialogs, sticky overlays or decorative statistics. Feedback appears beside the relevant form or action.

## 2. Staff desktop wireframe

Widths above 900px. Content has a maximum width of 1200px and is centred.

```text
+--------------------------------------------------------------------------------+
| CAMPUS MAILROOM                                            [Staff] [Student]    |
| Parcel pickup board                                                            |
+--------------------------------------------------------------------------------+
| Log a parcel             | Parcel register                                     |
| Required fields marked *| Search name or student ID       Status               |
|                         | [________________________]       [All statuses v]    |
| Recipient name *        | Showing 8 parcels                                    |
| [____________________]  |------------------------------------------------------|
| Student ID *            | P-001   Ayesha Khan / 2024-001          [Arrived]       |
| [____________________]  | TCS     Tracking: TCS104826                            |
| Courier *               | Arrived: 10 Nov 2026, 09:20                            |
| [____________________]  | [Mark notified]                                      |
| Tracking number *       |------------------------------------------------------|
| [____________________]  | P-002   Hamza Ali / 2024-002             [Notified]    |
| Note (optional)         | Leopards  Tracking: LP304812                           |
| [____________________]  | Arrived: 09 Nov 2026, 14:10                            |
| [____________________]  | [Verify pickup]                                      |
| [Log parcel]            |------------------------------------------------------|
|                         | Other parcel rows...                                  |
+-------------------------+------------------------------------------------------+
| Activity log                                                                   |
| 10 Nov 2026, 09:20   P-001   Parcel logged                                      |
| 10 Nov 2026, 09:15   P-002   Recipient marked as notified                       |
+--------------------------------------------------------------------------------+
```

The left column is approximately 300px; the register takes the remaining width, with a 24px gap. The activity log spans the page below both columns. Form fields are always stacked, including on desktop, to keep their reading order clear.

The header uses deep green with cream title text, sand brand text and a thin orange bottom rule. The active view and action buttons use orange with black text for readable contrast. Form and filter areas use subtle orange tints over cream. Light-green marks supporting boundaries; sand highlights pickup details and verification. No gradients are used.

### Inline pickup verification

Clicking Verify pickup opens a small form inside the selected parcel row, immediately below its details. Only one verification form is open at a time. This ties the entered code to a specific parcel and removes the need for a separate parcel-ID selector.

```text
| P-002   Hamza Ali / 2024-002                           [Notified] |
| Leopards   Tracking: LP304812                                    |
| Arrived: 09 Nov 2026, 14:10                                      |
|----------------------------------------------------------------|
| Pickup code                                                    |
| [______________]  [Confirm pickup]  [Cancel]                     |
| Feedback appears here.                                         |
```

On opening, focus moves to the labelled code field. Cancel closes the form and returns focus to Verify pickup. A successful check changes the row to Collected and announces the result. A wrong code keeps the form open and preserves the parcel status. Staff do not see the stored expected code in the register.

## 3. Student desktop wireframe

Use a narrower content area, maximum 860px. Hide staff forms, staff actions, internal notes and the activity log.

```text
+------------------------------------------------------------------------+
| CAMPUS MAILROOM                                     [Staff] [Student]   |
| Parcel pickup board                                                    |
+------------------------------------------------------------------------+
| Find your parcel                                                       |
| Enter your name or student ID.                                         |
| Name or student ID                                                     |
| [____________________________________________] [Find parcels]          |
|                                                                        |
| Results for "2024-002"                         Status [All statuses v] |
|------------------------------------------------------------------------|
| P-002   Hamza Ali / 2024-002                              [Notified]    |
| Leopards   Tracking: LP304812                                          |
| Arrived: 09 Nov 2026, 14:10                                             |
| +--------------------------------------------------------------------+ |
| | Pickup code: K7M4Q2                                                 | |
| | Show this code to staff at the mailroom desk.                        | |
| +--------------------------------------------------------------------+ |
|------------------------------------------------------------------------|
| Other matching parcels, if any...                                      |
+------------------------------------------------------------------------+
```

The pickup-code strip uses sand with deep green text and a orange left border. Before a search, show "Enter your name or student ID to find a parcel." Do not display every student's record by default. This lookup remains a browser demonstration, not a private authenticated service.

Codes appear only for parcels eligible for pickup. Arrived parcels say "Your parcel has arrived. Staff have not marked it as notified yet." Collected and Returned results show the outcome and time without a pickup code. Approved late-collection behaviour is specified in section 7.

Name lookup is case-insensitive and supports partial names; student ID lookup uses the full ID. All matching parcels are shown, so students can distinguish multiple deliveries by tracking number and arrival date.

## 4. Responsive wireframes

Use two media queries: `max-width: 900px` and `max-width: 600px`.

| Width | Staff layout | Student layout |
|-------|--------------|----------------|
| Above 900px | Logging form left, register right; activity log below | Centred lookup and full-width results |
| 601–900px | Logging form, register, activity log stacked in that order | Same order; lookup input and button stay together if space permits |
| 600px and below | Single column; filters, row actions and verification fields wrap/stack | Search input and button stack; result details stack |

Tablet keeps the form above the register, allowing a straightforward CSS Grid change from two columns to one. There is no separate pickup panel to rearrange.

```text
STAFF MOBILE                       STUDENT MOBILE
+----------------------------+     +----------------------------+
| CAMPUS MAILROOM            |     | CAMPUS MAILROOM            |
| Parcel pickup board        |     | Parcel pickup board        |
| [Staff] [Student]          |     | [Staff] [Student]          |
|----------------------------|     |----------------------------|
| Log a parcel               |     | Find your parcel           |
| Label                      |     | Name or student ID         |
| [Full-width field]         |     | [________________________] |
| Remaining fields...        |     | [Find parcels]             |
| [Log parcel]               |     |----------------------------|
|----------------------------|     | Results                    |
| Parcel register            |     | Status [All statuses v]    |
| Search [________________]  |     |----------------------------|
| Status [All statuses v]    |     | P-002           [Notified] |
|----------------------------|     | Hamza Ali / 2024-002       |
| P-002           [Notified] |     | Courier and tracking       |
| Hamza Ali / 2024-002       |     | Arrival timestamp          |
| Courier and tracking       |     |----------------------------|
| Arrival timestamp          |     | Pickup code                |
| [Verify pickup]            |     | K7M4Q2                     |
|----------------------------|     | Show this code to staff.   |
| More parcel rows...        |     +----------------------------+
|----------------------------|
| Activity log               |
| Time, parcel ID, event     |
+----------------------------+
```

Use 16px page gutters on mobile and 24–32px on larger screens. Long tracking numbers wrap within their row. No section requires horizontal scrolling. Test at 360px, 768px and 1280px, plus both breakpoint boundaries and text zoom.

## 5. Visual specification

### Palette

| Role | Value | Application |
|------|-------|-------------|
| Primary | `#021A00` | Deep-green header, headings, body text and focus outlines |
| Accent | `#FF7A14` | Orange action-button fills, active view and attention rules |
| Background | `#F1EDE3` | Cream page, register rows and inputs |
| Secondary | `#6FA05B` | Green section rules and non-interactive borders |
| Highlight | `#E2D4B8` | Sand pickup-code strip and notification labels |
| Supporting text | `#515A55` | Darkened secondary tone for small text and input outlines |
| Text on accent | `#000000` | Black button and active-view labels |

These five base colours are final and locked. Black button text and the darker supporting text tone preserve readable contrast. The secondary green is used for rules and decorative boundaries, rather than small text. This replaces all earlier palettes.

Calculated contrast ratios for the exact solid colours:

| Foreground / background | Ratio | Use |
|-------------------------|-------|-----|
| Primary / background | 15.62:1 | Body text and header title pairing |
| Primary / highlight | 12.47:1 | Pickup notices and header brand |
| Black / accent | 8.05:1 | Button and active-view text |
| White / accent | 2.61:1 | Avoid for normal-sized text |
| Primary / accent | 6.99:1 | Readable alternative; buttons retain black text |
| Secondary / background | 2.62:1 | Decorative boundaries only; not small text or input outlines |
| Secondary / highlight | 2.09:1 | Avoid for text |

These are colour calculations, not a completed browser accessibility test. Keep supporting text fully opaque. Focus uses a 2px primary outline with a 3px offset. Inputs use the darker supporting tone rather than the supplied light green. Orange buttons use black text. On the dark header, interactive focus must use a cream outline.

### Typography and spacing

| Element | Approved style |
|---------|----------------|
| Application title | IBM Plex Sans, 24px, weight 600 |
| Section headings | IBM Plex Sans, 20px, weight 600 |
| Body, inputs and buttons | IBM Plex Sans, 16px, weight 400; buttons 500 |
| Field labels | IBM Plex Sans, 14px, weight 500 |
| Supporting text | IBM Plex Sans, 14px, weight 400 |
| Tracking numbers, parcel IDs, timestamps | IBM Plex Mono, 14px, weight 400 |
| Pickup code | IBM Plex Mono, 20px, weight 500 |

Body line height is approximately 1.5. Use a spacing scale of 4, 8, 12, 16, 24 and 32px. Controls have at least 44px height. Use 4px corner radii, 1px borders and no shadows. Buttons keep their size during hover/focus; no animations are needed.

The application now includes local IBM Plex Sans 400/500/600 and IBM Plex Mono 400/500 WOFF2 files from [IBM's official repository](https://github.com/IBM/plex). Source information and unmodified SIL Open Font License files are in `fonts/`. The stylesheet uses system sans-serif and monospace fallbacks and `font-display: swap`, so text remains usable while fonts load. The separate design artifact still uses Google Fonts.

### Components

- Primary buttons: orange background, black text, deep green border, weight 600. Use for Log parcel, Find parcels and Confirm pickup.
- Secondary buttons: orange background, black text, orange border and weight 500. Use for Mark notified, Verify pickup and Cancel.
- View switch: ordinary buttons with a clear active fill and programmatically exposed pressed state. Both remain keyboard accessible.
- Status labels: small rectangles, 4px radius, explicit text. Arrived uses a neutral outline; Notified uses sand; Collected uses deep green with cream text; Unclaimed uses sand with deep green text and a stronger orange outline; Returned uses cream and the darker supporting text tone.
- Parcel rows: labelled information inside a semantic list. Use a definition list for recipient, courier, tracking and arrival details where helpful. Mobile changes positioning, not the reading order or underlying content.
- Activity log: a semantic list, newest first. Each item contains a full timestamp, parcel ID and a short event description. No animated feed or nested scroll area.
- Forms: visible labels, required-field explanation and appropriate input types. Placeholders may show examples but never replace labels.

## 6. Feedback and interaction states

| Trigger | Visible response | Behaviour |
|---------|------------------|-----------|
| Required field empty | Native browser validation | No parcel is added |
| Name/courier contains only spaces | "Enter a recipient name" / "Enter a courier" | Preserve the form and focus the invalid field |
| Duplicate tracking number | "This tracking number is already logged." | No duplicate record or success event |
| Valid log form | "Parcel P-009 logged." | Add Arrived record, record event, clear form after success |
| Staff search/filter matches nothing | "No parcels match these filters." | Show a Clear filters button |
| Student submits an empty search | "Enter a name or student ID." | Keep focus in the search field |
| Student search matches nothing | "No parcels found. Check the name or student ID." | Keep search text so it can be corrected |
| Mark notified | "P-001 marked as notified." | Update status and activity log; send no actual message |
| Empty pickup code | Native required-field validation | Do not attempt a code comparison |
| Incorrect pickup code | "Incorrect code. Check the code and try again." | Keep status unchanged, log failed attempt, focus code field |
| Correct pickup code | "Pickup confirmed for P-002." | Change to Collected, record time/event, remove pickup action |
| Return parcel | Inline "Return P-003 to sender?" with Confirm return and Cancel | Only the explicit confirmation changes state |
| Collected or Returned parcel | Outcome and timestamp | No further status-change actions |

Success feedback uses deep green text and a deep green rule on a light tinted surface. Errors use deep green text, an orange rule and an explicit "Error:" prefix; they do not depend on colour alone. Use polite live feedback for completed actions and accessible error announcements. Avoid alerts, automatic focus jumps caused by filtering, and feedback that disappears on a short timer.

When a status update removes a focused action, move focus to the updated parcel heading. Filtering must not replace the focused search control. Required fields and errors remain understandable with keyboard-only navigation.

## 7. Approved workflow decisions

These decisions close the open questions from analysis and have been approved by the student. They are project choices, not additional instructor rules.

| Decision | Approved rule |
|----------|----------|
| Student ID | Demo format `2024-001`: four digits, hyphen, three digits; explain this next to the field. Adapt if a campus format is required |
| Recipient and courier | Required, trimmed text; do not impose an English-only name pattern |
| Tracking number | Required, 3–40 letters/digits/hyphens; trim input and reject duplicates case-insensitively |
| Note | Optional, maximum 200 characters; staff-only |
| Pickup code | Six uppercase letters/digits, unique among current records; normalise typed case and surrounding whitespace |
| Overdue threshold | Seven elapsed days from arrival; check on initial load and every minute while the page is open |
| Late collection | Allow a correct code to collect an Unclaimed parcel until staff mark it Returned |
| Pickup before notification | Require Notified or Unclaimed; an Arrived parcel must first be marked notified |
| Terminal states | Collected and Returned cannot be changed again |
| New arrivals | Staff add parcels manually through the logging form; no automatic arrival generator |
| Initial records | Eight fictional parcels: two Arrived, two Notified, two Unclaimed, one Collected and one Returned; use dates relative to demo startup |
| Persistence | In-memory only; refresh restores the sample data |

Approved transitions:

```text
Arrived ---- mark notified ----> Notified ---- correct code ----> Collected
   |                               |
   +------ seven days old ---------+----> Unclaimed
                                            |   |
                              correct code  |   | confirm return
                                            v   v
                                      Collected Returned
```

A status change adds exactly one corresponding audit event. Failed non-empty code checks add a failure event without changing status. Overdue checks do not repeat the Unclaimed event for a parcel already flagged and preserve active pickup-code entries.

## 8. Approved implementation sequence

Each subphase starts with a short plan, includes relevant checks, and ends with a review before the next begins.

| Subphase | Work | Verification and deliverable |
|----------|------|------------------------------|
| 1. HTML structure | Create `index.html`, semantic sections, labelled forms, both view structures and representative parcel markup | Review reading order, headings, native form validation and keyboard navigation; an unstyled structural page |
| 2. CSS and responsive design | Add approved fonts/attribution, palette, component styles, Grid/Flexbox and two breakpoints | Review desktop/tablet/mobile, text zoom, wrapping, focus visibility and contrast; a styled static interface |
| 3. JavaScript and workflow testing | Add eight seed records, manual parcel logging, view switching, rendering, validation, search/filter, status actions, code verification, overdue checks and activity log | Exercise complete workflows, invalid inputs, terminal states, no results and refresh reset; student verifies the checklist and captures screenshots |

Use plain scripts, named functions, arrays, objects, loops, conditionals and DOM events. Insert user-entered text as text content. No framework, package build or general-purpose component architecture is needed.

Final review covers all assignment requirements and the walkthrough. Deployment/submission remains its own WDLC task after the application passes review.

## 9. Review checklist

- Staff register layout and inline pickup form.
- Student lookup and highlighted pickup-code area.
- Stacked tablet/mobile layouts and visual specification.
- Approved workflow rules in section 7, particularly ID format and late collection.
- Three implementation subphases, with review between them.

The student approved the workflow, layout and final palette, and has confirmed verification of the completed application. All three implementation subphases are built and browser-checked. Source upload, deployment and submission are handled by the student.

## 10. HTML subphase review

Subphase 1 added the semantic structure, forms, five representative staff rows and a sample activity list. Both views were visible and dynamic action buttons were disabled for that structural review. Subphase 2 linked the external stylesheet. Subphase 3 replaced the fixed rows with DOM templates rendered from the eight-record dataset, connected external scripts and enabled the actions. Staff is now the initial view.

All 79 HTML browser checks passed in headless Chrome on 10 November 2026. That pass covered labels/references, unique IDs, heading/list structure, timestamps, native validation and field focus. Valid forms still used normal navigation at that stage; subphase 3 now intercepts submissions to trim, validate and update in-memory records.

The original five fixed-date rows were markup examples. The running app uses eight fictional records with relative dates in `js/data.js`.

## 11. CSS and responsiveness review

`css/style.css` applies the locked palette, local IBM Plex fonts, 300px desktop form column, register rows, status labels, controls and inline panels. Grid switches to one column at 900px; filters, parcel details and lookup controls stack at 600px. Text and tracking numbers wrap within their containers. Hidden markup stays hidden, controls have a 44px minimum height, and visible keyboard outlines/skip navigation are included. Disabled action buttons retain the orange fill and use dashed borders during this static review.

All 48 CSS/browser checks passed in headless Chrome on 10 November 2026. Tested widths were 320, 360, 600, 601, 768, 900, 901 and 1280px, including long tracking text, revealed inline panels and 200% text size at 360px. Local font loading, hidden states, native validation and Tab navigation to the skip link/first field also passed. Generated review captures were inspected during development and have since been removed; the student will take any submission screenshots.

This CSS pass preceded the JavaScript work below. Full screen-reader and additional-browser reviews were not performed.

## 12. JavaScript and workflow review

`js/data.js` contains the eight fictional seed records. `js/app.js` uses named functions, arrays, objects, loops, conditionals and DOM events. It renders parcel rows from an HTML template, inserts user-entered text using `textContent`, and keeps the logging/search controls in place while results update. No framework, API, database or persistent browser storage was added.

Implemented behaviour includes Staff/Student switching, manual parcel logging, trimmed form validation, duplicate tracking detection, unique six-character codes, combined staff filters, student lookup, notification status, pickup checks, late collection, explicit return confirmation, timestamped activity and overdue checks. Student results hide internal notes/actions and reveal pickup codes only for Notified/Unclaimed parcels. Collected and Returned are terminal. Only the overdue check runs periodically; it does not create new parcels.

Development browser checks covered invalid/duplicate inputs, literal text rendering, search/filter states, wrong/normalized/reused codes, overdue boundaries, return cancellation/confirmation, reset on refresh, focus preservation and responsive behaviour from 320px to 1280px. Enter and Tab were used to switch views, search and confirm pickup. The student has confirmed the current behaviour using the completed checklist in TESTING.md.

The README includes three current screenshots in `screenshots/`: desktop Staff (1280px), tablet Student (768px) and mobile Student (360px). They were captured from the running app and visually reviewed. TESTING.md records student verification. Source upload and deployment/submission remain the student's responsibility.
