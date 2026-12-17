<?php
require __DIR__ . '/../includes/api.php';

// save the user in the session and send it back
function signIn(array $user, int $status = 200): void
{
    unset($user['PasswordHash']);
    sessionAccountStart();
    session_regenerate_id(true);
    $_SESSION['user'] = $user;
    sendJson(['user' => $user], $status);
}

//login
if (action() === 'login') {
    if (method() !== 'POST') {
        sendError('Use POST.', 405);
    }
    $body = readJson();
    $email = strtolower(field($body, 'email'));
    $password = $body['password'] ?? '';

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !is_string($password) || $password === '' || strlen($password) > 72) {
        sendError('Check the account details and try again.');
    }
    $user = select_user_by_email($email);
    if (!$user || !password_verify($password, $user['PasswordHash'])) {
        sendError('Email or password is incorrect.', 401);
    }
    signIn($user);
} elseif (action() === 'register') {
    // sign up then sign in
    if (method() !== 'POST') {
        sendError('Use POST.', 405);
    }
    $body = readJson();
    $name = field($body, 'name');
    $email = strtolower(field($body, 'email'));
    $role = field($body, 'role');
    $password = $body['password'] ?? '';

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254 || $name === '' || mb_strlen($name) > 100
        || !is_string($password) || strlen($password) < 8 || strlen($password) > 72 || str_contains($password, "\0")
        || !in_array($role, ['Investor', 'Resident'], true)) {
        sendError('Check the account details and try again.');
    }
    $user = insert_user($name, $email, password_hash($password, PASSWORD_DEFAULT), $role);
    if (!$user) {
        sendError('This email already has an account.', 409);
    }
    signIn($user, 201);
} elseif (action() === 'logout') {
    //sign out: empty the session
    if (method() !== 'POST') {
        sendError('Use POST.', 405);
    }
    sessionAccountStart();
    $_SESSION = [];
    session_regenerate_id(true);
    sendJson(['user' => null]);
} elseif (action() === 'profile') {
    // change name and email
    $user = requireSignedIn();
    if (method() !== 'PUT') {
        sendError('Use PUT.', 405);
    }
    $body = readJson();
    $name = field($body, 'name');
    $email = strtolower(field($body, 'email'));

    if ($name === '' || mb_strlen($name) > 100 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
        sendError('Enter a valid name and email address.');
    }
    $other = select_user_by_email($email);
    if ($other && $other['UserID'] !== $user['UserID']) {
        sendError('This email is already in use or the profile is unavailable.', 409);
    }
    $updated = update_user($user['UserID'], $name, $email);
    unset($updated['PasswordHash']);
    $_SESSION['user'] = $updated;
    sendJson(['user' => $updated]);
}

//GET: who is signed in now
sendJson(['user' => account()]);
