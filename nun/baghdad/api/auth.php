<?php
// ============================================================
//  baghdad/api/auth.php — Auth against baghdad_users table
// ============================================================
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? '';

try {
    // ---- CSRF Token ----
    if ($action === 'get_csrf_token') {
        echo json_encode(['csrf_token' => generateCsrfToken()]);
        exit;
    }

    // ---- Login ----
    if ($action === 'login') {
        $data     = json_decode(file_get_contents('php://input'), true);
        $username = trim($data['username'] ?? '');
        $password = $data['password'] ?? '';

        $stmt = $db->prepare("SELECT id, password_hash, role FROM baghdad_users WHERE username = ?");
        $stmt->execute([$username]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($user && password_verify($password, $user['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['bgd_user_id']  = $user['id'];
            $_SESSION['bgd_username'] = $username;
            $_SESSION['bgd_role']     = $user['role'];
            echo json_encode(['success' => true, 'role' => $user['role'], 'username' => $username]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Invalid credentials']);
        }
        exit;
    }

    // ---- Logout ----
    if ($action === 'logout') {
        session_destroy();
        echo json_encode(['success' => true]);
        exit;
    }

    // ---- Auth Status ----
    if ($action === 'auth_status') {
        if (isLoggedIn()) {
            echo json_encode(['logged_in' => true, 'role' => getRole(), 'username' => $_SESSION['bgd_username']]);
        } else {
            echo json_encode(['logged_in' => false]);
        }
        exit;
    }

    // ---- Get Users ----
    if ($action === 'get_users') {
        requireRole(['admin']);
        $stmt = $db->query("SELECT id, username, password_plain, role FROM baghdad_users ORDER BY id ASC");
        echo json_encode(['success' => true, 'users' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
        exit;
    }

    // ---- Add User ----
    if ($action === 'add_user') {
        requireRole(['admin']);
        $data = json_decode(file_get_contents('php://input'), true);
        if (empty($data['username']) || empty($data['password']) || empty($data['role'])) {
            echo json_encode(['error' => 'All fields required']); exit;
        }
        $hash = password_hash($data['password'], PASSWORD_BCRYPT);
        try {
            $db->prepare("INSERT INTO baghdad_users (username, password_hash, password_plain, role) VALUES (?, ?, ?, ?)")
               ->execute([$data['username'], $hash, $data['password'], $data['role']]);
            echo json_encode(['success' => true]);
        } catch (PDOException $e) {
            echo json_encode(['error' => 'Username already exists']);
        }
        exit;
    }

    // ---- Delete User ----
    if ($action === 'delete_user') {
        requireRole(['admin']);
        $data = json_decode(file_get_contents('php://input'), true);
        if ($data['id'] == $_SESSION['bgd_user_id']) {
            echo json_encode(['error' => 'Cannot delete your own account']); exit;
        }
        $db->prepare("DELETE FROM baghdad_users WHERE id = ?")->execute([$data['id']]);
        echo json_encode(['success' => true]);
        exit;
    }

    // ---- Change Password ----
    if ($action === 'change_password') {
        requireRole(['admin']);
        $data = json_decode(file_get_contents('php://input'), true);
        if (empty($data['id']) || empty($data['password'])) {
            echo json_encode(['error' => 'Missing fields']); exit;
        }
        $hash = password_hash($data['password'], PASSWORD_BCRYPT);
        $db->prepare("UPDATE baghdad_users SET password_hash = ?, password_plain = ? WHERE id = ?")->execute([$hash, $data['password'], $data['id']]);
        echo json_encode(['success' => true]);
        exit;
    }

    // ---- Update User ----
    if ($action === 'update_user') {
        requireRole(['admin']);
        $data = json_decode(file_get_contents('php://input'), true);
        if (empty($data['id']) || empty($data['username']) || empty($data['role'])) {
            echo json_encode(['error' => 'Missing required fields']); exit;
        }
        $check = $db->prepare("SELECT COUNT(*) FROM baghdad_users WHERE username = ? AND id != ?");
        $check->execute([$data['username'], $data['id']]);
        if ($check->fetchColumn() > 0) {
            echo json_encode(['error' => 'Username already exists']); exit;
        }
        if (!empty($data['password'])) {
            $hash = password_hash($data['password'], PASSWORD_BCRYPT);
            $db->prepare("UPDATE baghdad_users SET username=?, role=?, password_hash=?, password_plain=? WHERE id=?")
               ->execute([$data['username'], $data['role'], $hash, $data['password'], $data['id']]);
        } else {
            $db->prepare("UPDATE baghdad_users SET username=?, role=? WHERE id=?")
               ->execute([$data['username'], $data['role'], $data['id']]);
        }
        echo json_encode(['success' => true]);
        exit;
    }

    echo json_encode(['error' => 'Invalid auth action']);

} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
