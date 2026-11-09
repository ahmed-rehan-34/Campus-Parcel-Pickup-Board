# Campus Parcel Pickup Board

A planned web app for a campus mailroom. Staff will log parcels as they arrive, students will check whether theirs has shown up, and pickups will be confirmed with a per-parcel pickup code. Assignment 1 will use HTML, CSS and vanilla JavaScript in the browser.

**Current status:** proposal and initial wireframe only. No application code, screenshots or test results exist yet. Features and file paths below describe the proposed implementation.

**Assignment details to confirm:** assigned idea number and exact instructor-provided rule/data variant. The supplied PDF contains one page and refers to a topic bank on page 4, which is not included. The parcel-board topic must be checked against the assigned idea before implementation.


## Table of contents

- [The problem](#the-problem)
- [Who it's for](#who-its-for)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [How a parcel moves through the system](#how-a-parcel-moves-through-the-system)
- [Design note (WDLC)](#design-note-wdlc)
- [Wireframe](#wireframe)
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

Two users, one page (switched with a view toggle — real login arrives in Assignment 2):

- **Mailroom staff**, who log incoming parcels, notify recipients, verify pickup codes at the desk, and deal with unclaimed items.
- **Students**, who look themselves up by name or student ID, see whether a parcel is waiting, and get the pickup code to show at the desk.

## Features

These features are planned, not implemented. Confirm the final scope during analysis, including the overdue threshold and whether an unclaimed parcel can still be collected before it is returned.

- **Parcel arrival logging.** A form for staff: recipient name, student ID, courier, tracking number, optional note. Browser validation handles required fields and input formats; the arrival timestamp is stamped automatically.
- **Status board.** Every parcel shows its current state — Arrived, Notified, Collected, Unclaimed or Returned — as a colour-coded badge.
- **Notification state.** Staff mark a parcel "notified" once the student has been told (simulated for now — no real email/SMS in a browser-only app).
- **Pickup code verification.** Each parcel gets a code generated at logging time. At the desk, staff enter the code the student presents; a match moves the parcel to Collected, a mismatch shows an error and is written to the audit trail. This is a front-end simulation for now — see [Client vs server](#client-vs-server) for why that's not real security yet.
- **Unclaimed parcel handling.** Parcels that sit past a threshold (say, 7 days) are automatically flagged Unclaimed. Staff can then mark them Returned to sender.
- **Audit trail.** A running log of every event — logged, notified, code check passed or failed, collected, flagged unclaimed, returned — each with a timestamp. Visible to staff.
- **Search and filter.** Filter the board by status and search by recipient name or student ID.
- **Simulated live updates.** A `setInterval`-driven feed drops in new parcel arrivals as if other staff were logging them, so the board visibly changes over time. This stands in for the real API in Assignment 2.
- **Edge cases handled.** Empty or malformed form submissions are blocked by browser validation, wrong pickup codes show an error (and get logged), already-collected parcels can't be collected twice, and a board with no matching results shows a "no parcels found" state rather than a blank space.

## Tech stack

Deliberately boring, per the assignment rules:

| Layer | Choice | Why |
|-------|--------|-----|
| Markup | Semantic HTML5 | `header`, `main`, `section`, `form`, `fieldset`, `label`, `table` — accessibility marks depend on it |
| Styling | Plain CSS3 | CSS Grid for the page layout, Flexbox for cards and rows, two media-query breakpoints |
| Logic | Vanilla JavaScript (ES6) | Arrays, objects, functions, conditionals, DOM events, `setInterval` for the simulated feed |
| Data | In-memory JS arrays | One for parcels, one for audit events; seeded with 6+ sample parcels. A real API replaces this in Assignment 2 |
| Fonts/icons | System fonts, text badges | No external assets to break or attribute |

Nothing to install. No `node_modules`, no build step.

## Project structure

Proposed structure. Currently the repository contains this README, the assignment PDF and `.gitignore`; the application files below have not been created.

```
Assignment-1/
├── index.html          # single page: view toggle, logging form, board, audit trail
├── css/
│   └── style.css       # grid layout, flexbox cards, 2 breakpoints (~600px, ~900px)
├── js/
│   ├── data.js         # sample parcels + starting audit entries (the seed records)
│   └── app.js          # state transitions, code check, filtering, rendering, simulated feed
├── assets/
│   └── screenshots/    # desktop / tablet / mobile captures for submission
└── README.md
```

## How a parcel moves through the system

Each parcel is a record like `{ id, recipient, studentId, courier, tracking, code, status, arrivedAt, notifiedAt?, collectedAt? }`. Its status follows a fixed set of transitions — nothing can skip steps or go backwards:

```
log form ──> ARRIVED ──notify──> NOTIFIED ──code verified──> COLLECTED
                │                   │
                └─── 7 days old ────┴───> UNCLAIMED ──staff──> RETURNED
```

Every transition will write a timestamped entry to the audit trail. The browser demo can record the selected staff role, but cannot identify an authenticated staff member. All in-memory parcels and audit events will reset on refresh; this version will not share data across browsers or devices.

The pickup code is a short random string generated when the parcel is logged. In this client-side version it's stored on the record and shown in the student view — good enough to demo the verification workflow, deliberately not treated as secret yet.

## Design note (WDLC)

| Phase | Current position | Work remaining |
|-------|------------------|----------------|
| Planning | Drafted | Confirm assigned idea/rule, users, goal and Assignment 1 scope |
| Analysis | Partial | Map every PDF requirement to a feature; define validation, status transitions, sample data and expected test outcomes |
| Design | Initial wireframe | Agree on staff/student layouts, visual style, responsive behavior and accessible feedback |
| Implementation | Not started | Build semantic HTML, then plain CSS, then small JavaScript functions |
| Testing | Not started | Test each implemented feature as we go; finish with responsive, keyboard and workflow checks |
| Deployment/submission | Not started | Choose a permitted demonstration/hosting route, add screenshots and exact run instructions, and prepare the walkthrough |

Before starting each phase, present its plan and expected deliverables, then agree on the work together. Update this table only when there is evidence of completion. Testing will accompany implementation, followed by a final review.

Use beginner-level concepts: ordinary functions, arrays, objects, loops, conditionals and DOM events. Keep the code small enough to explain and modify live. The assignment prohibits generated full-site code; work in small, understood steps and disclose assistance.

The visual design should suit a campus mailroom: readable text, clear labels, simple borders and restrained flat colours. Avoid gradients, decorative dashboard statistics and repeated generic cards unless the information needs them. Status labels must remain understandable without colour. The card wireframe below is provisional.

## Wireframe

```
+---------------------- DESKTOP (>900px) ----------------------+
|  header: title + view toggle [Staff | Student]               |
|--------------------------------------------------------------|
|  LOG PARCEL (form)         |  BOARD (grid of parcel cards)   |
|  recipient, id, courier,   |  filter: status + search box    |
|  tracking, note  [log]     |  [card][card][card]             |
|                            |  badge + age + code (student)   |
|----------------------------+---------------------------------|
|  PICKUP VERIFY (code box)  |  AUDIT TRAIL (event list)       |
|  enter code -> mark picked |  timestamped entries            |
+------------------------------------------------------------+

TABLET (600–900px): form and verify side-by-side, board below, 2-col cards.
MOBILE (<600px): everything stacks in one column, cards full-width.
```

## Client vs server

Assignment 1 is browser-only, and one part of the topic makes that limitation worth stating plainly: **secure code handling**.

Checking a pickup code in JavaScript isn't real security. Anyone can open DevTools and read the code straight off the parcel object. Same story for the staff/student toggle — it's a view switch, not authentication. For this stage that's acceptable: the goal is to demonstrate the workflow and the state transitions, and the README says so rather than pretending the check is safe.

In Assignment 2 the trust boundary moves where it belongs:

- Pickup codes are generated and verified **server-side**; the client sends the code and gets back yes/no, never the code list.
- Real **authentication** replaces the view toggle — staff and students get separate accounts and permissions.
- Parcels and the audit trail persist in a database, and every state transition is **validated on the server** (the browser can't be trusted to enforce them).
- The simulated feed interval becomes genuine asynchronous updates from other users' actions.

## Running the app

The app cannot be run yet because `index.html` does not exist. Once implemented, the intended steps are:

1. Download or clone this repository and open its folder.
2. Open `index.html` in a modern browser.

The planned app needs no build step or package installation. Verify these instructions against the completed app before submission.

## Screenshots

*(Add captures here before submission — one per breakpoint.)*

| Desktop | Tablet | Mobile |
|---------|--------|--------|
| `assets/screenshots/desktop.png` | `assets/screenshots/tablet.png` | `assets/screenshots/mobile.png` |

## Assignment requirements checklist

All implementation requirements below are pending. File references indicate intended locations, not completed work.

| Requirement | Where it lives |
|-------------|----------------|
| Semantic HTML, accessible labels | `index.html` — `section`, `form`, `fieldset`, `label`, `table`, ordered headings |
| Form with browser validation | Logging form — `required`, `pattern` on student ID / tracking |
| Flexbox/Grid + 2 breakpoints | `style.css` — grid page shell, flex cards, `@media (max-width: 900px)` and `(max-width: 600px)` |
| Variables, functions, arrays, conditionals, DOM events | `app.js` throughout |
| Two+ meaningful interactions | Code verification, status filtering/search, overdue flagging, simulated feed |
| 6+ sample records | `data.js` — 8 seeded parcels across all statuses |
| Empty/invalid input handling | Validation, wrong-code errors, "no parcels found" empty state |
| Assigned idea and instructor rule/data variant | Pending confirmation; record the exact number and rule here |
| Brief wireframe and design note; client/server distinction | Drafted in this README; refine during design |
| Setup instructions and screenshots | Run steps are provisional; screenshots are pending |
| GitHub source and working URL or permitted demonstration | Pending; choose the submission route and prepare a small live change |
| AI disclosure, reused assets and no private data | Keep disclosure current; use fictional student records |

## What's planned for later assignments

Keep the same assigned topic across all three assignments, as required by the PDF. Backend storage, authentication and notification delivery are possible extensions. Their allocation to Assignments 2 and 3 is provisional until those briefs are available.

## Attribution and AI disclosure

- AI assistance has been used to draft and review this README and discuss the project structure. No application code has been written yet. Update this disclosure as work proceeds.
- Record any reused code or assets and their sources if they are introduced. The current plan uses system fonts and no external libraries.
- Use fictional sample records and do not commit credentials or private student data.
