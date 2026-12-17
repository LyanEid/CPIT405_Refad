<?php
require __DIR__ . '/../includes/api.php';

//check the suggestion fields and block bad words
function checkedSuggestion(array $body, ?string $author): array
{
    $title = field($body, 'title');
    $description = field($body, 'description');
    $area = field($body, 'area');
    $category = field($body, 'category');

    if (!$author || !isset(NIO_NEIGHBORHOODS[$area], NIO_CATEGORIES[$category]) || $title === '' || $description === ''
        || mb_strlen($title) > 120 || mb_strlen($description) > 2000) {
        sendError('Enter a neighborhood, business category, title and description using a resident account or guest session.');
    }
    if (preg_match('/\b(?:fuck|shit|bitch|cunt|asshole)\b|كس\s*أمك|يا\s*كلب/iu', $title . ' ' . $description)) {
        sendError('Please revise the wording before submitting.');
    }
    return ['title' => $title, 'description' => $description, 'area' => (int) $area, 'category' => (int) $category];
}

// true if the same person already sent the same suggestion
function isDuplicate(array $values, string $author, int $exceptId = 0): bool
{
    foreach (select_suggestions() as $item) {
        if ($item['ResidentSuggestionID'] !== $exceptId && $item['AuthorKey'] === $author
            && $item['NeighborhoodID'] === $values['area'] && $item['BusinessCategoryID'] === $values['category']
            && strcasecmp($item['Title'], $values['title']) === 0 && strcasecmp($item['Description'], $values['description']) === 0) {
            return true;
        }
    }
    return false;
}

//get the suggestion only if this person wrote it
function ownSuggestion(array $body, ?string $author): array
{
    $suggestions = select_suggestions();
    $id = (int) field($body, 'id');
    if (!isset($suggestions[$id])) {
        sendError('Suggestion not found.', 404);
    }
    if (!$author || $suggestions[$id]['AuthorKey'] !== $author) {
        sendError('You can only change your own suggestions.', 403);
    }
    return $suggestions[$id];
}

// support a suggestion (only once and not your own)
if (action() === 'support') {
    if (method() !== 'POST') {
        sendError('Use POST.', 405);
    }
    $body = readJson();
    $id = filter_var(field($body, 'id'), FILTER_VALIDATE_INT);
    $author = authorKey();
    $suggestion = select_suggestions()[$id] ?? null;

    if (!$author || !$suggestion || $suggestion['AuthorKey'] === $author || isset($suggestion['Supporters'][$author])) {
        sendError('This suggestion cannot be supported again or by its author.', 409);
    }
    sendJson(['count' => insert_supporter($id, $author)]);
}

$author = authorKey();

//GET: all suggestions, newest first
if (method() === 'GET') {
    $list = [];
    foreach (array_reverse(select_suggestions()) as $item) {
        $list[] = suggestionCard($item, $author);
    }
    sendJson(['suggestions' => $list, 'canSuggest' => $author !== null]);
} elseif (method() === 'POST') {
    // add a new suggestion
    $values = checkedSuggestion(readJson(), $author);
    if (isDuplicate($values, $author)) {
        sendError('You have already submitted this suggestion.', 409);
    }
    $user = account();
    $guest = $user ? null : substr($author, 6);
    $id = insert_suggestion($values['title'], $values['description'], $values['area'], $values['category'], $guest, $author);
    sendJson(['id' => $id, 'message' => 'Your suggestion was published and is available to investors evaluating this area.'], 201);
} elseif (method() === 'PUT') {
    //edit your own suggestion
    $body = readJson();
    $item = ownSuggestion($body, $author);
    $values = checkedSuggestion($body, $author);
    if (isDuplicate($values, $author, $item['ResidentSuggestionID'])) {
        sendError('You have already submitted this suggestion.', 409);
    }
    update_suggestion($item['ResidentSuggestionID'], $values['title'], $values['description'], $values['area'], $values['category']);
    sendJson(['id' => $item['ResidentSuggestionID'], 'message' => 'Your suggestion was updated.']);
} elseif (method() === 'DELETE') {
    // delete your own suggestion
    $item = ownSuggestion(readJson(), $author);
    delete_suggestion($item['ResidentSuggestionID']);
    sendJson(['message' => 'Your suggestion was deleted.']);
} else {
    sendError('Use GET, POST, PUT or DELETE.', 405);
}
