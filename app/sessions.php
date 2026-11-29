<?php
// Vercel instances share database sessions instead of temporary session files.
class DatabaseSessions implements SessionHandlerInterface, SessionUpdateTimestampHandlerInterface
{
    private string $readId = '';
    private bool $existing = false;

    public function __construct(private PDO $db)
    {
    }

    public function open(string $path, string $name): bool
    {
        return true;
    }

    public function close(): bool
    {
        return true;
    }

    public function read(string $id): string|false
    {
        $statement = $this->db->prepare('SELECT data FROM sessions WHERE id = ? AND expires_at > ?');
        $statement->execute([hash('sha256', $id), time()]);
        $data = $statement->fetchColumn();
        $this->readId = $id;
        $this->existing = $data !== false;
        return $data === false ? '' : $data;
    }

    public function write(string $id, string $data): bool
    {
        if ($id === $this->readId && $this->existing) {
            // A stale request must not recreate a session deleted by logout.
            $statement = $this->db->prepare('UPDATE sessions SET data = ?, expires_at = ? WHERE id = ?');
            return $statement->execute([$data, time() + 1800, hash('sha256', $id)]);
        }
        $statement = $this->db->prepare('INSERT INTO sessions (id, data, expires_at) VALUES (?, ?, ?)');
        $saved = $statement->execute([hash('sha256', $id), $data, time() + 1800]);
        $this->readId = $id;
        $this->existing = true;
        return $saved;
    }

    public function destroy(string $id): bool
    {
        $statement = $this->db->prepare('DELETE FROM sessions WHERE id = ?');
        return $statement->execute([hash('sha256', $id)]);
    }

    public function gc(int $max_lifetime): int|false
    {
        $statement = $this->db->prepare('DELETE FROM sessions WHERE expires_at <= ?');
        $statement->execute([time()]);
        return $statement->rowCount();
    }

    public function validateId(string $id): bool
    {
        $statement = $this->db->prepare('SELECT id FROM sessions WHERE id = ? AND expires_at > ?');
        $statement->execute([hash('sha256', $id), time()]);
        return $statement->fetchColumn() !== false;
    }

    public function updateTimestamp(string $id, string $data): bool
    {
        return $this->write($id, $data);
    }
}
