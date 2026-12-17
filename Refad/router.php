<?php
//router for php -S: runs the api files and sends every other page to react
$path = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));

// hide the php folders from the browser
if (str_starts_with($path, '/includes/') || str_starts_with($path, '/data/') || str_contains($path, '..')) {
    http_response_code(404);
    echo 'Not found';
    return true;
}

if (str_starts_with($path, '/api/')) {
    $file = __DIR__ . $path;
    if (is_file($file) && str_ends_with($file, '.php')) {
        require $file;
        return true;
    }
    header('Content-Type: application/json; charset=utf-8');
    http_response_code(404);
    echo json_encode(['error' => 'Unknown API address.']);
    return true;
}

//real files (images, css, js) are sent as they are
if ($path !== '/' && is_file(__DIR__ . $path)) {
    return false;
}

// any other address opens the react app
readfile(__DIR__ . '/index.html');
return true;
