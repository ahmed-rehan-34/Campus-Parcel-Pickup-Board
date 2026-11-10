const statusLabels = {
  arrived: "Arrived",
  notified: "Notified",
  collected: "Collected",
  unclaimed: "Unclaimed",
  returned: "Returned"
};

const parcelForm = document.getElementById("parcel-form");
const parcelList = document.getElementById("parcel-list");
const parcelTemplate = document.getElementById("parcel-template");
const pickupTemplate = document.getElementById("pickup-template");
const staffSearch = document.getElementById("staff-search");
const staffStatus = document.getElementById("staff-status");
const staffMessage = document.getElementById("staff-message");
const studentForm = document.getElementById("student-search-form");
const studentSearch = document.getElementById("student-search");
const studentStatus = document.getElementById("student-status");
const studentResults = document.getElementById("student-results");
const studentList = document.getElementById("student-parcel-list");
const auditEvents = [];

let nextParcelNumber = 9;
let studentQuery = "";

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
  const description = createElement("dd", "", className);
  if (typeof value === "string") {
    description.textContent = value;
  } else {
    description.append(value);
  }
  list.append(createElement("dt", label), description);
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
    addDetail(details, "Staff note", parcel.note);
  }
}

function createActionButton(label, action, parcelId) {
  const button = createElement("button", label, "button");
  button.type = "button";
  button.dataset.action = action;
  button.setAttribute("aria-label", label + " for parcel " + parcelId);
  return button;
}

function fillStaffActions(row, parcel) {
  const actions = row.querySelector(".parcel-actions");
  if (parcel.status === "arrived") {
    actions.append(createActionButton("Mark notified", "notify", parcel.id));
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
    pickup.append(
      createElement("p", "Your pickup code"),
      createElement("p", parcel.code, "pickup-code"),
      createElement("p", "Show this code to staff at the mailroom desk.")
    );
    if (parcel.status === "unclaimed") {
      pickup.append(createElement("p", "This parcel is overdue. Collect it before it is returned."));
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

function applyStaffFilters() {
  const query = staffSearch.value.trim().toLowerCase();
  let count = 0;
  for (const row of parcelList.children) {
    const parcel = parcels.find(item => item.id === row.dataset.parcelId);
    const matchesSearch = parcel.recipient.toLowerCase().includes(query) || parcel.studentId.toLowerCase().includes(query);
    const matchesStatus = staffStatus.value === "all" || parcel.status === staffStatus.value;
    row.hidden = !matchesSearch || !matchesStatus;
    if (!row.hidden) {
      count++;
    }
  }
  document.getElementById("staff-result-count").textContent = "Showing " + count + " of " + parcels.length + " parcels.";
  document.getElementById("staff-empty-state").hidden = count !== 0;
}

function focusParcel(parcelId) {
  const heading = document.getElementById("parcel-" + parcelId + "-heading");
  if (heading && !heading.closest("li").hidden) {
    heading.focus();
  } else {
    document.getElementById("register-heading").focus();
  }
}

function replaceParcelRow(parcel) {
  const oldRow = document.getElementById("parcel-" + parcel.id + "-heading").closest("li");
  const pickupForm = oldRow.querySelector(".pickup-form");
  const hadFocus = oldRow.contains(document.activeElement);
  const focusedInput = pickupForm && pickupForm.contains(document.activeElement);
  const newRow = createParcelRow(parcel, false);
  // Keep an open code entry intact if the overdue timer updates this parcel.
  if (pickupForm && canCollect(parcel)) {
    newRow.append(pickupForm);
    const button = newRow.querySelector('[data-action="verify"]');
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-controls", pickupForm.id);
  }
  oldRow.replaceWith(newRow);
  applyStaffFilters();
  if (focusedInput && canCollect(parcel)) {
    pickupForm.elements.pickupCode.focus();
  } else if (hadFocus) {
    focusParcel(parcel.id);
  }
}

function renderStudentResults() {
  studentList.replaceChildren();
  studentResults.hidden = studentQuery === "";
  if (!studentQuery) {
    return;
  }
  const query = studentQuery.toLowerCase();
  const isStudentId = /^[0-9]{4}-[0-9]{3}$/.test(query);
  let count = 0;
  for (const parcel of parcels) {
    const matchesSearch = isStudentId ? parcel.studentId === query : parcel.recipient.toLowerCase().includes(query);
    const matchesStatus = studentStatus.value === "all" || parcel.status === studentStatus.value;
    if (matchesSearch && matchesStatus) {
      studentList.append(createParcelRow(parcel, true));
      count++;
    }
  }
  const label = count === 1 ? " parcel" : " parcels";
  document.getElementById("student-result-count").textContent = count + label + " for \"" + studentQuery + "\".";
  document.getElementById("student-empty-state").hidden = count !== 0;
}

function renderActivity() {
  const list = document.getElementById("activity-list");
  list.replaceChildren();
  const sortedEvents = auditEvents.slice().sort((first, second) => second.timestamp - first.timestamp);
  for (const event of sortedEvents) {
    const item = document.createElement("li");
    item.append(createTime(event.timestamp), " — ", createElement("span", event.parcelId, "parcel-id"), " — " + event.description);
    list.append(item);
  }
}

function addAuditEvent(parcelId, description) {
  auditEvents.unshift({ parcelId: parcelId, description: description, timestamp: Date.now() });
  renderActivity();
}

function generatePickupCode() {
  const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = "";
    for (let index = 0; index < 6; index++) {
      code += characters[Math.floor(Math.random() * characters.length)];
    }
    if (!parcels.some(parcel => parcel.code === code)) {
      return code;
    }
  }
  return "";
}

function addParcel(details) {
  if (parcels.some(parcel => parcel.tracking.toLowerCase() === details.tracking.toLowerCase())) {
    return "";
  }
  const code = generatePickupCode();
  if (!code) {
    return "";
  }
  const parcel = {
    id: "P-" + String(nextParcelNumber).padStart(3, "0"),
    recipient: details.recipient, studentId: details.studentId,
    courier: details.courier, tracking: details.tracking, note: details.note,
    code: code, status: "arrived", arrivedAt: Date.now(),
    notifiedAt: 0, collectedAt: 0, returnedAt: 0
  };
  nextParcelNumber++;
  parcels.push(parcel);
  parcelList.prepend(createParcelRow(parcel, false));
  addAuditEvent(parcel.id, "Parcel logged.");
  applyStaffFilters();
  renderStudentResults();
  return parcel.id;
}

function handleParcelSubmit(event) {
  event.preventDefault();
  const fields = parcelForm.elements;
  const output = document.getElementById("parcel-form-message");
  for (const input of parcelForm.querySelectorAll("input, textarea")) {
    input.setCustomValidity("");
    input.removeAttribute("aria-invalid");
    input.value = input.value.trim();
  }
  showMessage(output, "", false);
  if (!fields.recipient.value || !fields.courier.value) {
    const input = !fields.recipient.value ? fields.recipient : fields.courier;
    showFieldError(input, !fields.recipient.value ? "Enter a recipient name." : "Enter a courier.", output);
    return;
  }
  if (fields.note.value.length > 200) {
    showFieldError(fields.note, "Keep the note within 200 characters.", output);
    return;
  }
  if (!parcelForm.reportValidity()) {
    return;
  }
  if (parcels.some(parcel => parcel.tracking.toLowerCase() === fields.tracking.value.toLowerCase())) {
    showFieldError(fields.tracking, "This tracking number is already logged.", output);
    return;
  }
  const parcelId = addParcel({
    recipient: fields.recipient.value, studentId: fields.studentId.value,
    courier: fields.courier.value, tracking: fields.tracking.value, note: fields.note.value
  });
  if (!parcelId) {
    showMessage(output, "Could not create a pickup code. Try again.", true);
    return;
  }
  parcelForm.reset();
  showMessage(output, "Parcel " + parcelId + " logged.", false);
  fields.recipient.focus();
}

function closeInlinePanels() {
  for (const panel of parcelList.querySelectorAll(".pickup-form, .return-confirmation")) {
    panel.remove();
  }
  for (const button of parcelList.querySelectorAll("[aria-expanded]")) {
    button.setAttribute("aria-expanded", "false");
    button.removeAttribute("aria-controls");
  }
}

function openPickupForm(row, parcel, button) {
  closeInlinePanels();
  const form = pickupTemplate.content.firstElementChild.cloneNode(true);
  form.id = "pickup-form-" + parcel.id;
  form.querySelector("legend").textContent = "Verify pickup for " + parcel.id;
  const input = form.elements.pickupCode;
  input.id = "pickup-code-" + parcel.id;
  form.querySelector("label").htmlFor = input.id;
  const help = form.querySelector("small");
  help.id = "pickup-help-" + parcel.id;
  input.setAttribute("aria-describedby", help.id);
  button.setAttribute("aria-controls", form.id);
  button.setAttribute("aria-expanded", "true");
  row.append(form);
  input.focus();
}

function openReturnConfirmation(row, parcel, button) {
  closeInlinePanels();
  const panel = createElement("div", "", "return-confirmation");
  panel.id = "return-confirmation-" + parcel.id;
  const confirmButton = createActionButton("Confirm return", "confirm-return", parcel.id);
  confirmButton.classList.add("primary");
  panel.append(
    createElement("p", "Return " + parcel.id + " to sender?"),
    confirmButton,
    createActionButton("Cancel", "cancel-return", parcel.id)
  );
  button.setAttribute("aria-controls", panel.id);
  button.setAttribute("aria-expanded", "true");
  row.append(panel);
  confirmButton.focus();
}

function changeParcelStatus(parcelId, nextStatus) {
  const parcel = parcels.find(item => item.id === parcelId);
  if (!parcel) {
    return false;
  }
  const allowed = (nextStatus === "notified" && parcel.status === "arrived") ||
    (nextStatus === "collected" && canCollect(parcel)) ||
    (nextStatus === "returned" && parcel.status === "unclaimed");
  if (!allowed) {
    showMessage(staffMessage, "This action is not available for " + parcel.id + ".", true);
    return false;
  }
  parcel.status = nextStatus;
  const now = Date.now();
  if (nextStatus === "notified") {
    parcel.notifiedAt = now;
    addAuditEvent(parcel.id, "Recipient marked as notified.");
  } else if (nextStatus === "collected") {
    parcel.collectedAt = now;
    addAuditEvent(parcel.id, "Pickup code verified; parcel collected.");
  } else {
    parcel.returnedAt = now;
    addAuditEvent(parcel.id, "Parcel returned to sender.");
  }
  replaceParcelRow(parcel);
  renderStudentResults();
  showMessage(staffMessage, parcel.id + " marked as " + statusLabels[nextStatus].toLowerCase() + ".", false);
  focusParcel(parcel.id);
  return true;
}

function handleParcelAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) {
    return;
  }
  const row = button.closest("li[data-parcel-id]");
  const parcel = parcels.find(item => item.id === row.dataset.parcelId);
  const action = button.dataset.action;
  if (action === "notify") {
    changeParcelStatus(parcel.id, "notified");
  } else if (action === "verify" && canCollect(parcel)) {
    openPickupForm(row, parcel, button);
  } else if (action === "return" && parcel.status === "unclaimed") {
    openReturnConfirmation(row, parcel, button);
  } else if (action === "confirm-return") {
    changeParcelStatus(parcel.id, "returned");
  } else if (action === "cancel-pickup" || action === "cancel-return") {
    closeInlinePanels();
    row.querySelector(action === "cancel-pickup" ? '[data-action="verify"]' : '[data-action="return"]').focus();
  }
}

function handlePickupSubmit(event) {
  if (!event.target.classList.contains("pickup-form")) {
    return;
  }
  event.preventDefault();
  const form = event.target;
  const parcelId = form.closest("li").dataset.parcelId;
  const parcel = parcels.find(item => item.id === parcelId);
  const input = form.elements.pickupCode;
  const output = form.querySelector(".pickup-message");
  input.setCustomValidity("");
  input.removeAttribute("aria-invalid");
  input.value = input.value.trim().toUpperCase();
  if (!form.reportValidity()) {
    return;
  }
  if (!canCollect(parcel)) {
    showMessage(output, "This parcel can no longer be collected.", true);
    return;
  }
  if (input.value !== parcel.code) {
    addAuditEvent(parcel.id, "Pickup code check failed.");
    showFieldError(input, "Incorrect code. Check the code and try again.", output);
    return;
  }
  changeParcelStatus(parcel.id, "collected");
}

function checkOverdueParcels() {
  const now = Date.now();
  let changed = false;
  for (const parcel of parcels) {
    if ((parcel.status === "arrived" || parcel.status === "notified") && now - parcel.arrivedAt >= 7 * dayMilliseconds) {
      parcel.status = "unclaimed";
      addAuditEvent(parcel.id, "Parcel flagged as unclaimed.");
      replaceParcelRow(parcel);
      changed = true;
    }
  }
  if (changed) {
    renderStudentResults();
  }
}

function switchView(isStudent) {
  closeInlinePanels();
  document.getElementById("staff-view").hidden = isStudent;
  document.getElementById("student-view").hidden = !isStudent;
  document.getElementById("staff-view-button").setAttribute("aria-pressed", String(!isStudent));
  document.getElementById("student-view-button").setAttribute("aria-pressed", String(isStudent));
  if (isStudent) {
    studentQuery = "";
    studentForm.reset();
    studentSearch.setCustomValidity("");
    studentSearch.removeAttribute("aria-invalid");
    studentStatus.value = "all";
    showMessage(document.getElementById("student-search-message"), "", false);
    renderStudentResults();
  }
  document.getElementById(isStudent ? "student-heading" : "staff-heading").focus();
}

function handleStudentSearch(event) {
  event.preventDefault();
  studentSearch.value = studentSearch.value.trim();
  studentSearch.setCustomValidity("");
  studentSearch.removeAttribute("aria-invalid");
  const output = document.getElementById("student-search-message");
  showMessage(output, "", false);
  if (!studentSearch.value) {
    studentQuery = "";
    renderStudentResults();
    showFieldError(studentSearch, "Enter a name or student ID.", output);
    return;
  }
  if (!studentForm.reportValidity()) {
    return;
  }
  studentQuery = studentSearch.value;
  studentStatus.value = "all";
  renderStudentResults();
}

function initializeBoard() {
  const sortedParcels = parcels.slice().sort((first, second) => second.arrivedAt - first.arrivedAt);
  for (const parcel of sortedParcels) {
    parcelList.append(createParcelRow(parcel, false));
    auditEvents.push({ parcelId: parcel.id, description: "Parcel logged.", timestamp: parcel.arrivedAt });
    if (parcel.notifiedAt) {
      auditEvents.push({ parcelId: parcel.id, description: "Recipient marked as notified.", timestamp: parcel.notifiedAt });
    }
    if (parcel.status === "unclaimed" || parcel.status === "returned") {
      auditEvents.push({ parcelId: parcel.id, description: "Parcel flagged as unclaimed.", timestamp: parcel.arrivedAt + 7 * dayMilliseconds });
    }
    if (parcel.collectedAt || parcel.returnedAt) {
      auditEvents.push({ parcelId: parcel.id, description: parcel.collectedAt ? "Pickup code verified; parcel collected." : "Parcel returned to sender.", timestamp: parcel.collectedAt || parcel.returnedAt });
    }
  }
  applyStaffFilters();
  renderActivity();
  checkOverdueParcels();
}

// Validate after trimming so harmless surrounding spaces do not reject a form.
parcelForm.noValidate = true;
studentForm.noValidate = true;
parcelForm.addEventListener("submit", handleParcelSubmit);
parcelForm.addEventListener("input", clearInputError);
studentForm.addEventListener("submit", handleStudentSearch);
studentSearch.addEventListener("input", clearInputError);
studentStatus.addEventListener("change", renderStudentResults);
staffSearch.addEventListener("input", applyStaffFilters);
staffStatus.addEventListener("change", applyStaffFilters);
parcelList.addEventListener("click", handleParcelAction);
parcelList.addEventListener("submit", handlePickupSubmit);
parcelList.addEventListener("input", clearInputError);
document.getElementById("staff-view-button").addEventListener("click", () => switchView(false));
document.getElementById("student-view-button").addEventListener("click", () => switchView(true));
document.getElementById("clear-filters-button").addEventListener("click", function () {
  staffSearch.value = "";
  staffStatus.value = "all";
  applyStaffFilters();
  staffSearch.focus();
});
initializeBoard();
setInterval(checkOverdueParcels, 60000);
