<?php
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
require dirname(__DIR__) . '/app/bootstrap.php';
require dirname(__DIR__) . '/app/parcels.php';

$root = dirname(__DIR__);
$file = getenv('PARCEL_DATABASE') ?: $root . '/storage/parcels.sqlite';
if (is_file($file)) {
    if (!in_array('--reset', $argv, true)) {
        echo "Database already exists; your records were kept. Use --reset only to discard them.\n";
        exit;
    }
    unlink($file);
}
if (!is_dir(dirname($file))) {
    mkdir(dirname($file), 0770, true);
}
$db = database(true);
$db->exec(file_get_contents(__DIR__ . '/schema.sql'));
$staffPassword = bin2hex(random_bytes(6));
$studentPassword = bin2hex(random_bytes(6));
$students = [
    '2024-001' => 'Ayesha Khan', '2024-002' => 'Hamza Ali', '2024-003' => 'Sara Ahmed',
    '2024-004' => 'Bilal Hassan', '2024-005' => 'Zainab Malik', '2024-006' => 'Omar Farooq',
    '2024-008' => 'Noor Fatima', '2024-099' => 'Demo Student',
];
$db->beginTransaction();
$insertUser = $db->prepare('INSERT INTO users (username, display_name, password_hash, role, student_id) VALUES (?, ?, ?, ?, ?)');
$insertUser->execute(['staff', 'Mailroom staff', password_hash($staffPassword, PASSWORD_DEFAULT), 'staff', null]);
$staffId = (int) $db->lastInsertId();
$studentHash = password_hash($studentPassword, PASSWORD_DEFAULT);
foreach ($students as $studentId => $name) {
    $insertUser->execute([$studentId, $name, $studentHash, 'student', $studentId]);
}
// Original fictional deliveries, with dates anchored once when the database is seeded.
$samples = [
    ['2024-001', 'TCS', 'TCS104826', 'Small envelope.', 'arrived', 0.1, 0, 0],
    ['2024-002', 'Leopards', 'LP304812', '', 'notified', 1, 0.9, 0],
    ['2024-003', 'M&P', 'MP208193', 'Handle with care.', 'unclaimed', 8, 7.9, 0],
    ['2024-004', 'Pakistan Post', 'PP510274', '', 'collected', 3, 2.9, 2],
    ['2024-005', 'TCS', 'TCS760392', 'Returned after no collection.', 'returned', 12, 11.9, 3],
    ['2024-006', 'M&P', 'MP610283', 'Book parcel.', 'arrived', 0.2, 0, 0],
    ['2024-001', 'Leopards', 'LP904183', 'Second delivery.', 'notified', 2, 1.9, 0],
    ['2024-008', 'Pakistan Post', 'PP840217', '', 'unclaimed', 9, 8.9, 0],
];
$insertParcel = $db->prepare('INSERT INTO parcels (recipient, student_id, courier, tracking, note, pickup_code, status, arrived_at, notified_at, collected_at, returned_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
$now = time();
foreach ($samples as [$studentId, $courier, $tracking, $note, $status, $age, $notifiedAge, $finalAge]) {
    $arrived = $now - (int) ($age * 86400);
    $notified = $notifiedAge ? $now - (int) ($notifiedAge * 86400) : null;
    $final = $finalAge ? $now - (int) ($finalAge * 86400) : null;
    $insertParcel->execute([$students[$studentId], $studentId, $courier, $tracking, $note, generate_code($db), $status, $arrived, $notified, $status === 'collected' ? $final : null, $status === 'returned' ? $final : null, $staffId]);
    $id = (int) $db->lastInsertId();
    add_activity($db, $id, 'Parcel logged.', $staffId, $arrived);
    if ($notified) {
        add_activity($db, $id, 'Recipient marked as notified.', $staffId, $notified);
    }
    if (in_array($status, ['unclaimed', 'returned'], true)) {
        add_activity($db, $id, 'Parcel flagged as unclaimed.', null, $arrived + 7 * 86400);
    }
    if ($final) {
        add_activity($db, $id, $status === 'collected' ? 'Pickup code verified; parcel collected.' : 'Parcel returned to sender.', $staffId, $final);
    }
}
$db->commit();
$credentials = "Local demo accounts\n\nStaff username: staff\nStaff password: $staffPassword\n\nStudent usernames: " . implode(', ', array_keys($students)) . "\nStudent password: $studentPassword\n\nThese random passwords belong only to this local fictional dataset. Keep this file out of Git.\n";
$credentialsFile = dirname($file) . '/demo-accounts.txt';
file_put_contents($credentialsFile, $credentials);
@chmod($file, 0600);
@chmod($credentialsFile, 0600);
echo "Created eight fictional parcels and nine accounts.\nPasswords are in $credentialsFile\n";