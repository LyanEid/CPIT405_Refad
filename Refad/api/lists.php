<?php
require __DIR__ . '/../includes/api.php';

// middle of a neighborhood outline, used when it has no saved location
function outlineMiddle(array $shapes, int $areaId): ?array
{
    if (!isset($shapes[$areaId])) {
        return null;
    }
    $lats = [];
    $lngs = [];
    foreach ($shapes[$areaId] as $ring) {
        foreach ($ring as $point) {
            $lats[] = $point[0];
            $lngs[] = $point[1];
        }
    }
    return [round((min($lats) + max($lats)) / 2, 5), round((min($lngs) + max($lngs)) / 2, 5)];
}

//home page map: the neighborhoods that have suggestions
if (action() === 'map') {
    $user = account();
    $investor = $user && $user['Role'] === 'Investor';

    $suggestions = select_suggestions();
    $catalog = businessCatalog($suggestions);

    $areaIds = [];
    foreach (array_reverse($suggestions) as $suggestion) {
        $areaId = (int) $suggestion['NeighborhoodID'];
        if (!in_array($areaId, $areaIds) && isset(NIO_NEIGHBORHOODS[$areaId])) {
            $areaIds[] = $areaId;
        }
    }

    $shapes = json_decode(file_get_contents(__DIR__ . '/../assets/data/jeddah-boundaries.json'), true) ?? [];

    $allNames = neighborhoodNames();
    $areas = [];
    foreach ($areaIds as $areaId) {
        $coordinates = NIO_LOCATIONS[$areaId] ?? outlineMiddle($shapes, $areaId);
        if ($coordinates === null) {
            continue;
        }
        $options = [];
        foreach ($catalog as $candidate) {
            if ((int) $candidate['area'] === $areaId && $candidate['requests'] > 0) {
                if ($candidate['requests'] === 1) {
                    $residents = '1 resident interested';
                } else {
                    $residents = $candidate['requests'] . ' residents interested';
                }
                $options[] = [
                    'category' => categoryName($candidate['category']),
                    'residents' => $residents,
                    'costText' => $investor ? 'Estimated startup cost: ' . amountOrUnavailable($candidate['cost']) : null,
                ];
            }
        }
        $areas[] = ['id' => $areaId, 'area' => areaName($areaId), 'searchText' => $allNames[$areaId] ?? areaName($areaId),
            'coordinates' => $coordinates, 'options' => $options];
    }
    sendJson(['areas' => $areas]);
}

// neighborhood cards: suggestions, supports and the top 3 businesses
if (action() === 'neighborhoods') {
    $suggestions = select_suggestions();
    $byArea = [];
    foreach ($suggestions as $suggestion) {
        $byArea[$suggestion['NeighborhoodID']][] = $suggestion;
    }
    $rankings = [];
    foreach (businessCatalog($suggestions) as $entry) {
        if ($entry['requests'] > 0) {
            $rankings[$entry['area']][] = $entry;
        }
    }

    $list = [];
    foreach (array_intersect_key(NIO_NEIGHBORHOODS, NIO_LOCATIONS + $byArea) as $id => $name) {
        $requested = $rankings[$id] ?? [];
        usort($requested, fn(array $a, array $b) => $b['requests'] <=> $a['requests']);
        $top = [];
        foreach (array_slice($requested, 0, 3) as $entry) {
            if ($entry['requests'] === 1) {
                $residents = '1 resident';
            } else {
                $residents = $entry['requests'] . ' residents';
            }
            $top[] = ['category' => categoryName($entry['category']), 'residents' => $residents];
        }
        $areaSuggestions = $byArea[$id] ?? [];
        $list[] = [
            'id' => $id,
            'name' => areaName($id),
            'suggestions' => count($areaSuggestions),
            'supports' => array_sum(array_column($areaSuggestions, 'SupportCount')),
            'top' => $top,
        ];
    }
    sendJson(['neighborhoods' => $list]);
}

//GET: the lists every form needs
sendJson([
    'neighborhoods' => neighborhoodNames(),
    'areaNames' => NIO_NEIGHBORHOODS,
    'categories' => categoryNames(),
    'stageNames' => array_combine(NIO_STAGES, NIO_STAGES),
    'methodNames' => ['Phone' => 'Phone', 'Email' => 'Email', 'WhatsApp' => 'WhatsApp'],
    'minimums' => NIO_MINIMUMS,
    'locations' => NIO_LOCATIONS,
]);
