<?php
require dirname(__DIR__) . '/app/bootstrap.php';
try {
    $user = current_user();
} catch (Throwable $error) {
    header('Location: login.php');
    exit;
}
if (!$user) {
    header('Location: login.php');
    exit;
}
$isStudent = $user['role'] === 'student';
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="A campus mailroom board for parcel arrivals and pickups.">
  <title>Campus Parcel Pickup Board</title>
  <link rel="stylesheet" href="style.css">
  <meta name="csrf-token" content="<?= escape($_SESSION['csrf']) ?>">
  <script src="app.js" defer></script>
</head>
<body data-role="<?= escape($user['role']) ?>">
  <a class="skip-link" href="#main-content">Skip to main content</a>

  <header class="app-header">
    <div class="header-content">
      <div>
        <p class="brand">Campus Mailroom</p>
        <h1>Parcel pickup board</h1>
      </div>
      <div class="account-controls">
        <p><?= escape($user['display_name']) ?><span><?= $isStudent ? escape($user['student_id']) : 'Staff account' ?></span></p>
        <form method="post" action="logout.php">
          <input type="hidden" name="csrf" value="<?= escape($_SESSION['csrf']) ?>">
          <button type="submit" class="button">Sign out</button>
        </form>
      </div>
    </div>
  </header>

  <main id="main-content">
    <noscript>This board needs JavaScript to display parcels and process pickups. Enable JavaScript and reload the page.</noscript>
    <p id="session-expired" class="error" role="alert" hidden>Your session has ended. <a href="login.php">Sign in again</a>.</p>

    <section id="staff-view" aria-labelledby="staff-heading" <?= $isStudent ? 'hidden' : '' ?>>
      <div class="staff-layout">
        <div class="staff-entry">
          <div class="section-intro">
            <h2 id="staff-heading" tabindex="-1">Staff view</h2>
            <p>Log arrivals and manage parcel collections.</p>
          </div>
          <section class="panel" aria-labelledby="log-heading">
            <datalist id="student-ids">
              <?php if (!$isStudent): foreach (database()->query("SELECT student_id, display_name FROM users WHERE role = 'student' ORDER BY student_id") as $student): ?>
              <option value="<?= escape($student['student_id']) ?>" data-name="<?= escape($student['display_name']) ?>"><?= escape($student['display_name']) ?></option>
              <?php endforeach; endif; ?>
            </datalist>
            <h3 id="log-heading">Log a parcel</h3>
            <p>Fields marked * are required.</p>

            <form id="parcel-form" action="api/parcels.php" method="post">
              <fieldset>
                <legend class="visually-hidden">Parcel details</legend>

                <p class="field">
                  <label for="recipient-name">Recipient name *</label>
                  <input type="text" id="recipient-name" name="recipient" maxlength="80" required>
                </p>

                <p class="field">
                  <label for="student-id">Student ID *</label>
                  <input type="text" id="student-id" name="studentId" list="student-ids" pattern="[0-9]{4}-[0-9]{3}" aria-describedby="student-id-help" required>
                  <small id="student-id-help">Use a listed ID, e.g. 2024-001.</small>
                </p>

                <p class="field">
                  <label for="courier">Courier *</label>
                  <input type="text" id="courier" name="courier" maxlength="60" required>
                </p>

                <p class="field">
                  <label for="tracking-number">Tracking number *</label>
                  <input type="text" id="tracking-number" name="tracking" minlength="3" pattern="[A-Za-z0-9\-]{3,40}" aria-describedby="tracking-help" required>
                  <small id="tracking-help">Use 3–40 letters, digits or hyphens.</small>
                </p>

                <p class="field">
                  <label for="parcel-note">Note (optional)</label>
                  <textarea id="parcel-note" name="note" rows="2" maxlength="200" aria-describedby="note-help"></textarea>
                  <small id="note-help">Up to 200 characters. Visible to staff only.</small>
                </p>
              </fieldset>

              <button type="submit" id="parcel-submit" class="button primary">Log parcel</button>
              <button type="button" id="cancel-edit" class="button quiet" hidden>Cancel editing</button>
              <p id="parcel-form-message" role="status"></p>
            </form>
          </section>

        </div>

        <section class="board" aria-labelledby="register-heading">
          <div class="section-heading">
            <h3 id="register-heading" tabindex="-1">Parcel register</h3>
            <p id="staff-result-count" role="status"></p>
          </div>

          <div class="toolbar">
            <p class="field">
              <label for="staff-search">Search name or student ID</label>
              <input type="search" id="staff-search" name="staffSearch">
            </p>

            <p class="field">
              <label for="staff-status">Status</label>
              <select id="staff-status" name="staffStatus">
                <option value="all">All statuses</option>
                <option value="arrived">Arrived</option>
                <option value="notified">Notified</option>
                <option value="collected">Collected</option>
                <option value="unclaimed">Unclaimed</option>
                <option value="returned">Returned</option>
              </select>
            </p>

            <button type="button" id="clear-filters-button" class="button quiet">Clear filters</button>
            <button type="button" id="refresh-parcels-button" class="button">Refresh</button>
          </div>

          <p id="staff-message" role="status"></p>

          <div id="staff-empty-state" hidden>
            <p>No parcels match these filters.</p>
          </div>

          <ul id="parcel-list" class="register"></ul>
        </section>
      </div>

      <section class="activity" aria-labelledby="activity-heading">
        <h3 id="activity-heading">Recent activity</h3>
        <p id="activity-message" role="status"></p>
        <ul id="activity-list"></ul>
      </section>
    </section>

    <section id="student-view" aria-labelledby="student-heading" <?= $isStudent ? '' : 'hidden' ?>>
      <div class="section-intro">
        <h2 id="student-heading" tabindex="-1">Student view</h2>
        <p>Check your delivery before heading to the mailroom.</p>
      </div>

      <section class="student-lookup" aria-labelledby="lookup-heading">
        <h3 id="lookup-heading">Find your parcel</h3>
        <p id="lookup-help">Search within your own deliveries. Leave the search empty to show all your parcels.</p>
        <form id="student-search-form" action="#lookup-heading" method="get">
          <p class="field">
            <label for="student-search">Name or student ID</label>
            <input type="search" id="student-search" name="studentSearch" aria-describedby="lookup-help">
          </p>
          <button type="submit" class="button primary">Find parcels</button>
          <p id="student-search-message" role="status"></p>
        </form>
      </section>

      <section id="student-results" aria-labelledby="student-results-heading" hidden>
        <div class="section-heading">
          <h3 id="student-results-heading">Your parcels</h3>
          <p id="student-result-count" role="status"></p>
        </div>
        <p class="field">
          <label for="student-status">Status</label>
          <select id="student-status" name="studentStatus">
            <option value="all">All statuses</option>
            <option value="arrived">Arrived</option>
            <option value="notified">Notified</option>
            <option value="collected">Collected</option>
            <option value="unclaimed">Unclaimed</option>
            <option value="returned">Returned</option>
          </select>
        </p>
        <p id="student-empty-state" hidden>No parcels match this search.</p>
        <button type="button" id="student-refresh" class="button" hidden>Try again</button>

        <ul id="student-parcel-list" class="register"></ul>
      </section>
    </section>
  </main>

  <template id="parcel-template">
    <li class="parcel">
      <div class="parcel-heading">
        <h4 tabindex="-1"><span class="parcel-id"></span> <span class="recipient-name"></span></h4>
        <span class="badge"></span>
      </div>
      <dl class="parcel-details"></dl>
      <div class="parcel-actions"></div>
    </li>
  </template>

  <template id="pickup-template">
    <form class="pickup-form" novalidate>
      <fieldset>
        <legend></legend>
        <p class="field">
          <label>Pickup code</label>
          <input type="text" name="pickupCode" pattern="[A-Za-z0-9]{6}" minlength="6" required>
          <small>Enter the six-letter/digit code shown by the student.</small>
        </p>
        <button type="submit" class="button primary">Confirm pickup</button>
        <button type="button" class="button quiet" data-action="cancel-pickup">Cancel</button>
        <p class="pickup-message" role="status"></p>
      </fieldset>
    </form>
  </template>

  <footer class="app-footer">
    <p>Campus Mailroom <span>Demonstration with fictional records</span></p>
  </footer>
</body>
</html>
