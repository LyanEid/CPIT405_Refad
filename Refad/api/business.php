<?php
require __DIR__ . '/../includes/api.php';

// investors only
$investor = requireInvestor();
$userId = $investor['UserID'];

//the fields each evaluation asks for
$inputs = [
    'cost' => ['rent' => 'Rent and premises', 'equipment' => 'Equipment', 'operations' => 'Opening expenses'],
    'profit' => ['sales' => 'Expected revenue', 'monthly' => 'Operating costs', 'cost' => 'Startup capital'],
];

// discover: find businesses by budget, neighborhood, category and competition
if (action() === 'discover') {
    $catalog = businessCatalog(select_suggestions());

    if (method() === 'POST') {
        $body = readJson();
        $preferences = [];
        foreach (['budget', 'area', 'category', 'risk'] as $key) {
            $preferences[$key] = field($body, $key);
        }
        if (validAmount($preferences['budget']) && (float) $preferences['budget'] < minimumAmount('budget')) {
            sendError('The available budget must be at least ' . sar(minimumAmount('budget')) . '.');
        } elseif (!validAmount($preferences['budget']) || (float) $preferences['budget'] <= 0
            || ($preferences['area'] !== '' && !isset(NIO_NEIGHBORHOODS[$preferences['area']]))
            || ($preferences['category'] !== '' && !isset(NIO_CATEGORIES[$preferences['category']]))
            || ($preferences['risk'] !== '' && !isset(NIO_COMPETITION_LEVELS[$preferences['risk']]))) {
            sendError('Enter a positive budget and valid preferences.');
        }
        $matches = [];
        $unpriced = [];
        foreach ($catalog as $item) {
            if (($preferences['area'] !== '' && $item['area'] !== (int) $preferences['area'])
                || ($preferences['category'] !== '' && $item['category'] !== (int) $preferences['category'])) {
                continue;
            }
            if ($item['cost'] === null) {
                $unpriced[] = $item;
            } elseif ($item['cost'] <= (float) $preferences['budget']
                && ($preferences['risk'] === '' || competitionLevel($item['competition']) === $preferences['risk'])) {
                $matches[] = $item;
            }
        }
        insert_discovery($userId, compact('matches', 'unpriced', 'preferences'));
    } elseif (method() !== 'GET') {
        sendError('Use GET or POST.', 405);
    }

    $results = select_discovery($userId);
    if ($results) {
        if (($results['preferences']['risk'] ?? '') === 'lower') {
            $results['preferences']['risk'] = 'low';
        }
        foreach (['matches', 'unpriced'] as $group) {
            $cards = [];
            foreach ($results[$group] as $item) {
                $cards[] = businessCard($catalog[$item['id']] ?? $item);
            }
            $results[$group] = $cards;
        }
    }
    sendJson(['discovery' => $results]);
}

//save or remove an opportunity to evaluate
if (action() === 'saved') {
    $catalog = businessCatalog(select_suggestions());

    if (method() === 'POST') {
        $id = field(readJson(), 'id');
        if (!isset($catalog[$id]) || $catalog[$id]['cost'] === null) {
            sendError('Select a saved opportunity and an evaluation action.');
        }
        insert_saved_opportunity($userId, $id, $catalog[$id]);
    } elseif (method() === 'DELETE') {
        delete_saved_opportunity($userId, (string) ($_GET['id'] ?? ''));
    } elseif (method() !== 'GET') {
        sendError('Use GET, POST or DELETE.', 405);
    }

    $saved = [];
    foreach (select_saved_opportunities($userId) as $id => $item) {
        $saved[] = businessCard($catalog[$id] ?? $item);
    }
    sendJson(['saved' => $saved]);
}

// evaluate: cost, profit, compare locations or resident suggestions, then save it in history
if (action() === 'evaluate') {
    $suggestions = select_suggestions();
    $catalog = businessCatalog($suggestions);

    if (method() === 'POST') {
        $body = readJson();
        $id = field($body, 'id');
    } else {
        $id = (string) ($_GET['id'] ?? '');
    }
    $saved = select_saved_opportunities($userId);
    if (!isset($saved[$id])) {
        sendError('Opportunity unavailable', 404);
    }
    $chosen = $catalog[$id] ?? $saved[$id];
    $comparisons = [];
    foreach ($catalog as $candidate) {
        if ($candidate['category'] === $chosen['category'] && $candidate['id'] !== $id) {
            $comparisons[$candidate['id']] = $candidate;
        }
    }

    if (method() === 'GET') {
        sendJson([
            'item' => businessCard($chosen),
            'comparisons' => array_values(array_map('businessCard', $comparisons)),
        ]);
    } elseif (method() !== 'POST') {
        sendError('Use GET or POST.', 405);
    }

    $operation = field($body, 'operation');
    $values = [];
    $output = null;

    if (!in_array($operation, ['compare', 'profit', 'cost', 'residents'], true)) {
        sendError('Select a saved opportunity and an evaluation action.');
    } elseif (isset($inputs[$operation])) {
        $sent = is_array($body['values'] ?? null) ? $body['values'] : [];
        foreach ($inputs[$operation] as $key => $label) {
            $values[$key] = field($sent, $key);
            if (!validAmount($values[$key])) {
                sendError('Enter a valid amount for each assumption.');
            }
            if ((float) $values[$key] < minimumAmount($key)) {
                sendError($label . ' must be at least ' . sar(minimumAmount($key)) . '.');
            }
        }
        $amounts = array_map('floatval', $values);
        if ($operation === 'cost') {
            $output = ['Total startup cost' => sar(array_sum($amounts))];
        } else {
            $output = [
                'Revenue' => sar($amounts['sales']),
                'Operating costs' => sar($amounts['monthly']),
                'Operating profit' => sar($amounts['sales'] - $amounts['monthly']),
                'Cash balance after startup costs' => sar($amounts['sales'] - $amounts['monthly'] - $amounts['cost']),
            ];
        }
    } elseif ($operation === 'compare') {
        $selected = is_array($body['locations'] ?? null) ? $body['locations'] : [];
        $locations = array_intersect_key($comparisons, array_flip(array_filter($selected, 'is_string')));
        if (!$locations) {
            sendError('Select at least one additional location for the same business.');
        }
        $values = array_keys($locations);
        $output = array_values([$id => $chosen] + $locations);
    } else {
        $output = array_values(array_filter($suggestions, fn(array $suggestion) =>
            $suggestion['NeighborhoodID'] === $chosen['area'] && $suggestion['BusinessCategoryID'] === $chosen['category']));
    }

    $recordId = insert_evaluation($userId, [
        'OpportunityID' => $id, 'OpportunityLabel' => businessLabel($chosen), 'OperationType' => $operation,
        'OperationData' => $values, 'OperationResult' => $output,
    ]);
    sendJson(['recordId' => $recordId], 201);
}

//evaluation history: the list, one record, or delete
if (action() === 'history') {
    $history = select_evaluation_history($userId);
    if (method() === 'DELETE') {
        $id = (int) field(readJson(), 'id');
        if (!isset($history[$id])) {
            sendError('This evaluation was not found.', 404);
        }
        delete_evaluation($userId, $id);
        sendJson(['message' => 'The evaluation was deleted.']);
    } elseif (method() !== 'GET') {
        sendError('Use GET or DELETE.', 405);
    }

    $labels = ['compare' => 'Location Comparison', 'profit' => 'Profit Prediction', 'cost' => 'Startup Cost', 'residents' => 'Resident Suggestions'];

    if (!isset($_GET['id'])) {
        $catalog = businessCatalog(select_suggestions());
        $list = [];
        foreach (array_reverse($history) as $entry) {
            $type = $entry['OperationType'];
            $output = $entry['OperationResult'];
            $item = $catalog[$entry['OpportunityID']] ?? null;
            $competitors = $item['competition'] ?? null;
            $card = [
                'id' => $entry['EvaluationHistoryID'],
                'type' => $labels[$type],
                'category' => $item ? categoryName($item['category']) : $entry['OpportunityLabel'],
                'area' => $item ? areaName($item['area']) : '',
                'date' => date('Y-m-d H:i', strtotime($entry['CreatedAt'])),
                'competitionLabel' => 'Competition',
                'competitionLevel' => competitionLevel($competitors),
                'competitionText' => competitionText($competitors),
                'changes' => [],
            ];
            if ($type === 'cost') {
                $card['summary'] = ['Total startup cost', $output['Total startup cost']];
            } elseif ($type === 'profit') {
                $card['summary'] = ['Operating profit', $output['Operating profit']];
            } elseif ($type === 'compare') {
                $card['summary'] = ['Neighborhoods compared', (string) count($output)];
                usort($output, fn(array $left, array $right) => ($left['competition'] ?? 99) <=> ($right['competition'] ?? 99));
                $best = $output[0];
                $card['competitionLabel'] = 'Lowest competition';
                $card['competitionLevel'] = competitionLevel($best['competition'] ?? null);
                $card['competitionText'] = areaName($best['area']) . ' · ' . competitionText($best['competition'] ?? null);
            } else {
                $card['summary'] = ['Resident suggestions found', (string) count($output)];
            }
            foreach ($inputs[$type] ?? [] as $key => $label) {
                $amount = (float) ($entry['OperationData'][$key] ?? 0);
                $example = $item[$key] ?? null;
                if ($example !== null && abs($amount - (float) $example) >= 0.01) {
                    $card['changes'][] = ['label' => $label, 'before' => sar((float) $example), 'value' => sar($amount)];
                }
            }
            $card['hasInputs'] = isset($inputs[$type]);
            $list[] = $card;
        }
        sendJson(['history' => $list]);
    }

    $record = $history[(int) $_GET['id']] ?? null;
    if (!$record) {
        sendError('Evaluation history', 404);
    }
    $type = $record['OperationType'];
    $output = $record['OperationResult'];
    $answer = [
        'id' => $record['EvaluationHistoryID'],
        'opportunityId' => $record['OpportunityID'],
        'label' => $record['OpportunityLabel'],
        'type' => $type,
        'title' => $labels[$type],
    ];
    if ($type === 'compare') {
        $answer['locations'] = array_map('businessCard', $output);
    } elseif ($type === 'residents') {
        $answer['suggestions'] = array_map(fn(array $item) => suggestionCard($item, null), $output);
    } else {
        $rows = [];
        if ($type === 'cost') {
            foreach ($inputs['cost'] as $key => $label) {
                $rows[] = [$label, sar((float) $record['OperationData'][$key])];
            }
        }
        foreach ($output as $label => $amount) {
            $rows[] = [$label, $amount];
        }
        $answer['rows'] = $rows;
    }
    sendJson(['record' => $answer]);
}

sendError('Unknown API address.', 404);
