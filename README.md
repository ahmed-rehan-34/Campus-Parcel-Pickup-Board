# Campus Parcel Pickup Board

A planned web app for a campus mailroom. Staff will log parcels as they arrive, students will check whether theirs has shown up, and pickups will be confirmed with a per-parcel pickup code. Assignment 1 will use HTML, CSS and vanilla JavaScript in the browser.

**Current status:** HTML and responsive CSS are implemented and checked, ready for student review. Open [index.html](index.html) for the styled interface, or [the design preview](design-artifact.html) for the approved visual target. The locked palette and local IBM Plex fonts are applied. JavaScript functionality has not started; the application cannot yet log, search or collect parcels.

**Confirmed assignment idea:** Campus Parcel Pickup Board, as confirmed by the student. No additional instructor rule or data variant applies. A numeric idea ID has not been supplied; the project will use this confirmed topic.


## Table of contents

- [The problem](#the-problem)
- [Who it's for](#who-its-for)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [How a parcel moves through the system](#how-a-parcel-moves-through-the-system)
- [Design note (WDLC)](#design-note-wdlc)
- [Visual identity](#visual-identity)
- [Wireframe](#wireframe)
- [Implementation sequence](#implementation-sequence)
- [Client vs server](#client-vs-server)
- [Running the app](#running-the-app)
- [Screenshots](#screenshots)
- [Assignment requirements checklist](#assignment-requirements-checklist)
- [What's planned for later assignments](#whats-planned-for-later-assignments)
- [Attribution and AI disclosure](#attribution-and-ai-disclosure)

## The problem

The proposed scenario is a campus mailroom that tracks parcel arrivals on paper. Students have to ask whether a package has arrived, and staff need a record of arrivals and pickups. This is a project scenario; it has not been verified as a description of our campus mailroom.

The board replaces the paper log with a single shared view: what arrived, who's been notified, what's still sitting on the shelf, and a history of every action taken on every parcel.

## Who it's for

Two users, one page (switched with a view toggle; real login is a possible later extension):

- **Mailroom staff**, who log incoming parcels, notify recipients, verify pickup codes at the desk, and deal with unclaimed items.
- **Students**, who look themselves up by name or student ID, see whether a parcel is waiting, and get the pickup code to show at the desk.

## Features

These features are approved for implementation. The HTML forms, native validation, responsive styling and representative parcel markup exist; dynamic behaviour remains pending. The overdue threshold is seven elapsed days; Unclaimed parcels will remain eligible for pickup until Returned. See DESIGN.md for validation and workflow rules.

- **Parcel arrival logging.** A form for staff: recipient name, student ID, courier, tracking number, optional note. Browser validation handles required fields and input formats; the arrival timestamp is stamped automatically.
- **Status board.** Every parcel shows its current state — Arrived, Notified, Collected, Unclaimed or Returned — as a colour-coded badge.
- **Notification state.** Staff mark a parcel "notified" once the student has been told (simulated for now — no real email/SMS in a browser-only app).
- **Pickup code verification.** Each parcel gets a code generated at logging time. At the desk, staff enter the code the student presents; a match moves the parcel to Collected, a mismatch shows an error and is written to the audit trail. This is a front-end simulation for now — see [Client vs server](#client-vs-server) for why that's not real security yet.
- **Unclaimed parcel handling.** Parcels at least seven days old are flagged Unclaimed. Staff can verify a late pickup or confirm a return to sender.
- **Audit trail.** A running log of every event — logged, notified, code check passed or failed, collected, flagged unclaimed, returned — each with a timestamp. Visible to staff.
- **Search and filter.** Filter the board by status and search by recipient name or student ID.
- **Simulated live updates.** A `setInterval`-driven feed drops in new parcel arrivals as if other staff were logging them, so the board visibly changes over time. This stands in for the real API in Assignment 2.
- **Edge cases handled.** Empty or malformed form submissions are blocked by browser validation, wrong pickup codes show an error (and get logged), already-collected parcels can't be collected twice, and a board with no matching results shows a "no parcels found" state rather than a blank space.

## Tech stack

Deliberately boring, per the assignment rules:

| Layer | Choice | Why |
|-------|--------|-----|
| Markup | Semantic HTML5 | `header`, `main`, `section`, `form`, `fieldset`, `label`, `ul`, `dl` and `time` describe the content |
| Styling | Plain CSS3 | CSS Grid for the page layout, Flexbox for controls and parcel rows, two media-query breakpoints |
| Logic | Vanilla JavaScript (ES6) | Arrays, objects, functions, conditionals, DOM events, `setInterval` for the simulated feed |
| Data | In-memory JS arrays | One for parcels, one for audit events; seeded with 6+ sample parcels. A real API replaces this in Assignment 2 |
| Fonts/icons | Local IBM Plex Sans and IBM Plex Mono; text badges | Sans for the interface; Mono for tracking numbers, parcel IDs and timestamps. Font sources/licences are included, with system fallbacks |

Nothing to install. No `node_modules`, no build step.

## Project structure

`index.html`, `css/style.css`, local font assets and CSS review screenshots exist. `js/` is planned for subphase 3. The repository also contains `AGENTS.md`, the approved `DESIGN.md` and `design-artifact.html`.

```
Assignment-1/
├── index.html          # single page: view toggle, logging form, board, audit trail
├── css/
│   └── style.css       # grid layout, flexbox controls/rows, 2 breakpoints (600px, 900px)
├── js/
│   ├── data.js         # sample parcels + starting audit entries (the seed records)
│   └── app.js          # state transitions, code check, filtering, rendering, simulated feed
├── assets/
│   ├── fonts/          # local IBM Plex WOFF2 files, source note and licences
│   └── screenshots/    # CSS review captures; final submission captures follow
└── README.md
```

## How a parcel moves through the system

Each parcel is a record like `{ id, recipient, studentId, courier, tracking, code, status, arrivedAt, notifiedAt?, collectedAt?, returnedAt? }`. [DESIGN.md section 7](DESIGN.md#7-approved-workflow-decisions) defines the approved rules. Collection requires Notified or Unclaimed status and a matching code:

```
log form ──> ARRIVED ──notify──> NOTIFIED ──code verified──> COLLECTED
                │                   │
                └─── 7 days old ────┴───> UNCLAIMED ──staff──> RETURNED
                                             └──code verified──> COLLECTED
```

Every transition will write a timestamped entry to the audit trail. The browser demo can record the selected staff role, but cannot identify an authenticated staff member. All in-memory parcels and audit events will reset on refresh; this version will not share data across browsers or devices.

The pickup code is a short random string generated when the parcel is logged. In this client-side version it's stored on the record and shown in the student view — good enough to demo the verification workflow, deliberately not treated as secret yet.

## Design note (WDLC)

| Phase | Current position | Work remaining |
|-------|------------------|----------------|
| Planning | Scope approved | Staff/student workflows and browser-only Assignment 1 scope agreed |
| Analysis | Rules approved | Validation, status transitions, eight-record sample set and expected interaction outcomes documented in DESIGN.md; verify during implementation |
| Design | Approved; palette locked | Use the final colours, typography, wireframes and component states |
| Implementation | Subphases 1 and 2 built; awaiting CSS review | Review the responsive interface, then proceed to JavaScript/workflow testing |
| Testing | HTML/native validation and CSS browser checks passed | Test JavaScript workflows and complete the final accessibility review in subphase 3 |
| Deployment/submission | Not started | Choose a permitted demonstration/hosting route, add screenshots and exact run instructions, and prepare the walkthrough |

Before starting each phase, present its plan and expected deliverables, then agree on the work together. Update this table only when there is evidence of completion. Testing will accompany implementation, followed by a final review.

Use beginner-level concepts: ordinary functions, arrays, objects, loops, conditionals and DOM events. Keep the code small enough to explain and modify live. The assignment prohibits generated full-site code; work in small, understood steps and disclose assistance.

The visual design should suit a campus mailroom: readable text, clear labels, simple borders and restrained flat colours. Avoid gradients, decorative dashboard statistics and repeated generic cards unless the information needs them. Status labels must remain understandable without colour. The proposed design uses a register of bordered parcel rows.

## Visual identity

Final palette, locked by the student on 10 November 2026. Keep these values unless the student explicitly requests a change.

| Role | Colour | Intended use |
|------|--------|--------------|
| Primary | `#021A00` | Deep-green header, headings and body text |
| Accent | `#FF7A14` | Orange action buttons, active view and attention details |
| Background | `#F1EDE3` | Cream page, parcel rows and inputs |
| Secondary | `#6FA05B` | Green decorative dividers and section rules |
| Highlight | `#E2D4B8` | Sand pickup-code area and notification labels |
| Supporting text (derived) | `#515A55` | Darkened secondary tone for small text and input outlines |
| Text on accent (supporting) | `#000000` | Black labels on orange buttons and active view |

The preview follows the five locked colour roles above, replacing previous palettes. Action buttons and the active view use orange with black text (8.05:1 contrast); the header uses deep green and surfaces use cream. The secondary colour works as a decorative boundary, while small supporting text uses a darker derived tone. IBM Plex typography and approved workflow rules remain unchanged.

Use **IBM Plex Sans** throughout the application, with a system sans-serif fallback. Use **IBM Plex Mono** for tracking numbers, parcel IDs and timestamps, with a monospace fallback. A small set of regular and medium/semibold weights will keep the typography straightforward.

Colour roles do not guarantee readable combinations. Check contrast during component design, especially text on secondary, highlight and accent colours. Use dark text on light notices and explicit wording for every status. Inputs and keyboard focus need clearly visible boundaries; the subtle border colour alone may not be sufficient.

Completed design deliverables:

1. Refine staff and student wireframes around their main tasks: logging/processing parcels and finding a parcel/pickup code.
2. Specify typography sizes, spacing, buttons, form fields, parcel rows and status labels using the approved identity.
3. Define desktop, tablet and mobile layouts using the two planned breakpoints, including wrapping long tracking numbers.
4. Document empty results, invalid input, incorrect pickup codes, successful actions and keyboard focus states.
5. Student approval of the design decisions and the three implementation subphases.

The revised wireframes, component/responsive specification and workflow decisions are approved in DESIGN.md. Implementation will proceed through HTML structure, CSS/responsive design, then JavaScript/workflow testing, with a review after each subphase.

## Wireframe

See [DESIGN.md](DESIGN.md) for staff desktop, inline pickup verification, student desktop and mobile wireframes, plus tablet behaviour. This replaces the initial card-grid sketch. The proposed desktop staff layout places the logging form beside the parcel register, with inline verification inside a selected row and an activity log below. Tablet and mobile stack the sections.

## Implementation sequence

Work in three subphases. Present the scope before each one, implement and check that work, explain the result, then review it together before continuing. Keep code at the beginner level specified in AGENTS.md.

| Subphase | Work | Checks and review |
|----------|------|-------------------|
| 1. HTML structure | Create `index.html` with semantic sections, staff/student content, labelled forms, native validation, parcel markup and activity-log structure | Review headings, labels, reading order and required/pattern/length validation. Styling and dynamic actions follow later |
| 2. CSS and responsive design | Create `css/style.css`; use the locked palette, IBM Plex fonts, Grid/Flexbox, component states and 600px/900px breakpoints | Review desktop/tablet/mobile, text zoom, long tracking numbers, focus visibility and colour contrast. Record font source/licence |
| 3. JavaScript and workflow testing | Create `js/data.js` with eight fictional parcels and `js/app.js` for views, rendering, validation, filtering, status changes, pickup verification, overdue checks, activity events and controlled demo arrivals | Test complete workflows and invalid/empty inputs, prevent repeated collection/return, verify refresh reset, capture screenshots and update run instructions/disclosure |

Testing accompanies each subphase. Finish with an assignment-requirements review and walkthrough; deployment/submission remains the next WDLC task.

Subphase 1 verification: 79 browser checks passed in headless Chrome on 10 November 2026. Checks covered unique IDs, label/help references, heading order, definition/list structure, valid timestamps, native validation, focus on a form field, initially hidden student results and terminal parcel rows without actions.

Subphase 2 verification: all 48 checks passed in headless Chrome on 10 November 2026. Widths tested: 320, 360, 600, 601, 768, 900, 901 and 1280px. Checks covered the expected column changes, no horizontal page overflow, 44px controls, loaded local fonts, hidden panels, long tracking-number wrapping, open inline panels, 200% text size at 360px, keyboard access to the skip link/first field and native required-field validation. Desktop/mobile/student screenshots were also visually reviewed. This is not a full screen-reader audit or a completed JavaScript workflow test.

## Client vs server

Assignment 1 is browser-only, and one part of the topic makes that limitation worth stating plainly: **secure code handling**.

Checking a pickup code in JavaScript isn't real security. Anyone can open DevTools and read the code straight off the parcel object. Same story for the staff/student toggle — it's a view switch, not authentication. For this stage that's acceptable: the goal is to demonstrate the workflow and the state transitions, and the README says so rather than pretending the check is safe.

Possible backend extensions, subject to the later assignment briefs:

- Pickup codes are generated and verified **server-side**; the client sends the code and gets back yes/no, never the code list.
- Real **authentication** replaces the view toggle — staff and students get separate accounts and permissions.
- Parcels and the audit trail persist in a database, and every state transition is **validated on the server** (the browser can't be trusted to enforce them).
- The simulated feed interval becomes genuine asynchronous updates from other users' actions.

## Running the app

To review the styled static interface:

1. Download or clone this repository and open its folder.
2. Open `index.html` in a modern browser.

Both Staff and Student sections are visible for this review. Above 900px, the logging form sits beside the register; at 900px and below they stack; at 600px and below filters and parcel details also stack. Five fictional parcel rows demonstrate the five statuses; the eight-record JavaScript dataset will be added in subphase 3. Student results and inline confirmation forms are styled but initially hidden. Buttons that require JavaScript are disabled, with dashed borders on parcel actions.

Try submitting an empty logging form, an invalid student ID such as `2024-01`, or a tracking number containing spaces. The browser blocks these inputs. A valid form currently performs normal browser navigation to the page anchor; it does not save a parcel or produce search results. Duplicate tracking detection, whitespace trimming, code comparison and status changes will be added in subphase 3. Refreshing restores the static sample markup.

No build step, package installation or internet connection is needed to view `index.html`. Keep `css/` and `assets/fonts/` alongside the HTML so its stylesheet and fonts load correctly. Run instructions will be updated as functionality is added.

## Screenshots

Current captures show the CSS review stage, before JavaScript. The student capture temporarily reveals the sample result using browser test tools; it is not evidence of a working search. Final submission captures will be taken after subphase 3.

| Desktop | Tablet | Mobile |
|---------|--------|--------|
| [Desktop](assets/screenshots/css-desktop.png) | [Tablet](assets/screenshots/css-tablet.png) | [Mobile](assets/screenshots/css-mobile.png) |

[Student result style](assets/screenshots/css-student.png)

## Assignment requirements checklist

HTML structure, native validation and responsive styling are implemented. Dynamic behaviour, the full sample dataset and final submission evidence remain pending.

| Requirement | Where it lives |
|-------------|----------------|
| Semantic HTML, accessible labels | Implemented in `index.html`: sections, forms, fieldsets, labels, lists, definition lists, timestamps and ordered headings |
| Form with browser validation | Implemented: required fields, student ID/tracking/code patterns and length limits |
| Flexbox/Grid + 2 breakpoints | Implemented in `css/style.css`: Grid page shell, Flexbox controls/rows, 900px and 600px breakpoints |
| Variables, functions, arrays, conditionals, DOM events | `app.js` throughout |
| Two+ meaningful interactions | Code verification, status filtering/search, overdue flagging, simulated feed |
| 6+ sample records | Pending: eight seed parcels in `data.js`; HTML currently has five representative records |
| Empty/invalid input handling | Native validation implemented; dynamic errors and empty-result handling pending |
| Assigned idea and instructor rule/data variant | Campus Parcel Pickup Board confirmed by the student; no additional rule/data variant |
| Brief wireframe and design note; client/server distinction | Approved in DESIGN.md and this README |
| Setup instructions and screenshots | Static interface review steps and CSS screenshots available; final screenshots and functional checks pending |
| GitHub source and working URL or permitted demonstration | Pending; choose the submission route and prepare a small live change |
| AI disclosure, reused assets and no private data | Keep disclosure current; use fictional student records |

## What's planned for later assignments

Keep the same assigned topic across all three assignments, as required by the PDF. Backend storage, authentication and notification delivery are possible extensions. Their allocation to Assignments 2 and 3 is provisional until those briefs are available.

## Attribution and AI disclosure

- AI assistance has been used for documentation/design, HTML, responsive CSS and browser checks. The student must review and understand the code and be able to explain or modify it live. Application JavaScript has not been written yet.
- Fonts: [IBM Plex by IBM](https://github.com/IBM/plex), copied unmodified from the official repository under the SIL Open Font License 1.1. The five local WOFF2 files, source note and both font-family licences are included in `assets/fonts/`. The design preview uses Google Fonts; the application uses local files. No application libraries are used.
- Use fictional sample records and do not commit credentials or private student data.
