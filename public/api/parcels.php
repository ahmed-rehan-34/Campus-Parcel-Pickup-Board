<?php
require dirname(__DIR__, 2) . '/app/bootstrap.php';
require dirname(__DIR__, 2) . '/app/parcels.php';
try {
    $method = $_SERVER['REQUEST_METHOD'];
    if (!in_array($method, ['GET', 'POST'], true)) {
        header('Allow: GET, POST');
        fail('This request method is not supported.', 405);
    }
    $user = require_user($method === 'POST');
    $db = database();
    if ($method === 'POST') {
        require_csrf();
        $data = request_data();
        $result = change_parcel($db, $data, $user);
        json_response(['ok' => true] + $result, $data['action'] === 'create' ? 201 : 200);
    }
    // Reconcile time-based statuses when the board is read, even after a long closure.
    $db->beginTransaction();
    update_overdue($db);
    $db->commit();
    json_response(['ok' => true, 'parcels' => list_parcels($db, $user)]);
} catch (Throwable $error) {
    if (isset($db) && $db->inTransaction()) {
        $db->rollBack();
    }
    error_log('Parcel request failed: ' . get_class($error));
    fail('The parcel request could not be completed. Please try again.', 500);
}