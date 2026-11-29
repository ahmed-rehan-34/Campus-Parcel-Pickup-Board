PRAGMA foreign_keys = ON;

CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('staff', 'student')),
    student_id TEXT UNIQUE,
    login_failures INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER NOT NULL DEFAULT 0,
    CHECK ((role = 'student' AND student_id IS NOT NULL) OR (role = 'staff' AND student_id IS NULL))
);

CREATE TABLE parcels (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipient TEXT NOT NULL CHECK (length(recipient) BETWEEN 1 AND 80),
    student_id TEXT NOT NULL REFERENCES users(student_id),
    courier TEXT NOT NULL CHECK (length(courier) BETWEEN 1 AND 60),
    tracking TEXT NOT NULL UNIQUE COLLATE NOCASE,
    note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 200),
    pickup_code TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'arrived' CHECK (status IN ('arrived', 'notified', 'collected', 'unclaimed', 'returned')),
    arrived_at INTEGER NOT NULL,
    notified_at INTEGER,
    collected_at INTEGER,
    returned_at INTEGER,
    created_by INTEGER NOT NULL REFERENCES users(id),
    pickup_failures INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX parcels_recipient ON parcels(student_id);

CREATE TABLE activity (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    parcel_id INTEGER REFERENCES parcels(id) ON DELETE SET NULL,
    parcel_label TEXT NOT NULL,
    actor_id INTEGER REFERENCES users(id),
    description TEXT NOT NULL,
    created_at INTEGER NOT NULL
);