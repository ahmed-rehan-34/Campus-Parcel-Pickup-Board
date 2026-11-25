<?php
function sign_in(string $username, string $password): string
{
    if (strlen($username) > 80 || strlen($password) > 200 || $username === '' || $password === '') {
        return 'Enter your username and password.';
    }
    if (($_SESSION['login_wait_until'] ?? 0) > time()) {
        return 'Too many attempts. Wait one minute before trying again.';
    }
    $db = database();
    $statement = $db->prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE');
    $statement->execute([$username]);
    $user = $statement->fetch();
    if ($user && (int) $user['locked_until'] > time()) {
        return 'Too many attempts. Wait one minute before trying again.';
    }
    if (!$user || !password_verify($password, $user['password_hash'])) {
        $_SESSION['login_failures'] = ($_SESSION['login_failures'] ?? 0) + 1;
        if ($_SESSION['login_failures'] >= 5) {
            $_SESSION['login_wait_until'] = time() + 60;
            $_SESSION['login_failures'] = 0;
        }
        if ($user) {
            $failures = (int) $user['locked_until'] > 0 ? 1 : (int) $user['login_failures'] + 1;
            $statement = $db->prepare('UPDATE users SET login_failures = ?, locked_until = ? WHERE id = ?');
            $statement->execute([$failures, $failures >= 5 ? time() + 60 : 0, $user['id']]);
        }
        return 'The username or password is incorrect.';
    }
    $statement = $db->prepare('UPDATE users SET login_failures = 0, locked_until = 0 WHERE id = ?');
    $statement->execute([$user['id']]);
    session_regenerate_id(true);
    $_SESSION = ['user_id' => (int) $user['id'], 'last_seen' => time(), 'csrf' => bin2hex(random_bytes(32))];
    return '';
}