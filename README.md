# Campus Parcel Pickup Board

A single-page campus mailroom app built with HTML, CSS and vanilla JavaScript. Staff log arrivals and confirm pickups; students look up their deliveries.

**Assignment idea:** Campus Parcel Pickup Board. No additional rule or data variant applies.

Implementation and student verification are complete. Source upload and deployment will be handled by the student.

## Run the app

1. Download or clone the repository.
2. Open `index.html` in a modern browser with JavaScript enabled.

No installation, build step, server or internet connection is needed. Keep the `css/`, `js/` and `fonts/` folders alongside `index.html`.

The app starts with eight fictional parcels. Changes are held in browser memory and reset on refresh; separate browsers do not share records.

## Features

- Staff and Student views, switched from the header.
- Parcel logging with required fields, format checks and duplicate tracking detection.
- Search by name or student ID, combined with status filters.
- Six-character pickup codes, verified before collection.
- Seven-day overdue flagging, late collection and confirmed returns.
- Timestamped activity history.

Add new arrivals yourself using the Staff logging form. Parcel statuses are Arrived, Notified, Collected, Unclaimed and Returned. Collected/Returned parcels have no further actions. Internal notes stay in the Staff view.

## Project structure

```text
Assignment-1/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── data.js             # eight fictional sample parcels
│   └── app.js              # rendering, forms, filters and workflow
├── fonts/                  # IBM Plex files, licences and source note
├── screenshots/            # three README screenshots
├── DESIGN.md               # approved design and workflow rules
├── design-artifact.html    # static visual design reference
├── TESTING.md              # manual verification checklist
└── README.md
```

CSS uses Grid, Flexbox and breakpoints at 900px and 600px. IBM Plex Sans is used for the interface; IBM Plex Mono is used for IDs, tracking numbers and timestamps. The locked palette and wireframes are documented in [DESIGN.md](DESIGN.md).

## Design note (WDLC)

| Phase | Current position | Work remaining |
|-------|------------------|----------------|
| Planning | Scope approved | Staff/student workflows and browser-only Assignment 1 scope agreed |
| Analysis | Rules implemented and verified | Validation, status transitions, eight-record sample set and expected interaction outcomes documented in DESIGN.md |
| Design | Approved; palette locked | Use the final colours, typography, wireframes and component states |
| Implementation | All three subphases complete | None for the agreed scope |
| Testing | Verified by the student | Manual checklist completed; development browser checks also passed |
| Deployment/submission | Student-managed | Student will upload the source code and handle deployment/submission |

Before starting each phase, present its plan and expected deliverables, then agree on the work together. Update this table only when there is evidence of completion. Testing will accompany implementation, followed by a final review.

Use beginner-level concepts: ordinary functions, arrays, objects, loops, conditionals and DOM events. Keep the code small enough to explain and modify live. The assignment prohibits generated full-site code; work in small, understood steps and disclose assistance.

The visual design should suit a campus mailroom: readable text, clear labels, simple borders and restrained flat colours. Avoid gradients, decorative dashboard statistics and repeated generic cards unless the information needs them. Status labels must remain understandable without colour. The proposed design uses a register of bordered parcel rows.

## Client vs server

Assignment 1 is browser-only, and one part of the topic makes that limitation worth stating plainly: **secure code handling**.

Checking a pickup code in JavaScript isn't real security. Anyone can open DevTools and read the code straight off the parcel object. Same story for the staff/student toggle — it's a view switch, not authentication. For this stage that's acceptable: the goal is to demonstrate the workflow and the state transitions, and the README says so rather than pretending the check is safe.

Possible backend extensions, subject to the later assignment briefs:

- Pickup codes are generated and verified **server-side**; the client sends the code and gets back yes/no, never the code list.
- Real **authentication** replaces the view toggle — staff and students get separate accounts and permissions.
- Parcels and the audit trail persist in a database, and every state transition is **validated on the server** (the browser can't be trusted to enforce them).
- A shared backend can provide asynchronous updates when other staff add or change parcels.

## Verification

The student confirmed all items in [TESTING.md](TESTING.md) as verified on 10 November 2026. Refresh the page to restore the original sample records when repeating a test.

For a quick pickup test, search Student ID `2024-002` to see code `K7M4Q2`. Switch to Staff, search for Hamza Ali and verify the pickup for `P-002`.

## Screenshots

### Desktop — Staff view

![Desktop Staff view with parcel logging and register](screenshots/desktop.png)

### Tablet — Student lookup

![Tablet Student lookup showing a parcel and pickup code](screenshots/tablet.png)

### Mobile — Student lookup

![Mobile Student lookup with stacked parcel details](screenshots/mobile.png)

## Attribution and AI disclosure

- AI assistance was used for design, documentation, HTML, CSS, JavaScript, browser checks and screenshot capture. The student confirmed manual verification and remains responsible for explaining or modifying the code live.
- Fonts are [IBM Plex by IBM](https://github.com/IBM/plex), included under the SIL Open Font License 1.1. Sources and licences are in `fonts/`.
- All sample records are fictional. No application libraries, credentials or private student data are included.
