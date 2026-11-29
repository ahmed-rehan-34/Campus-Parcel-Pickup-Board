CREATE TABLE IF NOT EXISTS users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(80) NOT NULL UNIQUE,
    display_name VARCHAR(80) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(10) NOT NULL CHECK (role IN ('staff', 'student')),
    student_id CHAR(8) COLLATE utf8mb4_bin UNIQUE,
    login_failures INT NOT NULL DEFAULT 0,
    locked_until BIGINT NOT NULL DEFAULT 0,
    CHECK ((role = 'student' AND student_id IS NOT NULL) OR (role = 'staff' AND student_id IS NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS parcels (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    recipient VARCHAR(80) NOT NULL,
    student_id CHAR(8) COLLATE utf8mb4_bin NOT NULL,
    courier VARCHAR(60) NOT NULL,
    tracking VARCHAR(40) NOT NULL UNIQUE,
    note VARCHAR(200) NOT NULL DEFAULT '',
    pickup_code CHAR(6) COLLATE utf8mb4_bin NOT NULL UNIQUE,
    status VARCHAR(10) NOT NULL DEFAULT 'arrived' CHECK (status IN ('arrived', 'notified', 'collected', 'unclaimed', 'returned')),
    arrived_at BIGINT NOT NULL,
    notified_at BIGINT,
    collected_at BIGINT,
    returned_at BIGINT,
    created_by BIGINT NOT NULL,
    pickup_failures INT NOT NULL DEFAULT 0,
    locked_until BIGINT NOT NULL DEFAULT 0,
    FOREIGN KEY (student_id) REFERENCES users(student_id),
    FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    parcel_id BIGINT,
    parcel_label VARCHAR(32) NOT NULL,
    actor_id BIGINT,
    description VARCHAR(255) NOT NULL,
    created_at BIGINT NOT NULL,
    FOREIGN KEY (parcel_id) REFERENCES parcels(id) ON DELETE SET NULL,
    FOREIGN KEY (actor_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
    id CHAR(64) COLLATE utf8mb4_bin PRIMARY KEY,
    data BLOB NOT NULL,
    expires_at BIGINT NOT NULL,
    INDEX sessions_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
