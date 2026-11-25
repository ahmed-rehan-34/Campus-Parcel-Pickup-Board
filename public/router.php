<?php
// Router for PHP's local development server; expose only real public files.
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
if ($path === '/favicon.ico') {
    http_response_code(204);
    return true;
}
$file = realpath(__DIR__ . ($path === '/' ? '/index.php' : $path));
if ($file === false || !str_starts_with($file, __DIR__ . DIRECTORY_SEPARATOR) || !is_file($file) || preg_match('~(^|/)\.~', $path)) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Page not found.';
    return true;
}
return false;
