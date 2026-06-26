<?php
class Auth {
    public static function start(): void {
        if (session_status() === PHP_SESSION_NONE) {
            require_once dirname(__DIR__) . '/config.php';
            session_name(SESSION_NAME);
            session_start();
        }
    }

    public static function user(): ?array {
        self::start();
        return $_SESSION['user'] ?? null;
    }

    /** Returns user or exits with 401 JSON */
    public static function require(): array {
        $u = self::user();
        if (!$u) {
            http_response_code(401);
            echo json_encode(['error' => 'Unauthorized'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        return $u;
    }

    public static function login(array $user): void {
        self::start();
        session_regenerate_id(true);
        $_SESSION['user'] = $user;
    }

    public static function logout(): void {
        self::start();
        $_SESSION = [];
        session_destroy();
    }

    public static function isAdmin(): bool {
        $u = self::user();
        return $u && ($u['is_admin'] ?? false);
    }
}
