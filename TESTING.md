# Manual testing checklist

All items were confirmed as completed on 10 November 2026. Refresh the page whenever you need the original sample records.

**Application:** [Live site](https://ahmed-rehan-34.github.io/Campus-Parcel-Pickup-Board/). The same checks can be repeated on the deployed app; the offline check uses the local files.

- [x] Open `index.html` without a server or internet connection; styling and Barlow / DM Mono fonts load.
- [x] Staff opens first with eight parcels covering all statuses. Switching views shows only the selected view and updates its active button.
- [x] Empty or whitespace-only recipient/courier fields are rejected without adding a parcel.
- [x] Invalid student IDs such as `2024-01` and tracking numbers outside the 3–40 letter/digit/hyphen format are rejected.
- [x] Tracking `tcs104826` is rejected as a duplicate of `TCS104826`, without adding an activity event.
- [x] The optional note field allows at most 200 characters.
- [x] Log a fictional parcel using ID `2024-099` and tracking `TEST-099`; it appears as Arrived with a timestamp and one logged event.
- [x] Pasted IDs, tracking numbers and pickup codes are trimmed without truncation; each new parcel receives a unique six-character code.
- [x] Text such as `<b>Test</b>` entered in a name/note displays literally rather than becoming HTML.
- [x] Staff search ignores name case, matches names/IDs and combines correctly with status filters.
- [x] No matches shows an empty state; Clear filters restores all parcels and focuses the search field.
- [x] Student initially sees lookup guidance without everybody's parcels; blank searches are rejected.
- [x] Student lookup `2024-002` shows Hamza Ali's Notified parcel with code `K7M4Q2`.
- [x] Student lookup `Ayesha` or full ID `2024-001` finds both deliveries; partial ID `2024` does not list unrelated students.
- [x] Student status filtering and empty-state feedback work; a new lookup resets the status filter.
- [x] Student results contain no internal notes or staff actions. Only Notified/Unclaimed parcels show pickup codes.
- [x] Mark an Arrived parcel as Notified; its badge, available action and activity history update. Pickup is unavailable before notification.
- [x] Verify pickup opens a labelled code field with focus; cancelling closes it and restores focus. Opening another panel closes the previous one.
- [x] Empty/malformed pickup codes are rejected without changing the parcel status.
- [x] Enter `ZZZZZZ` for `P-002`; an error appears, status stays Notified and one failure event is logged without exposing the entered code.
- [x] Paste ` k7m4q2 ` for `P-002`; it becomes Collected with a timestamp and cannot be collected again.
- [x] Collected/Returned student results show the outcome without a pickup code or further actions.
- [x] An Unclaimed parcel can still be collected with its correct code before it is returned.
- [x] Cancel Return to sender for `P-003`; it stays Unclaimed. Confirming the return records Returned status, time and history.
- [x] Temporarily backdate an Arrived/Notified sample to `arrivedAt: daysAgo(8)` in `js/data.js`; after reload it becomes Unclaimed. Restore the original value afterward.
- [x] Repeated overdue checks do not duplicate Unclaimed events or alter Collected/Returned parcels.
- [x] New parcels appear only when added through the Staff logging form; waiting does not generate automatic arrivals.
- [x] An overdue update preserves an active pickup-code entry.
- [x] Reopening Student starts a fresh lookup. Refreshing restores all eight samples and discards session changes.
- [x] Desktop shows form/register side by side; tablet stacks them; mobile also stacks filters and parcel details.
- [x] Long tracking numbers, names and search text wrap without horizontal page scrolling. Text at 200% size remains usable.
- [x] Tab, Shift+Tab, Enter and Space work with visible focus, logical order and a usable skip link.
- [x] After an action removes its focused button, focus moves to the parcel heading or register heading if filtered out.
- [x] Activity entries show timestamps/parcel IDs, appear newest first and do not expose pickup codes.
- [x] No unexpected JavaScript errors appear in the browser console during these checks.
