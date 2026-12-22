<?php
// ============================================================
//  api/auth.php — Authentication & User Management
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? '';

try {
    if ($action === 'get_csrf_token') {
        echo json_encode(['csrf_token' => generateCsrfToken()]);
        exit;
    }

    if ($action === 'login') {
        $data     = json_decode(file_get_contents('php://input'), true);
        $username = trim($data['username'] ?? '');
        $password = $data['password'] ?? '';

        $stmt = $db->prepare("SELECT id, password_hash, role FROM users WHERE username = ?");
        $stmt->execute([$username]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($user && password_verify($password, $user['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['user_id']  = $user['id'];
            $_SESSION['username'] = $username;
            $_SESSION['role']     = $user['role'];
            echo json_encode(['success' => true, 'role' => $user['role'], 'username' => $username]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Invalid credentials']);
        }
        exit;
    }

    if ($action === 'logout') {
        session_destroy();
        echo json_encode(['success' => true]);
        exit;
    }

    if ($action === 'auth_status') {
        if (isLoggedIn()) {
            echo json_encode(['logged_in' => true, 'role' => getRole(), 'username' => $_SESSION['username']]);
        } else {
            echo json_encode(['logged_in' => false]);
        }
        exit;
    }

    if ($action === 'get_users') {
        requireRole(['admin']);
        $stmt = $db->query("SELECT id, username, password_plain, role FROM users ORDER BY id ASC");
        echo json_encode(['success' => true, 'users' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
        exit;
    }

    if ($action === 'add_user') {
        requireRole(['admin']);
        $data = json_decode(file_get_contents('php://input'), true);
        if (empty($data['username']) || empty($data['password']) || empty($data['role'])) {
            echo json_encode(['error' => 'All fields required']);
            exit;
        }
        $hash = password_hash($data['password'], PASSWORD_BCRYPT);
        try {
            $stmt = $db->prepare("INSERT INTO users (username, password_hash, password_plain, role) VALUES (?, ?, ?, ?)");
            $stmt->execute([$data['username'], $hash, $data['password'], $data['role']]);
            echo json_encode(['success' => true]);
        } catch (PDOException $e) {
            echo json_encode(['error' => 'Username already exists']);
        }
        exit;
    }

    if ($action === 'delete_user') {
        requireRole(['admin']);
        $data = json_decode(file_get_contents('php://input'), true);
        if ($data['id'] == $_SESSION['user_id']) {
            echo json_encode(['error' => 'Cannot delete your own account']);
            exit;
        }
        $stmt = $db->prepare("DELETE FROM users WHERE id = ?");
        $stmt->execute([$data['id']]);
        echo json_encode(['success' => true]);
        exit;
    }

    if ($action === 'change_password') {
        requireRole(['admin']);
        $data = json_decode(file_get_contents('php://input'), true);
        if (empty($data['id']) || empty($data['password'])) {
            echo json_encode(['error' => 'Missing fields']); exit;
        }
        $hash = password_hash($data['password'], PASSWORD_BCRYPT);
        $db->prepare("UPDATE users SET password_hash = ?, password_plain = ? WHERE id = ?")->execute([$hash, $data['password'], $data['id']]);
        echo json_encode(['success' => true]);
        exit;
    }

    if ($action === 'update_user') {
        requireRole(['admin']);
        $data = json_decode(file_get_contents('php://input'), true);
        if (empty($data['id']) || empty($data['username']) || empty($data['role'])) {
            echo json_encode(['error' => 'Missing required fields']); exit;
        }
        $check = $db->prepare("SELECT COUNT(*) FROM users WHERE username = ? AND id != ?");
        $check->execute([$data['username'], $data['id']]);
        if ($check->fetchColumn() > 0) {
            echo json_encode(['error' => 'Username already exists']); exit;
        }
        if (!empty($data['password'])) {
            $hash = password_hash($data['password'], PASSWORD_BCRYPT);
            $db->prepare("UPDATE users SET username=?, role=?, password_hash=?, password_plain=? WHERE id=?")
               ->execute([$data['username'], $data['role'], $hash, $data['password'], $data['id']]);
        } else {
            $db->prepare("UPDATE users SET username=?, role=? WHERE id=?")
               ->execute([$data['username'], $data['role'], $data['id']]);
        }
        echo json_encode(['success' => true]);
        exit;
    }

    echo json_encode(['error' => 'Invalid auth action']);

} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
