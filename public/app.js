const statusLabels = { arrived: 'Arrived', notified: 'Notified', collected: 'Collected', unclaimed: 'Unclaimed', returned: 'Returned' };
const isStudent = document.body.dataset.role === 'student';
const parcelForm = document.getElementById('parcel-form');
const parcelList = document.getElementById('parcel-list');
const parcelTemplate = document.getElementById('parcel-template');
const pickupTemplate = document.getElementById('pickup-template');
const staffMessage = document.getElementById('staff-message');
const staffSearch = document.getElementById('staff-search');
const staffStatus = document.getElementById('staff-status');
const studentForm = document.getElementById('student-search-form');
const studentSearch = document.getElementById('student-search');
const studentStatus = document.getElementById('student-status');
const studentList = document.getElementById('student-parcel-list');
const studentResults = document.getElementById('student-results');
const csrf = document.querySelector('meta[name="csrf-token"]').content;
let parcels = [];
let editingId = '';
let mutationPending = false;
let loadNumber = 0;
let searchTimer;
function createElement(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text || "";
  element.className = className || "";
  return element;
}

function createTime(timestamp) {
  const time = document.createElement("time");
  const date = new Date(timestamp);
  time.dateTime = date.toISOString();
  time.textContent = date.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false
  });
  return time;
}

function showMessage(element, message, isError) {
  element.setAttribute("role", isError ? "alert" : "status");
  element.classList.toggle("error", Boolean(isError));
  element.textContent = isError ? "Error: " + message : message;
}

function showFieldError(input, message, output) {
  input.setCustomValidity(message);
  input.setAttribute("aria-invalid", "true");
  showMessage(output, message, true);
  input.reportValidity();
}

function clearInputError(event) {
  event.target.setCustomValidity("");
  event.target.removeAttribute("aria-invalid");
}

function canCollect(parcel) {
  return parcel.status === "notified" || parcel.status === "unclaimed";
}

function addDetail(list, label, value, className) {
  const detail = createElement("div", "", "detail");
  const description = createElement("dd", "", className);
  if (typeof value === "string") {
    description.textContent = value;
  } else {
    description.append(value);
  }
  detail.append(createElement("dt", label), description);
  list.append(detail);
  return detail;
}

function fillParcelDetails(row, parcel, isStudent) {
  const details = row.querySelector(".parcel-details");
  addDetail(details, "Student ID", parcel.studentId);
  addDetail(details, "Courier", parcel.courier);
  addDetail(details, "Tracking number", parcel.tracking, "tracking-number");
  addDetail(details, "Arrived", createTime(parcel.arrivedAt));
  if (parcel.collectedAt) {
    addDetail(details, "Collected", createTime(parcel.collectedAt));
  }
  if (parcel.returnedAt) {
    addDetail(details, "Returned", createTime(parcel.returnedAt));
  }
  if (!isStudent && parcel.note) {
    addDetail(details, "Staff note", parcel.note).classList.add("detail-note");
  }
}

function createActionButton(label, action, parcelId) {
  const button = createElement("button", label, "button");
  button.type = "button";
  button.dataset.action = action;
  if (action === "return" || action === "delete") {
    button.classList.add("quiet");
  }
  button.setAttribute("aria-label", label + " for parcel " + parcelId);
  return button;
}

function fillStaffActions(row, parcel) {
  const actions = row.querySelector(".parcel-actions");
  if (parcel.status === "arrived") {
    actions.append(createActionButton("Mark notified", "notify", parcel.id), createActionButton("Edit details", "edit", parcel.id), createActionButton("Delete", "delete", parcel.id));
  }
  if (canCollect(parcel)) {
    actions.append(createActionButton("Verify pickup", "verify", parcel.id));
  }
  if (parcel.status === "unclaimed") {
    actions.append(createActionButton("Return to sender", "return", parcel.id));
  }
}

function fillStudentInstructions(row, parcel) {
  row.querySelector(".parcel-actions").remove();
  if (canCollect(parcel)) {
    const pickup = createElement("div", "", "pickup");
    const codeDetails = createElement("div", "", "pickup-code-details");
    codeDetails.append(
      createElement("p", "Collection slip", "pickup-label"),
      createElement("p", parcel.code, "pickup-code")
    );
    const instructions = createElement("div", "", "pickup-instructions");
    instructions.append(
      createElement("p", "Ready for collection", "pickup-title"),
      createElement("p", "Show this code to staff at the mailroom desk.")
    );
    pickup.append(
      codeDetails,
      instructions
    );
    if (parcel.status === "unclaimed") {
      instructions.append(createElement("p", "Overdue: collect before it is returned.", "pickup-overdue"));
    }
    row.append(pickup);
  } else if (parcel.status === "arrived") {
    row.append(createElement("p", "Your parcel has arrived. Staff have not marked it as notified yet."));
  }
}

function createParcelRow(parcel, isStudent) {
  const row = parcelTemplate.content.firstElementChild.cloneNode(true);
  row.dataset.parcelId = parcel.id;
  row.querySelector("h4").id = (isStudent ? "student-" : "parcel-") + parcel.id + "-heading";
  row.querySelector(".parcel-id").textContent = parcel.id;
  row.querySelector(".recipient-name").textContent = parcel.recipient;
  const badge = row.querySelector(".badge");
  badge.textContent = statusLabels[parcel.status];
  badge.classList.add(parcel.status);
  fillParcelDetails(row, parcel, isStudent);
  if (isStudent) {
    fillStudentInstructions(row, parcel);
  } else {
    fillStaffActions(row, parcel);
  }
  return row;
}


async function request(url, data) {
  let response;
  try {
    response = await fetch(url, {
      method: data ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store',
      headers: data ? { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-Token': csrf } : { Accept: 'application/json' },
      body: data ? JSON.stringify(data) : undefined,
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  let result;
  try { result = await response.json(); }
  catch { throw new Error('The server returned an unreadable response. Try again.'); }
  if (!response.ok || !result.ok) {
    if (response.status === 401) {
      document.getElementById('session-expired').hidden = false;
      document.getElementById('staff-view').hidden = true;
      document.getElementById('student-view').hidden = true;
    }
    const error = new Error(result.message || 'This request could not be completed.');
    error.fields = result.fields || {};
    throw error;
  }
  return result;
}

function rememberStatus(value) {
  try { localStorage.setItem('parcel-status-preference', value); } catch { /* Preferences are optional. */ }
}

function restoreStatus() {
  try {
    const value = localStorage.getItem('parcel-status-preference');
    if (value === 'all' || Object.hasOwn(statusLabels, value)) {
      (isStudent ? studentStatus : staffStatus).value = value;
    }
  } catch { /* The board also works when storage is unavailable. */ }
}

function closeInlinePanels() {
  for (const panel of parcelList.querySelectorAll('.pickup-form, .return-confirmation, .delete-confirmation')) panel.remove();
  for (const button of parcelList.querySelectorAll('[aria-expanded]')) {
    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-controls');
  }
}

function renderParcels() {
  const list = isStudent ? studentList : parcelList;
  const openPanel = list.querySelector('.pickup-form, .return-confirmation, .delete-confirmation');
  const panelParcel = openPanel?.closest('li').dataset.parcelId;
  const focusedElement = document.activeElement;
  const panelHadFocus = openPanel?.contains(focusedElement);
  list.replaceChildren();
  for (const parcel of parcels) list.append(createParcelRow(parcel, isStudent));
  if (openPanel) {
    const parcel = parcels.find(item => item.id === panelParcel);
    const action = openPanel.classList.contains('pickup-form') ? 'verify' : openPanel.classList.contains('delete-confirmation') ? 'delete' : 'return';
    const row = Array.from(list.children).find(item => item.dataset.parcelId === panelParcel);
    const button = row?.querySelector('[data-action="' + action + '"]');
    if (parcel && button) {
      row.append(openPanel);
      button.setAttribute('aria-expanded', 'true');
      button.setAttribute('aria-controls', openPanel.id);
      if (panelHadFocus) focusedElement.focus();
    } else if (panelHadFocus) focusParcel(panelParcel);
  }
  const search = isStudent ? studentSearch : staffSearch;
  const status = isStudent ? studentStatus : staffStatus;
  const empty = document.getElementById(isStudent ? 'student-empty-state' : 'staff-empty-state');
  empty.hidden = parcels.length !== 0;
  empty.textContent = search.value.trim() || status.value !== 'all'
    ? 'No parcels match this search or status.'
    : isStudent ? 'You have no parcels yet.' : 'No parcels have been logged yet.';
  document.getElementById(isStudent ? 'student-result-count' : 'staff-result-count').textContent = parcels.length + (parcels.length === 1 ? ' parcel' : ' parcels') + (isStudent ? ' in your deliveries.' : ' in the register.');
}

async function loadParcels() {
  const number = ++loadNumber;
  const search = isStudent ? studentSearch : staffSearch;
  const status = isStudent ? studentStatus : staffStatus;
  const list = isStudent ? studentList : parcelList;
  const count = document.getElementById(isStudent ? 'student-result-count' : 'staff-result-count');
  const message = isStudent ? document.getElementById('student-search-message') : staffMessage;
  const retry = document.getElementById('student-refresh');
  count.textContent = 'Loading parcels…';
  list.setAttribute('aria-busy', 'true');
  if (isStudent) studentResults.hidden = false;
  try {
    const params = new URLSearchParams({ q: search.value.trim(), status: status.value });
    const data = await request('api/parcels.php?' + params);
    if (number !== loadNumber) return;
    parcels = data.parcels;
    showMessage(message, '', false);
    retry.hidden = true;
    renderParcels();
  } catch (error) {
    if (number !== loadNumber) return;
    count.textContent = 'Parcels could not be refreshed.';
    showMessage(message, error.message, true);
    if (isStudent) retry.hidden = false;
  } finally {
    if (number === loadNumber) list.setAttribute('aria-busy', 'false');
  }
}

async function loadActivity() {
  const message = document.getElementById('activity-message');
  const list = document.getElementById('activity-list');
  try {
    const data = await request('api/activity.php');
    list.replaceChildren();
    for (const event of data.events) {
      const item = document.createElement('li');
      item.append(createTime(event.timestamp), createElement('span', event.parcelId, 'parcel-id'), createElement('span', event.description, 'activity-description'));
      list.append(item);
    }
    showMessage(message, data.events.length ? 'Most recent 100 events.' : 'No activity yet.', false);
  } catch (error) { showMessage(message, error.message, true); }
}

async function loadBoard() {
  const button = document.getElementById('refresh-parcels-button');
  button.disabled = true;
  try { await Promise.all([loadParcels(), ...(isStudent ? [] : [loadActivity()])]); }
  finally { button.disabled = false; }
}

function focusParcel(id) {
  const heading = document.getElementById('parcel-' + id + '-heading');
  (heading || document.getElementById('register-heading')).focus();
}

function setMutationBusy(busy) {
  mutationPending = busy;
  for (const button of document.querySelectorAll('#parcel-form button, #parcel-list button')) button.disabled = busy;
}

function clearEdit() {
  editingId = '';
  parcelForm.reset();
  for (const field of parcelForm.querySelectorAll('input, textarea')) {
    field.setCustomValidity('');
    field.removeAttribute('aria-invalid');
  }
  document.getElementById('log-heading').textContent = 'Log a parcel';
  document.getElementById('parcel-submit').textContent = 'Log parcel';
  document.getElementById('cancel-edit').hidden = true;
}

async function saveParcel(event) {
  event.preventDefault();
  if (mutationPending) return;
  const output = document.getElementById('parcel-form-message');
  const data = { action: editingId ? 'edit' : 'create', id: editingId };
  for (const field of parcelForm.querySelectorAll('input, textarea')) {
    field.setCustomValidity('');
    field.removeAttribute('aria-invalid');
    field.value = field.value.trim();
    data[field.name] = field.value;
  }
  if (!parcelForm.reportValidity()) return;
  setMutationBusy(true);
  showMessage(output, editingId ? 'Saving changes…' : 'Logging parcel…', false);
  try {
    const result = await request('api/parcels.php', data);
    clearEdit();
    await loadBoard();
    showMessage(output, result.message, false);
    parcelForm.elements.recipient.focus();
  } catch (error) {
    showMessage(output, error.message, true);
    for (const [name, message] of Object.entries(error.fields || {})) {
      const field = parcelForm.elements.namedItem(name);
      if (field) { showFieldError(field, message, output); break; }
    }
  } finally { setMutationBusy(false); }
}

function openPickupForm(row, parcel, button) {
  closeInlinePanels();
  const form = pickupTemplate.content.firstElementChild.cloneNode(true);
  form.id = 'pickup-form-' + parcel.id;
  form.querySelector('legend').textContent = 'Verify pickup for ' + parcel.id;
  const input = form.elements.pickupCode;
  input.id = 'pickup-code-' + parcel.id;
  form.querySelector('label').htmlFor = input.id;
  const help = form.querySelector('small');
  help.id = 'pickup-help-' + parcel.id;
  input.setAttribute('aria-describedby', help.id);
  button.setAttribute('aria-expanded', 'true');
  button.setAttribute('aria-controls', form.id);
  row.append(form);
  input.focus();
}

function openConfirmation(row, parcel, button, kind) {
  closeInlinePanels();
  const panel = createElement('div', '', kind + '-confirmation');
  panel.id = kind + '-confirmation-' + parcel.id;
  const text = kind === 'delete' ? 'Delete mistaken arrival ' + parcel.id + '? Its activity history will be kept.' : 'Return ' + parcel.id + ' to sender?';
  const confirm = createActionButton(kind === 'delete' ? 'Confirm deletion' : 'Confirm return', 'confirm-' + kind, parcel.id);
  confirm.classList.add('primary');
  panel.append(createElement('p', text), confirm, createActionButton('Cancel', 'cancel-' + kind, parcel.id));
  button.setAttribute('aria-expanded', 'true');
  button.setAttribute('aria-controls', panel.id);
  row.append(panel);
  confirm.focus();
}

async function performAction(action, id, code = '', output = staffMessage) {
  if (mutationPending) return;
  setMutationBusy(true);
  showMessage(output, 'Saving…', false);
  try {
    const result = await request('api/parcels.php', { action, id, code });
    closeInlinePanels();
    if (editingId === id) clearEdit();
    await loadBoard();
    showMessage(staffMessage, result.message, false);
    focusParcel(id);
  } catch (error) { showMessage(output, error.message, true); }
  finally { setMutationBusy(false); }
}

function handleAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button || mutationPending) return;
  const row = button.closest('li[data-parcel-id]');
  const parcel = parcels.find(item => item.id === row.dataset.parcelId);
  if (!parcel) return;
  const action = button.dataset.action;
  if (action === 'edit') {
    clearEdit();
    editingId = parcel.id;
    for (const name of ['recipient', 'studentId', 'courier', 'tracking', 'note']) parcelForm.elements[name].value = parcel[name];
    document.getElementById('log-heading').textContent = 'Edit ' + parcel.id;
    document.getElementById('parcel-submit').textContent = 'Save changes';
    document.getElementById('cancel-edit').hidden = false;
    showMessage(document.getElementById('parcel-form-message'), 'Editing ' + parcel.id + '.', false);
    parcelForm.elements.recipient.focus();
  } else if (action === 'verify') openPickupForm(row, parcel, button);
  else if (action === 'return' || action === 'delete') openConfirmation(row, parcel, button, action);
  else if (action.startsWith('cancel-')) {
    const original = action === 'cancel-pickup' ? 'verify' : action.slice(7);
    closeInlinePanels();
    row.querySelector('[data-action="' + original + '"]').focus();
  } else if (action === 'notify') performAction('notify', parcel.id);
  else if (action === 'confirm-return') performAction('return', parcel.id);
  else if (action === 'confirm-delete') performAction('delete', parcel.id);
}

function submitPickup(event) {
  if (!event.target.classList.contains('pickup-form')) return;
  event.preventDefault();
  const form = event.target;
  const field = form.elements.pickupCode;
  field.setCustomValidity('');
  field.value = field.value.trim().toUpperCase();
  if (!form.reportValidity()) return;
  performAction('collect', form.closest('li').dataset.parcelId, field.value, form.querySelector('.pickup-message'));
}

parcelForm.noValidate = true;
parcelForm.addEventListener('submit', saveParcel);
parcelForm.addEventListener('input', clearInputError);
parcelList.addEventListener('click', handleAction);
parcelList.addEventListener('submit', submitPickup);
parcelList.addEventListener('input', clearInputError);
document.getElementById('cancel-edit').addEventListener('click', () => {
  clearEdit(); showMessage(document.getElementById('parcel-form-message'), 'Editing cancelled.', false); parcelForm.elements.recipient.focus();
});
document.getElementById('student-id').addEventListener('change', event => {
  const option = Array.from(document.getElementById('student-ids').options).find(item => item.value === event.target.value.trim());
  if (option && !parcelForm.elements.recipient.value.trim()) parcelForm.elements.recipient.value = option.dataset.name;
});
staffSearch.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(loadParcels, 250); });
for (const select of [staffStatus, studentStatus]) select.addEventListener('change', () => { rememberStatus(select.value); loadParcels(); });
studentForm.addEventListener('submit', event => { event.preventDefault(); loadParcels(); });
document.getElementById('clear-filters-button').addEventListener('click', () => { staffSearch.value = ''; staffStatus.value = 'all'; rememberStatus('all'); loadParcels(); staffSearch.focus(); });
document.getElementById('refresh-parcels-button').addEventListener('click', loadBoard);
document.getElementById('student-refresh').addEventListener('click', loadParcels);
restoreStatus();
loadBoard();
setInterval(() => { if (!document.hidden && !mutationPending) loadBoard(); }, 60000);