<?php
//database settings (xampp uses root with no password)
$db_host = getenv('DB_HOST') ?: 'localhost';
$db_port = getenv('DB_PORT') ?: '3306';
$db_name = getenv('DB_NAME') ?: 'refad_db';
$db_username = getenv('DB_USER') ?: 'root';
$db_password = getenv('DB_PASSWORD') ?: '';

// connect to mysql using PDO
function db_connection($host, $port, $dbname, $username, $password)
{
    $dsn = "mysql:host=$host;port=$port;dbname=$dbname;charset=utf8mb4";
    try {
        $conn = new PDO($dsn, $username, $password);
        $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        return $conn;
    } catch (PDOException $e) {
        error_log("Connection failed: " . $e->getMessage());
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        exit(json_encode(['error' => 'Could not connect to the database. Check the settings in includes/database.php.']));
    }
}

$conn = db_connection($db_host, $db_port, $db_name, $db_username, $db_password);

//the time now in saudi time
function db_now()
{
    return (new DateTime('now', new DateTimeZone('Asia/Riyadh')))->format('Y-m-d H:i:s');
}

// users
function select_user_by_email($email)
{
    $sql_query = "SELECT * FROM users WHERE Email = :email_value";
    $stmt = $GLOBALS["conn"]->prepare($sql_query);
    $stmt->bindParam("email_value", $email, PDO::PARAM_STR);
    $stmt->execute();
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($user) {
        return $user;
    }
    return null;
}

function select_all_users()
{
    $sql_query = "SELECT UserID, Name, Email, Role FROM users";
    $stmt = $GLOBALS["conn"]->prepare($sql_query);
    $stmt->execute();
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

function insert_user($name, $email, $password_hash, $role)
{
    if (select_user_by_email($email)) {
        return null;
    }
    $sql_query = "INSERT INTO users (Name, Email, PasswordHash, Role) VALUES(:name_value, :email_value, :hash_value, :role_value)";
    $stmt = $GLOBALS["conn"]->prepare($sql_query);
    $stmt->bindParam("name_value", $name, PDO::PARAM_STR);
    $stmt->bindParam("email_value", $email, PDO::PARAM_STR);
    $stmt->bindParam("hash_value", $password_hash, PDO::PARAM_STR);
    $stmt->bindParam("role_value", $role, PDO::PARAM_STR);
    $stmt->execute();
    return select_user_by_email($email);
}

function update_user($user_id, $name, $email)
{
    $sql_query = "UPDATE users SET Name = :name_value, Email = :email_value WHERE UserID = :id_value";
    $stmt = $GLOBALS["conn"]->prepare($sql_query);
    $stmt->bindParam("id_value", $user_id, PDO::PARAM_INT);
    $stmt->bindParam("name_value", $name, PDO::PARAM_STR);
    $stmt->bindParam("email_value", $email, PDO::PARAM_STR);
    $stmt->execute();
    return select_user_by_email($email);
}

//suggestions and who supported them
function select_suggestions()
{
    $stmt = $GLOBALS["conn"]->prepare("SELECT * FROM suggestions ORDER BY ResidentSuggestionID");
    $stmt->execute();
    $suggestions = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $row['Supporters'] = [];
        $suggestions[$row['ResidentSuggestionID']] = $row;
    }
    $stmt = $GLOBALS["conn"]->prepare("SELECT * FROM suggestion_supporters");
    $stmt->execute();
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
        if (isset($suggestions[$row['ResidentSuggestionID']])) {
            $suggestions[$row['ResidentSuggestionID']]['Supporters'][$row['AuthorKey']] = true;
        }
    }
    return $suggestions;
}

function insert_suggestion($title, $description, $area, $category, $guest, $author)
{
    $sql_query = "INSERT INTO suggestions (Title, Description, NeighborhoodID, BusinessCategoryID, GuestIdentifier, AuthorKey, SupportCount, CreatedAt)
                  VALUES(:title_value, :description_value, :area_value, :category_value, :guest_value, :author_value, 0, :date_value)";
    $date = db_now();
    $stmt = $GLOBALS["conn"]->prepare($sql_query);
    $stmt->bindParam("title_value", $title, PDO::PARAM_STR);
    $stmt->bindParam("description_value", $description, PDO::PARAM_STR);
    $stmt->bindParam("area_value", $area, PDO::PARAM_INT);
    $stmt->bindParam("category_value", $category, PDO::PARAM_INT);
    $stmt->bindParam("guest_value", $guest, $guest === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
    $stmt->bindParam("author_value", $author, PDO::PARAM_STR);
    $stmt->bindParam("date_value", $date, PDO::PARAM_STR);
    $stmt->execute();
    return (int) $GLOBALS["conn"]->lastInsertId();
}

function update_suggestion($suggestion_id, $title, $description, $area, $category)
{
    $sql_query = "UPDATE suggestions SET Title = :title_value, Description = :description_value, NeighborhoodID = :area_value, BusinessCategoryID = :category_value
                  WHERE ResidentSuggestionID = :id_value";
    $stmt = $GLOBALS["conn"]->prepare($sql_query);
    $stmt->bindParam("id_value", $suggestion_id, PDO::PARAM_INT);
    $stmt->bindParam("title_value", $title, PDO::PARAM_STR);
    $stmt->bindParam("description_value", $description, PDO::PARAM_STR);
    $stmt->bindParam("area_value", $area, PDO::PARAM_INT);
    $stmt->bindParam("category_value", $category, PDO::PARAM_INT);
    $stmt->execute();
}

function delete_suggestion($suggestion_id)
{
    $stmt = $GLOBALS["conn"]->prepare("DELETE FROM suggestions WHERE ResidentSuggestionID = :id_value");
    $stmt->bindParam("id_value", $suggestion_id, PDO::PARAM_INT);
    $stmt->execute();
    return $stmt->rowCount() == 1;
}

// add a supporter and return the new count
function insert_supporter($suggestion_id, $author)
{
    $stmt = $GLOBALS["conn"]->prepare("INSERT INTO suggestion_supporters (ResidentSuggestionID, AuthorKey) VALUES(:id_value, :author_value)");
    $stmt->bindParam("id_value", $suggestion_id, PDO::PARAM_INT);
    $stmt->bindParam("author_value", $author, PDO::PARAM_STR);
    $stmt->execute();

    $stmt = $GLOBALS["conn"]->prepare("UPDATE suggestions SET SupportCount = SupportCount + 1 WHERE ResidentSuggestionID = :id_value");
    $stmt->bindParam("id_value", $suggestion_id, PDO::PARAM_INT);
    $stmt->execute();

    $stmt = $GLOBALS["conn"]->prepare("SELECT SupportCount FROM suggestions WHERE ResidentSuggestionID = :id_value");
    $stmt->bindParam("id_value", $suggestion_id, PDO::PARAM_INT);
    $stmt->execute();
    return (int) $stmt->fetchColumn();
}

function db_amounts($row, $columns)
{
    foreach ($columns as $column) {
        $row[$column] = (float) $row[$column];
    }
    return $row;
}

const OPPORTUNITY_AMOUNTS = ['EstimatedStartupCapitalSAR', 'AvailableBudgetSAR', 'DesiredPartnerContributionSAR'];

//co-investment opportunities
function select_opportunities()
{
    $stmt = $GLOBALS["conn"]->prepare("SELECT * FROM opportunities ORDER BY CoInvestmentOpportunityID");
    $stmt->execute();
    $opportunities = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $opportunities[$row['CoInvestmentOpportunityID']] = db_amounts($row, OPPORTUNITY_AMOUNTS);
    }
    return $opportunities;
}

function select_opportunity($id)
{
    $stmt = $GLOBALS["conn"]->prepare("SELECT * FROM opportunities WHERE CoInvestmentOpportunityID = :id_value");
    $stmt->bindParam("id_value", $id, PDO::PARAM_INT);
    $stmt->execute();
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($row) {
        return db_amounts($row, OPPORTUNITY_AMOUNTS);
    }
    return null;
}

function opportunity_values($record)
{
    return [
        'title_value' => $record['Title'],
        'description_value' => $record['Description'],
        'requirements_value' => $record['PartnershipRequirements'] ?? null,
        'capital_value' => $record['EstimatedStartupCapitalSAR'],
        'budget_value' => $record['AvailableBudgetSAR'],
        'contribution_value' => $record['DesiredPartnerContributionSAR'],
        'area_value' => $record['NeighborhoodID'],
        'category_value' => $record['BusinessCategoryID'],
        'stage_value' => $record['BusinessStage'],
        'opening_value' => ($record['PlannedOpeningDate'] ?? '') === '' ? null : $record['PlannedOpeningDate'],
        'contact_name_value' => $record['ContactName'] ?? null,
        'contact_phone_value' => $record['ContactPhone'] ?? null,
        'contact_email_value' => $record['ContactEmail'] ?? null,
        'contact_method_value' => $record['ContactMethod'] ?? null,
    ];
}

function insert_opportunity($record, $user_id)
{
    $sql_query = "INSERT INTO opportunities (UserID, Title, Description, PartnershipRequirements, EstimatedStartupCapitalSAR,
                      AvailableBudgetSAR, DesiredPartnerContributionSAR, NeighborhoodID, BusinessCategoryID, BusinessStage,
                      PlannedOpeningDate, ContactName, ContactPhone, ContactEmail, ContactMethod, CreatedAt)
                  VALUES(:user_value, :title_value, :description_value, :requirements_value, :capital_value,
                      :budget_value, :contribution_value, :area_value, :category_value, :stage_value,
                      :opening_value, :contact_name_value, :contact_phone_value, :contact_email_value, :contact_method_value, :date_value)";
    $values = opportunity_values($record);
    $values['user_value'] = $user_id;
    $values['date_value'] = db_now();
    $stmt = $GLOBALS["conn"]->prepare($sql_query);
    $stmt->execute($values);
    return (int) $GLOBALS["conn"]->lastInsertId();
}

function update_opportunity($opportunity_id, $record)
{
    $sql_query = "UPDATE opportunities SET Title = :title_value, Description = :description_value, PartnershipRequirements = :requirements_value,
                      EstimatedStartupCapitalSAR = :capital_value, AvailableBudgetSAR = :budget_value, DesiredPartnerContributionSAR = :contribution_value,
                      NeighborhoodID = :area_value, BusinessCategoryID = :category_value, BusinessStage = :stage_value,
                      PlannedOpeningDate = :opening_value, ContactName = :contact_name_value, ContactPhone = :contact_phone_value,
                      ContactEmail = :contact_email_value, ContactMethod = :contact_method_value
                  WHERE CoInvestmentOpportunityID = :id_value";
    $values = opportunity_values($record);
    $values['id_value'] = $opportunity_id;
    $stmt = $GLOBALS["conn"]->prepare($sql_query);
    $stmt->execute($values);
}

function delete_opportunity($opportunity_id)
{
    $conn = $GLOBALS["conn"];
    $conn->beginTransaction();
    try {
        $stmt = $conn->prepare("DELETE FROM partnership_requests WHERE CoInvestmentOpportunityID = :id_value");
        $stmt->bindParam("id_value", $opportunity_id, PDO::PARAM_INT);
        $stmt->execute();
        $stmt = $conn->prepare("DELETE FROM opportunities WHERE CoInvestmentOpportunityID = :id_value");
        $stmt->bindParam("id_value", $opportunity_id, PDO::PARAM_INT);
        $stmt->execute();
        $conn->commit();
        return $stmt->rowCount() == 1;
    } catch (PDOException $e) {
        $conn->rollBack();
        throw $e;
    }
}

// partnership requests
function select_requests()
{
    $stmt = $GLOBALS["conn"]->prepare("SELECT * FROM partnership_requests ORDER BY PartnershipRequestID");
    $stmt->execute();
    $requests = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $requests[$row['PartnershipRequestID']] = db_amounts($row, ['ProposedContributionSAR']);
    }
    return $requests;
}

function insert_request($opportunity_id, $user_id, $contribution, $introduction, $contact_details)
{
    $sql_query = "INSERT INTO partnership_requests (CoInvestmentOpportunityID, CoInvestorID, ProposedContributionSAR, Introduction, ContactDetails, Status, CreatedAt)
                  VALUES(:opportunity_value, :user_value, :contribution_value, :introduction_value, :contact_value, 'Pending', :date_value)";
    $date = db_now();
    $stmt = $GLOBALS["conn"]->prepare($sql_query);
    $stmt->bindParam("opportunity_value", $opportunity_id, PDO::PARAM_INT);
    $stmt->bindParam("user_value", $user_id, PDO::PARAM_INT);
    $stmt->bindParam("contribution_value", $contribution, PDO::PARAM_STR);
    $stmt->bindParam("introduction_value", $introduction, PDO::PARAM_STR);
    $stmt->bindParam("contact_value", $contact_details, PDO::PARAM_STR);
    $stmt->bindParam("date_value", $date, PDO::PARAM_STR);
    $stmt->execute();
    return (int) $GLOBALS["conn"]->lastInsertId();
}

function update_request_status($request_id, $status)
{
    $sql_query = "UPDATE partnership_requests SET Status = :status_value, DecidedAt = :date_value WHERE PartnershipRequestID = :id_value";
    $date = db_now();
    $stmt = $GLOBALS["conn"]->prepare($sql_query);
    $stmt->bindParam("id_value", $request_id, PDO::PARAM_INT);
    $stmt->bindParam("status_value", $status, PDO::PARAM_STR);
    $stmt->bindParam("date_value", $date, PDO::PARAM_STR);
    $stmt->execute();
    return $stmt->rowCount() == 1;
}

//alerts for the investor
function select_alerts($user_id)
{
    $sql_query = "SELECT Title AS title, Message AS message, IsRead FROM partnership_alerts WHERE UserID = :user_value ORDER BY AlertID";
    $stmt = $GLOBALS["conn"]->prepare($sql_query);
    $stmt->bindParam("user_value", $user_id, PDO::PARAM_INT);
    $stmt->execute();
    $alerts = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $alerts[] = ['title' => $row['title'], 'message' => $row['message'], 'Read' => (bool) $row['IsRead']];
    }
    return $alerts;
}

function insert_alert($user_id, $title, $message)
{
    $stmt = $GLOBALS["conn"]->prepare("INSERT INTO partnership_alerts (UserID, Title, Message, IsRead) VALUES(:user_value, :title_value, :message_value, false)");
    $stmt->bindParam("user_value", $user_id, PDO::PARAM_INT);
    $stmt->bindParam("title_value", $title, PDO::PARAM_STR);
    $stmt->bindParam("message_value", $message, PDO::PARAM_STR);
    $stmt->execute();
}

function update_alerts_read($user_id)
{
    $stmt = $GLOBALS["conn"]->prepare("UPDATE partnership_alerts SET IsRead = true WHERE UserID = :user_value");
    $stmt->bindParam("user_value", $user_id, PDO::PARAM_INT);
    $stmt->execute();
}

// opportunities the investor saved to evaluate
function select_saved_opportunities($user_id)
{
    $stmt = $GLOBALS["conn"]->prepare("SELECT OpportunityID, Details FROM saved_opportunities WHERE UserID = :user_value");
    $stmt->bindParam("user_value", $user_id, PDO::PARAM_INT);
    $stmt->execute();
    $saved = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $saved[$row['OpportunityID']] = json_decode($row['Details'], true);
    }
    return $saved;
}

function insert_saved_opportunity($user_id, $opportunity_id, $details)
{
    $sql_query = "REPLACE INTO saved_opportunities (UserID, OpportunityID, Details) VALUES(:user_value, :id_value, :details_value)";
    $details = json_encode($details, JSON_UNESCAPED_UNICODE);
    $stmt = $GLOBALS["conn"]->prepare($sql_query);
    $stmt->bindParam("user_value", $user_id, PDO::PARAM_INT);
    $stmt->bindParam("id_value", $opportunity_id, PDO::PARAM_STR);
    $stmt->bindParam("details_value", $details, PDO::PARAM_STR);
    $stmt->execute();
}

function delete_saved_opportunity($user_id, $opportunity_id)
{
    $stmt = $GLOBALS["conn"]->prepare("DELETE FROM saved_opportunities WHERE UserID = :user_value AND OpportunityID = :id_value");
    $stmt->bindParam("user_value", $user_id, PDO::PARAM_INT);
    $stmt->bindParam("id_value", $opportunity_id, PDO::PARAM_STR);
    $stmt->execute();
}

//last discover search of the investor
function select_discovery($user_id)
{
    $stmt = $GLOBALS["conn"]->prepare("SELECT Results FROM discoveries WHERE UserID = :user_value");
    $stmt->bindParam("user_value", $user_id, PDO::PARAM_INT);
    $stmt->execute();
    $results = $stmt->fetchColumn();
    if ($results) {
        return json_decode($results, true);
    }
    return null;
}

function insert_discovery($user_id, $results)
{
    $results = json_encode($results, JSON_UNESCAPED_UNICODE);
    $stmt = $GLOBALS["conn"]->prepare("REPLACE INTO discoveries (UserID, Results) VALUES(:user_value, :results_value)");
    $stmt->bindParam("user_value", $user_id, PDO::PARAM_INT);
    $stmt->bindParam("results_value", $results, PDO::PARAM_STR);
    $stmt->execute();
}

// evaluation history
function select_evaluation_history($user_id)
{
    $stmt = $GLOBALS["conn"]->prepare("SELECT * FROM evaluation_history WHERE UserID = :user_value ORDER BY EvaluationHistoryID");
    $stmt->bindParam("user_value", $user_id, PDO::PARAM_INT);
    $stmt->execute();
    $history = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $row['OperationData'] = json_decode($row['OperationData'], true);
        $row['OperationResult'] = json_decode($row['OperationResult'], true);
        $history[$row['EvaluationHistoryID']] = $row;
    }
    return $history;
}

function insert_evaluation($user_id, $record)
{
    $sql_query = "INSERT INTO evaluation_history (UserID, OpportunityID, OpportunityLabel, OperationType, OperationData, OperationResult, CreatedAt)
                  VALUES(:user_value, :opportunity_value, :label_value, :type_value, :data_value, :result_value, :date_value)";
    $data = json_encode($record['OperationData'], JSON_UNESCAPED_UNICODE);
    $result = json_encode($record['OperationResult'], JSON_UNESCAPED_UNICODE);
    $date = db_now();
    $stmt = $GLOBALS["conn"]->prepare($sql_query);
    $stmt->bindParam("user_value", $user_id, PDO::PARAM_INT);
    $stmt->bindParam("opportunity_value", $record['OpportunityID'], PDO::PARAM_STR);
    $stmt->bindParam("label_value", $record['OpportunityLabel'], PDO::PARAM_STR);
    $stmt->bindParam("type_value", $record['OperationType'], PDO::PARAM_STR);
    $stmt->bindParam("data_value", $data, PDO::PARAM_STR);
    $stmt->bindParam("result_value", $result, PDO::PARAM_STR);
    $stmt->bindParam("date_value", $date, PDO::PARAM_STR);
    $stmt->execute();
    return (int) $GLOBALS["conn"]->lastInsertId();
}

function delete_evaluation($user_id, $evaluation_id)
{
    $stmt = $GLOBALS["conn"]->prepare("DELETE FROM evaluation_history WHERE UserID = :user_value AND EvaluationHistoryID = :id_value");
    $stmt->bindParam("user_value", $user_id, PDO::PARAM_INT);
    $stmt->bindParam("id_value", $evaluation_id, PDO::PARAM_INT);
    $stmt->execute();
}
