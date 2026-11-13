# Campus Parcel Pickup Board

A single-page campus mailroom app built with HTML, CSS and vanilla JavaScript. Staff log arrivals and confirm pickups; students look up their deliveries.

**Assignment idea:** Campus Parcel Pickup Board

**Live app:** [Campus Parcel Pickup Board](https://ahmed-rehan-34.github.io/Campus-Parcel-Pickup-Board/)

## Run the app

Use the live app above, or run it locally:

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
├── fonts/                  # Barlow and DM Mono font files, licences and source note
├── screenshots/            # README screenshots and design wireframes
├── DESIGN.md               # approved design and workflow rules
├── design-artifact.html    # static visual design reference
├── TESTING.md              # manual verification checklist
└── README.md
```

CSS uses Grid, Flexbox and breakpoints at 900px and 600px. Barlow is used for the interface; DM Mono is used for IDs, tracking numbers and timestamps. The locked palette and wireframes are documented in [DESIGN.md](DESIGN.md).

## Design note (WDLC)

| Phase | Status | Outcome |
|-------|--------|---------|
| Planning | Complete | Staff/student workflows and browser-only Assignment 1 scope defined |
| Analysis | Complete | Validation, status transitions, sample records and expected interactions specified in DESIGN.md |
| Design | Complete | Colours, typography, responsive layouts, wireframes and component states established |
| Implementation | Complete | HTML structure, responsive CSS and JavaScript workflows implemented |
| Testing | Complete | Manual checklist verified; development browser checks passed |
| Deployment | Complete | Application published on GitHub Pages; live link provided above |


## Client vs server

Assignment 1 is browser-only, and one part of the topic makes that limitation worth stating plainly: **secure code handling**.

Checking a pickup code in JavaScript isn't real security. Anyone can open DevTools and read the code straight off the parcel object. Same story for the staff/student toggle — it's a view switch, not authentication. For this stage that's acceptable: the goal is to demonstrate the workflow and the state transitions, and the README says so rather than pretending the check is safe.

Possible backend extensions, subject to the later assignment briefs:

- Pickup codes are generated and verified **server-side**; the client sends the code and gets back yes/no, never the code list.
- Real **authentication** replaces the view toggle — staff and students get separate accounts and permissions.
- Parcels and the audit trail persist in a database, and every state transition is **validated on the server** (the browser can't be trusted to enforce them).
- A shared backend can provide asynchronous updates when other staff add or change parcels.

## Verification

Confirmed all items in [TESTING.md](TESTING.md) as verified on 10 November 2026. Refresh the page to restore the original sample records when repeating a test.

For a quick pickup test, search Student ID `2024-002` to see code `K7M4Q2`. Switch to Staff, search for Hamza Ali and verify the pickup for `P-002`.

## Screenshots

### Desktop: Staff view

![Desktop Staff view with parcel logging and register](screenshots/desktop.png)

### Tablet: Student lookup

![Tablet Student lookup showing a parcel and pickup code](screenshots/tablet.png)

### Mobile: Student lookup

![Mobile Student lookup with stacked parcel details](screenshots/mobile.png)

## Attribution and AI disclosure

- AI assistance was used for getting help in design, writing documentation, and verifying the workflows.
- Fonts are [Barlow by Jeremy Tribby](https://github.com/jpt/barlow) and [DM Mono by Colophon Foundry](https://github.com/googlefonts/dm-mono), included under the SIL Open Font License 1.1. Sources and licences are in `fonts/`.
- All sample records are fictional. No application libraries, credentials or private student data are included.
