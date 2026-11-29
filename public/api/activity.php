<?php
require dirname(__DIR__, 2) . '/app/bootstrap.php';
try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        header('Allow: GET');
        fail('Use GET to read activity.', 405);
    }
    require_user(true);
    $rows = database()->query('SELECT parcel_label, description, created_at FROM activity ORDER BY created_at DESC, id DESC LIMIT 100')->fetchAll();
    $events = [];
    foreach ($rows as $row) {
        $events[] = ['parcelId' => $row['parcel_label'], 'description' => $row['description'], 'timestamp' => (int) $row['created_at'] * 1000];
    }
    json_response(['ok' => true, 'events' => $events]);
} catch (Throwable $error) {
    error_log('Activity request failed: ' . get_class($error));
    fail('Activity could not be loaded. Try again.', 500);
}