<?php
// Shared database, session and request helpers.
function database(bool $create = false): PDO
{
    static $connection;
    if ($connection instanceof PDO) {
        return $connection;
    }
    $file = getenv('PARCEL_DATABASE') ?: dirname(__DIR__) . '/storage/parcels.sqlite';
    if (!$create && !is_file($file)) {
        throw new RuntimeException('Run the database seed script before opening the app.');
    }
    $connection = new PDO('sqlite:' . $file, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $connection->exec('PRAGMA foreign_keys = ON');
    $connection->exec('PRAGMA busy_timeout = 3000');
    return $connection;
}

function escape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function json_response(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}

function fail(string $message, int $status = 400, array $fields = []): never
{
    json_response(['ok' => false, 'message' => $message, 'fields' => (object) $fields], $status);
}

function current_user(): array
{
    if (empty($_SESSION['user_id'])) {
        return [];
    }
    if (time() - ($_SESSION['last_seen'] ?? 0) > 1800) {
        unset($_SESSION['user_id']);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        return [];
    }
    $_SESSION['last_seen'] = time();
    $statement = database()->prepare('SELECT id, username, display_name, role, student_id FROM users WHERE id = ?');
    $statement->execute([$_SESSION['user_id']]);
    return $statement->fetch() ?: [];
}

function require_user(bool $staff = false): array
{
    $user = current_user();
    if (!$user) {
        fail('Your session has ended. Sign in again.', 401);
    }
    if ($staff && $user['role'] !== 'staff') {
        fail('Only mailroom staff can change parcel records.', 403);
    }
    return $user;
}

function valid_csrf(string $token): bool
{
    return $token !== '' && hash_equals($_SESSION['csrf'], $token);
}

function require_csrf(): void
{
    if (!valid_csrf($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) {
        fail('This request could not be verified. Reload the page and try again.', 403);
    }
}

function request_data(): array
{
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 16384) {
        fail('The submitted data is too large.', 413);
    }
    if (strtolower(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]) !== 'application/json') {
        fail('Send the request as JSON.', 415);
    }
    try {
        $data = json_decode(file_get_contents('php://input'), false, 32, JSON_THROW_ON_ERROR);
    } catch (JsonException $error) {
        fail('The submitted JSON could not be read.', 400);
    }
    if (!$data instanceof stdClass) {
        fail('Submit a JSON object.', 400);
    }
    return get_object_vars($data);
}

if (PHP_SAPI !== 'cli') {
    ini_set('session.use_strict_mode', '1');
    session_name('parcel_session');
    session_set_cookie_params([
        'httponly' => true,
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'samesite' => 'Lax',
        'path' => '/',
    ]);
    session_start();
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: same-origin');
    header("Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
}