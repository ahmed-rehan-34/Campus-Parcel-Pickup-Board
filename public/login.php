<?php
require dirname(__DIR__) . '/app/bootstrap.php';
require dirname(__DIR__) . '/app/auth.php';
$error = '';
$username = '';
$ready = true;
try {
    if (current_user()) {
        header('Location: index.php');
        exit;
    }
    database();
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $username = is_string($_POST['username'] ?? null) ? trim($_POST['username']) : '';
        $password = is_string($_POST['password'] ?? null) ? $_POST['password'] : '';
        $csrf = is_string($_POST['csrf'] ?? null) ? $_POST['csrf'] : '';
        if (!valid_csrf($csrf)) {
            $error = 'This form has expired. Reload the page and try again.';
            http_response_code(403);
        } else {
            $error = sign_in($username, $password);
            if ($error === '') {
                header('Location: index.php', true, 303);
                exit;
            }
            http_response_code(422);
        }
    }
} catch (Throwable $exception) {
    $ready = false;
    $error = 'The database is not ready. Follow the setup steps in the README, then reload this page.';
    http_response_code(503);
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Sign in | Campus Mailroom</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>
  <header class="app-header"><div class="header-content"><div><p class="brand">Campus Mailroom</p><h1>Parcel pickup board</h1></div></div></header>
  <main id="main-content" class="login-layout">
    <section class="panel" aria-labelledby="login-heading">
      <h2 id="login-heading">Sign in</h2>
      <p>Staff manage arrivals and pickups. Students check their own deliveries.</p>
      <?php if ($error !== ''): ?><p class="error" role="alert"><?= escape($error) ?></p><?php endif; ?>
      <?php if ($ready): ?>
      <form method="post" action="login.php">
        <input type="hidden" name="csrf" value="<?= escape($_SESSION['csrf']) ?>">
        <p class="field"><label for="username">Username or student ID</label><input id="username" name="username" value="<?= escape($username) ?>" maxlength="80" autocomplete="username" required></p>
        <p class="field"><label for="password">Password</label><input type="password" id="password" name="password" maxlength="200" autocomplete="current-password" required></p>
        <button class="button primary" type="submit">Sign in</button>
      </form>
      <?php endif; ?>
    </section>
  </main>
  <footer class="app-footer"><p>Campus Mailroom <span>Parcel pickup board</span></p></footer>
</body>
</html>