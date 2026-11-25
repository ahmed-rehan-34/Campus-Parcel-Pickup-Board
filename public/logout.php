<?php
require dirname(__DIR__) . '/app/bootstrap.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    http_response_code(405);
    exit('Use the Sign out button to end your session.');
}
$token = is_string($_POST['csrf'] ?? null) ? $_POST['csrf'] : '';
if (!valid_csrf($token)) {
    http_response_code(403);
    exit('This request could not be verified. Reload the board and try again.');
}
$_SESSION = [];
setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => '/', 'httponly' => true, 'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off', 'samesite' => 'Lax']);
session_destroy();
header('Location: login.php', true, 303);