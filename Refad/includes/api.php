<?php
//lets the react site call the api from another address (only when ALLOWED_ORIGIN is set)
$allowedOrigin = getenv('ALLOWED_ORIGIN') ?: '';
if ($allowedOrigin !== '' && ($_SERVER['HTTP_ORIGIN'] ?? '') === $allowedOrigin) {
    header('Access-Control-Allow-Origin: ' . $allowedOrigin);
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Vary: Origin');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// any php error sends a simple json error instead of an error page
set_exception_handler(function (Throwable $exception): void {
    error_log($exception->getMessage());
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode(['error' => 'Something went wrong. Please try again.'], JSON_UNESCAPED_UNICODE);
});

//start the session (the cookie that keeps the user signed in)
function sessionAccountStart(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        $crossSite = (getenv('ALLOWED_ORIGIN') ?: '') !== '';
        session_start([
            'cookie_httponly' => true,
            'cookie_samesite' => $crossSite ? 'None' : 'Lax',
            'cookie_secure' => $crossSite,
            'use_strict_mode' => true,
            'gc_maxlifetime' => 86400,
        ]);
    }
}

// the signed in user, or null
function account(): ?array
{
    sessionAccountStart();
    return $_SESSION['user'] ?? null;
}

//who is writing: user-ID for residents, guest-random for guests, null for investors
function authorKey(): ?string
{
    $user = account();
    if (!$user) {
        $_SESSION['guest'] ??= bin2hex(random_bytes(16));
        return 'guest-' . $_SESSION['guest'];
    }
    if ($user['Role'] === 'Resident') {
        return 'user-' . $user['UserID'];
    }
    return null;
}

require_once __DIR__ . '/catalog.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

// send the answer as json and stop
function sendJson($data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function sendError(string $message, int $status = 400): void
{
    sendJson(['error' => $message], $status);
}

//read the json body that react sent
function readJson(): array
{
    if (!str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
        sendError('Send the data as JSON.', 415);
    }
    $data = json_decode(file_get_contents('php://input'), true);
    if (is_array($data)) {
        return $data;
    }
    return [];
}

// one value from the body, trimmed
function field(array $body, string $name): string
{
    $value = $body[$name] ?? '';
    if (is_string($value) || is_int($value) || is_float($value)) {
        return trim((string) $value);
    }
    return '';
}

function method(): string
{
    return $_SERVER['REQUEST_METHOD'];
}

function action(): string
{
    return $_GET['action'] ?? '';
}

//stop if no one is signed in
function requireSignedIn(): array
{
    $user = account();
    if (!$user) {
        sendError('Sign in to continue.', 401);
    }
    return $user;
}

// stop if the user is not an investor
function requireInvestor(): array
{
    $user = requireSignedIn();
    if ($user['Role'] !== 'Investor') {
        sendError('This page is for investors.', 403);
    }
    return $user;
}

//add the names and texts react needs to show a business
function businessCard(array $item): array
{
    return $item + [
        'areaName' => areaName($item['area']),
        'categoryName' => categoryName($item['category']),
        'siteText' => $item['site'],
        'costText' => amountOrUnavailable($item['cost']),
        'rentText' => amountOrUnavailable($item['rent']),
        'competitionLevel' => competitionLevel($item['competition']),
        'competitionText' => competitionText($item['competition']),
        'coordinates' => NIO_LOCATIONS[$item['area']] ?? null,
    ];
}

// one suggestion the way react uses it (mine = I wrote it)
function suggestionCard(array $item, ?string $author): array
{
    $id = $item['ResidentSuggestionID'];
    $areaId = $item['NeighborhoodID'];
    return [
        'id' => $id,
        'title' => $item['Title'],
        'description' => $item['Description'],
        'areaId' => $areaId,
        'area' => areaName($areaId),
        'coordinates' => NIO_LOCATIONS[$areaId] ?? null,
        'categoryId' => $item['BusinessCategoryID'],
        'category' => categoryName($item['BusinessCategoryID']),
        'count' => $item['SupportCount'],
        'mine' => $author !== null && $author === $item['AuthorKey'],
        'canSupport' => $author !== null && $author !== $item['AuthorKey'] && !isset($item['Supporters'][$author]),
    ];
}
