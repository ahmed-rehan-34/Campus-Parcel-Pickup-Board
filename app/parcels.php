<?php
function parcel_label(int $id): string
{
    return 'P-' . str_pad((string) $id, 3, '0', STR_PAD_LEFT);
}

function add_activity(PDO $db, int $id, string $message, ?int $actor, ?int $timestamp = null): void
{
    $statement = $db->prepare('INSERT INTO activity (parcel_id, parcel_label, actor_id, description, created_at) VALUES (?, ?, ?, ?, ?)');
    $statement->execute([$id, parcel_label($id), $actor, $message, $timestamp ?? time()]);
}

function generate_code(PDO $db): string
{
    $characters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $check = $db->prepare('SELECT id FROM parcels WHERE pickup_code = ?');
    for ($attempt = 0; $attempt < 100; $attempt++) {
        $code = '';
        for ($index = 0; $index < 6; $index++) {
            $code .= $characters[random_int(0, strlen($characters) - 1)];
        }
        $check->execute([$code]);
        if (!$check->fetch()) {
            return $code;
        }
    }
    throw new RuntimeException('Could not generate a pickup code.');
}

function update_overdue(PDO $db): void
{
    $statement = $db->prepare("SELECT id FROM parcels WHERE status IN ('arrived', 'notified') AND arrived_at <= ?");
    $statement->execute([time() - 7 * 86400]);
    $update = $db->prepare("UPDATE parcels SET status = 'unclaimed' WHERE id = ? AND status IN ('arrived', 'notified')");
    foreach ($statement->fetchAll() as $parcel) {
        $update->execute([$parcel['id']]);
        if ($update->rowCount() === 1) {
            add_activity($db, (int) $parcel['id'], 'Parcel flagged as unclaimed.', null);
        }
    }
}

function parcel_values(array $data, PDO $db, int $except = 0): array
{
    $errors = [];
    $values = [];
    $limits = ['recipient' => 80, 'studentId' => 8, 'courier' => 60, 'tracking' => 40, 'note' => 200];
    foreach ($limits as $field => $limit) {
        $value = $data[$field] ?? '';
        if (!is_string($value)) {
            $errors[$field] = 'Enter a text value.';
            $value = '';
        }
        $value = trim($value);
        $values[$field] = $value;
        if ($field !== 'note' && $value === '') {
            $errors[$field] = 'This field is required.';
        } elseif (preg_match_all('/./us', $value) > $limit) {
            $errors[$field] = 'Use at most ' . $limit . ' characters.';
        }
    }
    if (!preg_match('/^[0-9]{4}-[0-9]{3}$/D', $values['studentId'])) {
        $errors['studentId'] = 'Use a full student ID, for example 2024-001.';
    } else {
        $student = $db->prepare("SELECT id FROM users WHERE role = 'student' AND student_id = ?");
        $student->execute([$values['studentId']]);
        if (!$student->fetch()) {
            $errors['studentId'] = 'This student ID has no account. Use one of the listed demo students.';
        }
    }
    if (!preg_match('/^[A-Za-z0-9-]{3,40}$/D', $values['tracking'])) {
        $errors['tracking'] = 'Use 3-40 letters, digits or hyphens.';
    } else {
        $duplicate = $db->prepare('SELECT id FROM parcels WHERE tracking = ? COLLATE NOCASE AND id != ?');
        $duplicate->execute([$values['tracking'], $except]);
        if ($duplicate->fetch()) {
            $errors['tracking'] = 'This tracking number is already logged.';
        }
    }
    if ($errors) {
        $db->rollBack();
        fail('Check the highlighted fields.', 422, $errors);
    }
    return $values;
}

function parcel_output(array $row, bool $staff): array
{
    $parcel = [
        'id' => parcel_label((int) $row['id']), 'recipient' => $row['recipient'],
        'studentId' => $row['student_id'], 'courier' => $row['courier'],
        'tracking' => $row['tracking'], 'status' => $row['status'],
        'arrivedAt' => (int) $row['arrived_at'] * 1000,
        'notifiedAt' => (int) $row['notified_at'] * 1000,
        'collectedAt' => (int) $row['collected_at'] * 1000,
        'returnedAt' => (int) $row['returned_at'] * 1000,
    ];
    if ($staff) {
        $parcel['note'] = $row['note'];
    } elseif (in_array($row['status'], ['notified', 'unclaimed'], true)) {
        $parcel['code'] = $row['pickup_code'];
    }
    return $parcel;
}

function list_parcels(PDO $db, array $user): array
{
    $query = $_GET['q'] ?? '';
    $status = $_GET['status'] ?? 'all';
    if (!is_string($query) || strlen($query) > 200 || !is_string($status)) {
        fail('Use a shorter search value.', 422);
    }
    if (!in_array($status, ['all', 'arrived', 'notified', 'collected', 'unclaimed', 'returned'], true)) {
        fail('Choose a valid status.', 422);
    }
    $conditions = ['1 = 1'];
    $parameters = [];
    if ($user['role'] === 'student') {
        $conditions[] = 'student_id = ?';
        $parameters[] = $user['student_id'];
    }
    $query = trim($query);
    if ($query !== '') {
        $conditions[] = $user['role'] === 'staff' ? '(recipient LIKE ? OR student_id LIKE ?)' : '(recipient LIKE ? OR student_id = ?)';
        $parameters[] = '%' . $query . '%';
        $parameters[] = $user['role'] === 'staff' ? '%' . $query . '%' : $query;
    }
    if ($status !== 'all') {
        $conditions[] = 'status = ?';
        $parameters[] = $status;
    }
    $statement = $db->prepare('SELECT * FROM parcels WHERE ' . implode(' AND ', $conditions) . ' ORDER BY arrived_at DESC, id DESC');
    $statement->execute($parameters);
    $parcels = [];
    foreach ($statement->fetchAll() as $row) {
        $parcels[] = parcel_output($row, $user['role'] === 'staff');
    }
    return $parcels;
}

function change_parcel(PDO $db, array $data, array $user): array
{
    $action = $data['action'] ?? '';
    if (!is_string($action) || !in_array($action, ['create', 'edit', 'delete', 'notify', 'collect', 'return'], true)) {
        fail('This action is not supported.', 400);
    }
    $db->beginTransaction();
    update_overdue($db);
    if ($action === 'create') {
        $values = parcel_values($data, $db);
        $statement = $db->prepare('INSERT INTO parcels (recipient, student_id, courier, tracking, note, pickup_code, arrived_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        $statement->execute([$values['recipient'], $values['studentId'], $values['courier'], $values['tracking'], $values['note'], generate_code($db), time(), $user['id']]);
        $id = (int) $db->lastInsertId();
        add_activity($db, $id, 'Parcel logged.', (int) $user['id']);
        $db->commit();
        return ['id' => parcel_label($id), 'message' => 'Parcel ' . parcel_label($id) . ' logged.'];
    }
    if (!is_string($data['id'] ?? null) || !preg_match('/^P-([0-9]{3,})$/D', $data['id'], $matches) || (int) $matches[1] < 1) {
        $db->rollBack();
        fail('Choose a valid parcel.', 422);
    }
    $id = (int) $matches[1];
    $statement = $db->prepare('SELECT * FROM parcels WHERE id = ?');
    $statement->execute([$id]);
    $parcel = $statement->fetch();
    if (!$parcel) {
        $db->rollBack();
        fail('This parcel no longer exists. Refresh the register.', 404);
    }
    $messages = ['edit' => 'Parcel details updated.', 'delete' => 'Mistaken arrival deleted.', 'notify' => 'Recipient marked as notified.', 'collect' => 'Pickup code verified; parcel collected.', 'return' => 'Parcel returned to sender.'];
    $allowed = match ($action) {
        'edit', 'delete', 'notify' => $parcel['status'] === 'arrived',
        'collect' => in_array($parcel['status'], ['notified', 'unclaimed'], true),
        'return' => $parcel['status'] === 'unclaimed',
    };
    if (!$allowed) {
        $db->rollBack();
        fail('This action is no longer available for this parcel. Refresh the register.', 409);
    }
    if ($action === 'edit') {
        $values = parcel_values($data, $db, $id);
        $statement = $db->prepare('UPDATE parcels SET recipient = ?, student_id = ?, courier = ?, tracking = ?, note = ? WHERE id = ?');
        $statement->execute([$values['recipient'], $values['studentId'], $values['courier'], $values['tracking'], $values['note'], $id]);
    } elseif ($action === 'delete') {
        add_activity($db, $id, $messages[$action], (int) $user['id']);
        $statement = $db->prepare('DELETE FROM parcels WHERE id = ?');
        $statement->execute([$id]);
    } elseif ($action === 'collect') {
        verify_pickup($db, $parcel, $data, $user);
    } else {
        $sql = $action === 'notify'
            ? "UPDATE parcels SET status = 'notified', notified_at = ? WHERE id = ?"
            : "UPDATE parcels SET status = 'returned', returned_at = ? WHERE id = ?";
        $statement = $db->prepare($sql);
        $statement->execute([time(), $id]);
    }
    if ($action !== 'delete') {
        add_activity($db, $id, $messages[$action], (int) $user['id']);
    }
    $db->commit();
    return ['id' => parcel_label($id), 'message' => parcel_label($id) . ': ' . $messages[$action]];
}

function verify_pickup(PDO $db, array $parcel, array $data, array $user): void
{
    $code = $data['code'] ?? '';
    if (!is_string($code) || !preg_match('/^[A-Za-z0-9]{6}$/D', trim($code))) {
        $db->rollBack();
        fail('Enter the six-letter/digit pickup code.', 422, ['pickupCode' => 'Enter a six-character code.']);
    }
    if ((int) $parcel['locked_until'] > time()) {
        $db->rollBack();
        fail('Too many incorrect codes. Wait one minute before trying again.', 429);
    }
    if (!hash_equals($parcel['pickup_code'], strtoupper(trim($code)))) {
        $attempts = (int) $parcel['locked_until'] > 0 ? 1 : (int) $parcel['pickup_failures'] + 1;
        $statement = $db->prepare('UPDATE parcels SET pickup_failures = ?, locked_until = ? WHERE id = ?');
        $statement->execute([$attempts, $attempts >= 5 ? time() + 60 : 0, $parcel['id']]);
        add_activity($db, (int) $parcel['id'], 'Pickup code check failed.', (int) $user['id']);
        $db->commit();
        fail($attempts >= 5 ? 'Too many incorrect codes. Wait one minute before trying again.' : 'Incorrect code. Check the code and try again.', $attempts >= 5 ? 429 : 422);
    }
    $statement = $db->prepare("UPDATE parcels SET status = 'collected', collected_at = ?, pickup_failures = 0, locked_until = 0 WHERE id = ?");
    $statement->execute([time(), $parcel['id']]);
}