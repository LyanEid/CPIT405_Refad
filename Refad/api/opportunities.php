<?php
require __DIR__ . '/../includes/api.php';

// investors only
$investor = requireInvestor();
$userId = $investor['UserID'];

//one opportunity for react (contact info only for the owner or accepted partners)
function opportunityCard(array $item, int $userId, array $requests): array
{
    $id = $item['CoInvestmentOpportunityID'];
    $status = null;
    foreach ($requests as $request) {
        if ($request['CoInvestorID'] === $userId && $request['CoInvestmentOpportunityID'] === $id) {
            $status = $request['Status'];
        }
    }
    $mine = $item['UserID'] === $userId;
    $contact = null;
    if ($mine || $status === 'Accepted') {
        $contact = [
            'name' => $item['ContactName'],
            'phone' => $item['ContactPhone'],
            'email' => $item['ContactEmail'],
            'method' => $item['ContactMethod'] ?: null,
        ];
    }
    $form = null;
    if ($mine) {
        $form = [
            'Title' => $item['Title'], 'NeighborhoodID' => (string) $item['NeighborhoodID'],
            'BusinessCategoryID' => (string) $item['BusinessCategoryID'], 'BusinessStage' => $item['BusinessStage'],
            'PlannedOpeningDate' => $item['PlannedOpeningDate'] ?? '', 'Description' => $item['Description'],
            'EstimatedStartupCapitalSAR' => (string) $item['EstimatedStartupCapitalSAR'],
            'AvailableBudgetSAR' => (string) $item['AvailableBudgetSAR'],
            'DesiredPartnerContributionSAR' => (string) $item['DesiredPartnerContributionSAR'],
            'PartnershipRequirements' => $item['PartnershipRequirements'] ?? '',
            'ContactName' => $item['ContactName'] ?? '', 'ContactPhone' => $item['ContactPhone'] ?? '',
            'ContactEmail' => $item['ContactEmail'] ?? '', 'ContactMethod' => $item['ContactMethod'] ?? '',
        ];
    }
    return [
        'id' => $id,
        'form' => $form,
        'title' => $item['Title'],
        'areaId' => $item['NeighborhoodID'],
        'area' => areaName($item['NeighborhoodID']),
        'coordinates' => NIO_LOCATIONS[$item['NeighborhoodID']] ?? null,
        'category' => categoryName($item['BusinessCategoryID']),
        'description' => $item['Description'],
        'requirements' => $item['PartnershipRequirements'],
        'capital' => sar($item['EstimatedStartupCapitalSAR']),
        'budget' => sar($item['AvailableBudgetSAR']),
        'contribution' => sar($item['DesiredPartnerContributionSAR']),
        'stage' => $item['BusinessStage'],
        'opening' => $item['PlannedOpeningDate'],
        'mine' => $mine,
        'status' => $status,
        'statusText' => $status ?: null,
        'contact' => $contact,
    ];
}

// get the opportunity only if this investor published it
function ownOpportunity(int $userId): array
{
    $item = select_opportunity((int) ($_GET['id'] ?? 0));
    if (!$item) {
        sendError('Opportunity unavailable', 404);
    }
    if ($item['UserID'] !== $userId) {
        sendError('You can only change your own opportunities.', 403);
    }
    return $item;
}

//check the publish form fields
function checkedOpportunity(array $body, ?array $existing): array
{
    $fields = [
        'Title' => ['Title', 120],
        'Description' => ['Project description', 2000],
        'PartnershipRequirements' => ['Partnership requirements', 2000],
    ];
    $amounts = [
        'EstimatedStartupCapitalSAR' => 'Estimated startup capital (SAR)',
        'AvailableBudgetSAR' => 'Available budget (SAR)',
        'DesiredPartnerContributionSAR' => 'Desired partner contribution (SAR)',
    ];
    $selections = [
        'NeighborhoodID' => ['Neighborhood', NIO_NEIGHBORHOODS],
        'BusinessCategoryID' => ['Business category', NIO_CATEGORIES],
        'BusinessStage' => ['Business stage', array_combine(NIO_STAGES, NIO_STAGES)],
    ];
    $contactMethods = ['Phone', 'Email', 'WhatsApp'];
    $values = [];
    foreach (array_merge(array_keys($fields + $amounts + $selections), ['PlannedOpeningDate', 'ContactName', 'ContactPhone', 'ContactEmail', 'ContactMethod']) as $key) {
        $values[$key] = field($body, $key);
    }
    foreach ($fields as $key => [$label, $limit]) {
        if ($values[$key] === '' || mb_strlen($values[$key]) > $limit) {
            sendError('Enter a valid ' . $label . '.');
        }
    }
    foreach ($amounts as $key => $label) {
        if (!validAmount($values[$key])) {
            sendError('Enter a valid amount for ' . $label . '.');
        }
        if ((float) $values[$key] < minimumAmount($key)) {
            sendError($label . ' must be at least ' . sar(minimumAmount($key)) . '.');
        }
    }
    foreach ($selections as $key => [$label, $choices]) {
        if (!isset($choices[$values[$key]])) {
            sendError('Choose a valid ' . $label . '.');
        }
    }
    if (!validOpeningDate($values['PlannedOpeningDate'])) {
        sendError('Enter a valid planned opening date.');
    }
    $today = (new DateTime('now', new DateTimeZone('Asia/Riyadh')))->format('Y-m-d');
    $dateUnchanged = $existing !== null && ($existing['PlannedOpeningDate'] ?? '') === $values['PlannedOpeningDate'];
    if ($values['BusinessStage'] !== 'Operating' && $values['PlannedOpeningDate'] < $today && !$dateUnchanged) {
        sendError('The planned opening date cannot be in the past unless the business is already operating.');
    } elseif ((float) $values['DesiredPartnerContributionSAR'] > (float) $values['EstimatedStartupCapitalSAR']) {
        sendError('The desired partner contribution cannot be more than the estimated startup capital.');
    }
    $phoneDigits = preg_replace('/\D/', '', $values['ContactPhone']);
    if ($values['ContactName'] === '' || mb_strlen($values['ContactName']) > 100
        || !preg_match('/^\+?[0-9 ()-]+$/D', $values['ContactPhone'])
        || strlen($values['ContactPhone']) > 24 || strlen($phoneDigits) < 8 || strlen($phoneDigits) > 15
        || !filter_var($values['ContactEmail'], FILTER_VALIDATE_EMAIL) || strlen($values['ContactEmail']) > 254
        || !in_array($values['ContactMethod'], $contactMethods, true)) {
        sendError('Enter a contact name, a valid mobile number and email, and a preferred contact method.');
    }

    $record = $values;
    foreach ($amounts as $key => $label) {
        $record[$key] = (float) $values[$key];
    }
    $record['NeighborhoodID'] = (int) $values['NeighborhoodID'];
    $record['BusinessCategoryID'] = (int) $values['BusinessCategoryID'];
    return $record;
}

// partnership requests: list, send, accept or reject
if (action() === 'requests') {
    if (method() === 'GET') {
        $users = array_column(select_all_users(), null, 'UserID');
        $opportunities = select_opportunities();
        $list = [];
        foreach (array_reverse(select_requests()) as $request) {
            $opportunity = $opportunities[$request['CoInvestmentOpportunityID']];
            $owner = $opportunity['UserID'] === $userId;
            if (!$owner && $request['CoInvestorID'] !== $userId) {
                continue;
            }
            $contact = null;
            if ($owner && $request['Status'] === 'Accepted') {
                $contact = $request['ContactDetails'] ?? $users[$request['CoInvestorID']]['Email'] ?? null;
            }
            $list[] = [
                'id' => $request['PartnershipRequestID'],
                'opportunityId' => $request['CoInvestmentOpportunityID'],
                'title' => $opportunity['Title'],
                'received' => $owner,
                'status' => $request['Status'],
                'statusText' => $request['Status'],
                'amount' => sar($request['ProposedContributionSAR']),
                'introduction' => $request['Introduction'],
                'contact' => $contact,
                'person' => $users[$owner ? $request['CoInvestorID'] : $opportunity['UserID']]['Name'] ?? '',
                'date' => date('Y-m-d', strtotime($request['CreatedAt'])),
            ];
        }
        $alerts = [];
        foreach (array_reverse(select_alerts($userId)) as $alert) {
            $alerts[] = ['message' => $alert['message'], 'title' => $alert['title']];
        }
        update_alerts_read($userId);
        sendJson(['requests' => $list, 'alerts' => $alerts]);
    } elseif (method() === 'POST') {
        $body = readJson();
        $id = (int) field($body, 'opportunityId');
        $contribution = field($body, 'ProposedContributionSAR');
        $introduction = field($body, 'Introduction');
        $contactDetails = field($body, 'ContactDetails');
        if (!validAmount($contribution) || (float) $contribution <= 0 || $introduction === '' || mb_strlen($introduction) > 2000) {
            sendError('Enter a positive proposed contribution and a brief introduction.');
        } elseif ((float) $contribution < minimumAmount('ProposedContributionSAR')) {
            sendError('The proposed contribution must be at least ' . sar(minimumAmount('ProposedContributionSAR')) . '.');
        } elseif ($contactDetails === '' || mb_strlen($contactDetails) > 100) {
            sendError('Enter the phone number or email the publisher should use to reach you.');
        }
        $opportunity = select_opportunity($id);
        if (!$opportunity || $opportunity['UserID'] === $userId) {
            sendError('You can only apply to another investor’s opportunity.', 403);
        }
        foreach (select_requests() as $request) {
            if ($request['CoInvestmentOpportunityID'] === $id && $request['CoInvestorID'] === $userId
                && $request['Status'] !== 'Rejected') {
                sendError('You already have an active request for this opportunity.', 409);
            }
        }
        insert_request($id, $userId, (float) $contribution, $introduction, $contactDetails);
        insert_alert($opportunity['UserID'], $opportunity['Title'], 'New partnership request');
        sendJson(['message' => 'Your partnership request was sent.'], 201);
    } elseif (method() === 'PUT') {
        $body = readJson();
        $id = (int) field($body, 'id');
        $decision = field($body, 'decision');
        $request = select_requests()[$id] ?? null;
        $opportunity = $request ? select_opportunity($request['CoInvestmentOpportunityID']) : null;
        if (!$opportunity || $opportunity['UserID'] !== $userId || $request['Status'] !== 'Pending'
            || !in_array($decision, ['Accepted', 'Rejected'], true)) {
            sendError('This request cannot be updated.', 409);
        }
        update_request_status($id, $decision);
        insert_alert($request['CoInvestorID'], $opportunity['Title'], 'Your partnership request was ' . strtolower($decision));
        sendJson(['message' => 'Partnership request ' . strtolower($decision) . '.']);
    }
    sendError('Use GET, POST or PUT.', 405);
}

//GET: all opportunities (or one with ?id=) and the newest alert
if (method() === 'GET') {
    $requests = select_requests();
    if (isset($_GET['id'])) {
        $item = select_opportunity((int) $_GET['id']);
        if (!$item) {
            sendError('Opportunity unavailable', 404);
        }
        sendJson(['opportunity' => opportunityCard($item, $userId, $requests)]);
    }
    $list = [];
    foreach (array_reverse(select_opportunities()) as $item) {
        $list[] = opportunityCard($item, $userId, $requests);
    }
    $alert = null;
    foreach (array_reverse(select_alerts($userId)) as $entry) {
        if (!$entry['Read']) {
            $alert = ['message' => $entry['message'], 'title' => $entry['title']];
            break;
        }
    }
    sendJson(['opportunities' => $list, 'alert' => $alert]);
} elseif (method() === 'DELETE') {
    // delete your own opportunity
    $item = ownOpportunity($userId);
    delete_opportunity($item['CoInvestmentOpportunityID']);
    sendJson(['message' => 'Your opportunity was deleted.']);
} elseif (method() === 'PUT') {
    //edit your own opportunity
    $item = ownOpportunity($userId);
    $record = checkedOpportunity(readJson(), $item);
    update_opportunity($item['CoInvestmentOpportunityID'], $record);
    sendJson(['id' => $item['CoInvestmentOpportunityID'], 'message' => 'Your opportunity was updated.']);
} elseif (method() === 'POST') {
    // publish a new opportunity
    $record = checkedOpportunity(readJson(), null);
    $id = insert_opportunity($record, $userId);
    sendJson(['id' => $id, 'message' => 'Your opportunity was published successfully.'], 201);
}
sendError('Use GET, POST, PUT or DELETE.', 405);
