<?php
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/../data/jeddah-neighborhoods.php';

//business categories
const NIO_CATEGORIES = [
    1 => 'Cafe', 2 => 'Daycare Center', 3 => 'Bakery', 4 => 'Restaurant',
    5 => 'Supermarket', 6 => 'Herb and Spice Shop', 7 => 'Salon', 8 => 'Laundry Service',
    9 => 'Pharmacy', 10 => 'Gym', 11 => 'Car Wash', 12 => 'Auto Repair Shop',
    13 => 'Clothing Store', 14 => 'Shoe Store', 15 => 'Tailor Shop', 16 => 'Gift Shop',
    17 => 'Toy Store', 18 => 'Kitchenware Store', 19 => 'Bedding and Linens Store',
    20 => 'Lighting Store', 21 => 'Furniture Store', 22 => 'Paint Store',
    23 => 'Plumbing Supply Store', 24 => 'Electrical Supply Store', 25 => 'Air Conditioning Store',
];
const NIO_CATEGORY_GROUPS = [
    'Food Service and Bakeries' => [1, 4, 3],
    'Grocery and Specialty Food Retail' => [5, 6],
    'Personal Services' => [7, 8],
    'Health and Fitness' => [9, 10],
    'Childcare Services' => [2],
    'Automotive Services' => [11, 12],
    'Clothing, Footwear, and Tailoring' => [13, 14, 15],
    'Gifts and Toys' => [16, 17],
    'Home Goods and Decorating Supplies' => [18, 19, 20, 21, 22],
    'Plumbing, Electrical, and Air Conditioning Supplies' => [23, 24, 25],
];
const NIO_STAGES = ['Idea', 'Planning', 'In development', 'Operating'];

// smallest amount allowed in each form field (SAR)
const NIO_MINIMUMS = [
    'budget' => 5000,
    'EstimatedStartupCapitalSAR' => 10000,
    'AvailableBudgetSAR' => 5000,
    'DesiredPartnerContributionSAR' => 5000,
    'ProposedContributionSAR' => 5000,
    'rent' => 5000,
    'equipment' => 5000,
    'operations' => 1000,
    'monthly' => 1000,
    'cost' => 10000,
];

const NIO_LOCATIONS = [
    1 => [21.574, 39.159], 2 => [21.602, 39.151], 3 => [21.594, 39.126],
    4 => [21.576, 39.243], 5 => [21.485, 39.188],
];

//sample business data for the demo (rent, costs, competitors ...)
const NIO_BUSINESS_SEED = [
    [3, 1, 45, 4, 35000, 55000, 30000, 18000, 11500, 'Established residential area'],
    [4, 3, 32, 2, 24000, 42000, 18000, 14000, 8500, 'Neighborhood retail corridors'],
    [1, 1, 28, 6, 45000, 53000, 29000, 17000, 12900, 'Mixed residential and retail streets'],
    [1, 2, 19, 3, 48000, 35000, 32000, 14500, 9500, 'Residential catchment'],
    [2, 2, 36, 2, 39000, 31000, 26000, 16000, 10000, 'Residential catchment'],
    [2, 3, 23, 4, 30000, 42000, 20000, 13500, 9000, 'Established neighborhood retail'],
    [3, 3, 19, 3, 33000, 42000, 22000, 13000, 8700, 'Mixed residential and retail streets'],
    [4, 1, 21, 2, 26000, 47000, 20000, 14500, 9000, 'Neighborhood retail corridors'],
    [5, 1, 34, 5, 44000, 52000, 24000, 18500, 11500, 'Historic district with visitor footfall'],
    [5, 3, 26, 3, 35000, 45300, 19800, 15200, 9800, 'Historic district with visitor footfall'],
];

const NIO_COMPETITION_LEVELS = ['low' => 'Low competition', 'medium' => 'Medium competition', 'high' => 'High competition'];

// format a number as SAR
function sar(float $amount): string
{
    return 'SAR ' . number_format($amount, 2);
}

function amountOrUnavailable(?float $amount): string
{
    return $amount === null ? 'Unavailable' : sar($amount);
}

function minimumAmount(string $field): float
{
    if (isset(NIO_MINIMUMS[$field])) {
        return NIO_MINIMUMS[$field];
    }
    return 0;
}

function validAmount(string $amount): bool
{
    return preg_match('/^\d{1,12}(?:\.\d{1,2})?$/D', $amount) === 1;
}

function validOpeningDate(string $value): bool
{
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
    return $date !== false && $date->format('Y-m-d') === $value;
}

function areaName(int $id): string
{
    return NIO_NEIGHBORHOODS[$id];
}

function categoryName(int $id): string
{
    return NIO_CATEGORIES[$id];
}

function businessLabel(array $item): string
{
    return categoryName($item['category']) . ' · ' . areaName($item['area']);
}

function neighborhoodNames(): array
{
    $neighborhoods = [];
    foreach (NIO_NEIGHBORHOODS as $id => $english) {
        $arabic = NIO_NEIGHBORHOOD_AR[$id] ?? '';
        if ($arabic === '' || $arabic === $english) {
            $neighborhoods[$id] = $english;
        } else {
            $neighborhoods[$id] = $english . ' · ' . $arabic;
        }
    }
    asort($neighborhoods, SORT_NATURAL | SORT_FLAG_CASE);
    return $neighborhoods;
}

function categoryNames(): array
{
    $categories = NIO_CATEGORIES;
    asort($categories, SORT_NATURAL | SORT_FLAG_CASE);
    return $categories;
}

//low, medium or high from the number of competitors
function competitionLevel(?int $competitors): ?string
{
    if ($competitors === null) {
        return null;
    } elseif ($competitors <= 2) {
        return 'low';
    } elseif ($competitors <= 4) {
        return 'medium';
    }
    return 'high';
}

function competitionText(?int $competitors): string
{
    $level = competitionLevel($competitors);
    return $level === null ? 'Unavailable' : $competitors . ' · ' . NIO_COMPETITION_LEVELS[$level];
}

// all businesses from the sample data and the residents suggestions, best score first
function businessCatalog(array $suggestions): array
{
    $catalog = [];
    foreach (NIO_BUSINESS_SEED as $seed) {
        [$area, $category, $sample, $competition, $rent, $equipment, $operations, $sales, $monthly, $site] = $seed;
        $id = $area . '-' . $category;
        $catalog[$id] = compact('id', 'area', 'category', 'sample', 'competition', 'rent', 'equipment', 'operations', 'sales', 'monthly', 'site');
    }
    foreach ($suggestions as $suggestion) {
        $id = $suggestion['NeighborhoodID'] . '-' . $suggestion['BusinessCategoryID'];
        if (!isset($catalog[$id])) {
            $catalog[$id] = [
                'id' => $id, 'area' => $suggestion['NeighborhoodID'], 'category' => $suggestion['BusinessCategoryID'],
                'sample' => 0, 'competition' => null, 'rent' => null, 'equipment' => null,
                'operations' => null, 'sales' => null, 'monthly' => null, 'site' => 'Site data unavailable',
            ];
        }
        $catalog[$id]['community'][$suggestion['AuthorKey']] = true;
        $catalog[$id]['community'] += array_fill_keys(array_keys($suggestion['Supporters']), true);
    }
    foreach ($catalog as &$item) {
        $item['requests'] = count($item['community'] ?? []);
        $item['cost'] = $item['rent'] === null ? null : $item['rent'] + $item['equipment'] + $item['operations'];
        $item['score'] = $item['sample'] + $item['requests'] * 4 - ($item['competition'] ?? 0) * 2;
    }
    unset($item);
    uasort($catalog, fn(array $left, array $right) => $right['score'] <=> $left['score']);
    return $catalog;
}
