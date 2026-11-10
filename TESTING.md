# Manual testing checklist

Tick each item after verifying it yourself. Refresh the page whenever you need the original sample records.

- [ ] Open `index.html` without a server or internet connection; styling and IBM Plex fonts load.
- [ ] Staff opens first with eight parcels covering all statuses. Switching views shows only the selected view and updates its active button.
- [ ] Empty or whitespace-only recipient/courier fields are rejected without adding a parcel.
- [ ] Invalid student IDs such as `2024-01` and tracking numbers outside the 3–40 letter/digit/hyphen format are rejected.
- [ ] Tracking `tcs104826` is rejected as a duplicate of `TCS104826`, without adding an activity event.
- [ ] The optional note field allows at most 200 characters.
- [ ] Log a fictional parcel using ID `2024-099` and tracking `TEST-099`; it appears as Arrived with a timestamp and one logged event.
- [ ] Pasted IDs, tracking numbers and pickup codes are trimmed without truncation; each new parcel receives a unique six-character code.
- [ ] Text such as `<b>Test</b>` entered in a name/note displays literally rather than becoming HTML.
- [ ] Staff search ignores name case, matches names/IDs and combines correctly with status filters.
- [ ] No matches shows an empty state; Clear filters restores all parcels and focuses the search field.
- [ ] Student initially sees lookup guidance without everybody's parcels; blank searches are rejected.
- [ ] Student lookup `2024-002` shows Hamza Ali's Notified parcel with code `K7M4Q2`.
- [ ] Student lookup `Ayesha` or full ID `2024-001` finds both deliveries; partial ID `2024` does not list unrelated students.
- [ ] Student status filtering and empty-state feedback work; a new lookup resets the status filter.
- [ ] Student results contain no internal notes or staff actions. Only Notified/Unclaimed parcels show pickup codes.
- [ ] Mark an Arrived parcel as Notified; its badge, available action and activity history update. Pickup is unavailable before notification.
- [ ] Verify pickup opens a labelled code field with focus; cancelling closes it and restores focus. Opening another panel closes the previous one.
- [ ] Empty/malformed pickup codes are rejected without changing the parcel status.
- [ ] Enter `ZZZZZZ` for `P-002`; an error appears, status stays Notified and one failure event is logged without exposing the entered code.
- [ ] Paste ` k7m4q2 ` for `P-002`; it becomes Collected with a timestamp and cannot be collected again.
- [ ] Collected/Returned student results show the outcome without a pickup code or further actions.
- [ ] An Unclaimed parcel can still be collected with its correct code before it is returned.
- [ ] Cancel Return to sender for `P-003`; it stays Unclaimed. Confirming the return records Returned status, time and history.
- [ ] Temporarily backdate an Arrived/Notified sample to `arrivedAt: daysAgo(8)` in `js/data.js`; after reload it becomes Unclaimed. Restore the original value afterward.
- [ ] Repeated overdue checks do not duplicate Unclaimed events or alter Collected/Returned parcels.
- [ ] New parcels appear only when added through the Staff logging form; waiting does not generate automatic arrivals.
- [ ] An overdue update preserves an active pickup-code entry.
- [ ] Reopening Student starts a fresh lookup. Refreshing restores all eight samples and discards session changes.
- [ ] Desktop shows form/register side by side; tablet stacks them; mobile also stacks filters and parcel details.
- [ ] Long tracking numbers, names and search text wrap without horizontal page scrolling. Text at 200% size remains usable.
- [ ] Tab, Shift+Tab, Enter and Space work with visible focus, logical order and a usable skip link.
- [ ] After an action removes its focused button, focus moves to the parcel heading or register heading if filtered out.
- [ ] Activity entries show timestamps/parcel IDs, appear newest first and do not expose pickup codes.
- [ ] No unexpected JavaScript errors appear in the browser console during these checks.
