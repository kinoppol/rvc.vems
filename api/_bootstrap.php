<?php
$root = dirname(__DIR__);
require_once $root . '/src/Database.php';
require_once $root . '/src/Auth.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

Auth::start();

// ── Helpers ───────────────────────────────────────────────────

function ok(mixed $data, int $code = 200): never {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function err(string $msg, int $code = 400): never {
    ok(['error' => $msg], $code);
}

function body(): array {
    static $parsed = null;
    if ($parsed === null) {
        $raw    = file_get_contents('php://input');
        $parsed = json_decode($raw ?: '{}', true) ?? [];
    }
    return $parsed;
}

function method(): string {
    return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
}

function auditLog(
    int|null $userId, string $userName,
    string $action,
    ?string $itemId = null, ?string $itemTitle = null,
    ?int $round = null, ?string $details = null
): void {
    try {
        $db = Database::get();
        $db->prepare(
            'INSERT INTO audit_log
             (user_id, user_name, action, item_id, item_title, round, details)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        )->execute([$userId, $userName, $action, $itemId, $itemTitle, $round, $details]);
    } catch (Throwable) {}
}
