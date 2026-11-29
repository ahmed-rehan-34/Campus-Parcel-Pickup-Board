<?php
// Vercel entry point: expose only the existing pages and public assets.
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');
$public = dirname(__DIR__) . '/public';
$pages = [
    '/' => 'index.php',
    '/index.php' => 'index.php',
    '/login.php' => 'login.php',
    '/logout.php' => 'logout.php',
    '/api/parcels.php' => 'api/parcels.php',
    '/api/activity.php' => 'api/activity.php',
];
if (isset($pages[$path])) {
    require $public . '/' . $pages[$path];
    return;
}
if ($path === '/favicon.ico') {
    http_response_code(204);
    return;
}
if (preg_match('~^/(?:style\.css|app\.js|fonts/[A-Za-z0-9._-]+\.(?:woff2|txt|md))$~D', $path)) {
    $file = $public . $path;
    if (is_file($file)) {
        $types = ['css' => 'text/css', 'js' => 'text/javascript', 'woff2' => 'font/woff2', 'txt' => 'text/plain', 'md' => 'text/plain'];
        header('Content-Type: ' . $types[pathinfo($file, PATHINFO_EXTENSION)]);
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: public, max-age=3600');
        readfile($file);
        return;
    }
}
http_response_code(404);
header('Content-Type: text/plain; charset=utf-8');
echo 'Page not found.';
