CREATE DATABASE IF NOT EXISTS refad_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE refad_db;

-- residents and investors
CREATE TABLE IF NOT EXISTS users(
    UserID INT NOT NULL AUTO_INCREMENT,
    Name VARCHAR(120) NOT NULL,
    Email VARCHAR(254) NOT NULL,
    PasswordHash VARCHAR(255) NOT NULL,
    Role VARCHAR(20) NOT NULL,
    PRIMARY KEY (UserID),
    UNIQUE (Email)
);

-- resident suggestions
CREATE TABLE IF NOT EXISTS suggestions(
    ResidentSuggestionID INT NOT NULL AUTO_INCREMENT,
    Title VARCHAR(120) NOT NULL,
    Description TEXT NOT NULL,
    NeighborhoodID BIGINT NOT NULL,
    BusinessCategoryID INT NOT NULL,
    GuestIdentifier VARCHAR(64) NULL,
    AuthorKey VARCHAR(80) NOT NULL,
    SupportCount INT NOT NULL DEFAULT 0,
    CreatedAt DATETIME NOT NULL,
    PRIMARY KEY (ResidentSuggestionID)
);

-- who supported which suggestion
CREATE TABLE IF NOT EXISTS suggestion_supporters(
    ResidentSuggestionID INT NOT NULL,
    AuthorKey VARCHAR(80) NOT NULL,
    PRIMARY KEY (ResidentSuggestionID, AuthorKey),
    FOREIGN KEY (ResidentSuggestionID) REFERENCES suggestions(ResidentSuggestionID) ON DELETE CASCADE
);

-- co-investment opportunities
CREATE TABLE IF NOT EXISTS opportunities(
    CoInvestmentOpportunityID INT NOT NULL AUTO_INCREMENT,
    UserID INT NOT NULL,
    Title VARCHAR(120) NOT NULL,
    Description TEXT NOT NULL,
    PartnershipRequirements TEXT NULL,
    EstimatedStartupCapitalSAR DECIMAL(14,2) NOT NULL,
    AvailableBudgetSAR DECIMAL(14,2) NOT NULL,
    DesiredPartnerContributionSAR DECIMAL(14,2) NOT NULL,
    NeighborhoodID BIGINT NOT NULL,
    BusinessCategoryID INT NOT NULL,
    BusinessStage VARCHAR(30) NOT NULL,
    PlannedOpeningDate DATE NULL,
    ContactName VARCHAR(120) NULL,
    ContactPhone VARCHAR(30) NULL,
    ContactEmail VARCHAR(254) NULL,
    ContactMethod VARCHAR(30) NULL,
    CreatedAt DATETIME NOT NULL,
    PRIMARY KEY (CoInvestmentOpportunityID),
    FOREIGN KEY (UserID) REFERENCES users(UserID)
);

-- requests to join an opportunity
CREATE TABLE IF NOT EXISTS partnership_requests(
    PartnershipRequestID INT NOT NULL AUTO_INCREMENT,
    CoInvestmentOpportunityID INT NOT NULL,
    CoInvestorID INT NOT NULL,
    ProposedContributionSAR DECIMAL(14,2) NOT NULL,
    Introduction TEXT NOT NULL,
    ContactDetails VARCHAR(254) NULL,
    Status VARCHAR(20) NOT NULL DEFAULT 'Pending',
    CreatedAt DATETIME NOT NULL,
    DecidedAt DATETIME NULL,
    PRIMARY KEY (PartnershipRequestID),
    FOREIGN KEY (CoInvestmentOpportunityID) REFERENCES opportunities(CoInvestmentOpportunityID),
    FOREIGN KEY (CoInvestorID) REFERENCES users(UserID)
);

-- alerts shown on the co-investment page
CREATE TABLE IF NOT EXISTS partnership_alerts(
    AlertID INT NOT NULL AUTO_INCREMENT,
    UserID INT NOT NULL,
    Title VARCHAR(120) NOT NULL,
    Message VARCHAR(120) NOT NULL,
    IsRead BOOLEAN NOT NULL DEFAULT false,
    PRIMARY KEY (AlertID),
    FOREIGN KEY (UserID) REFERENCES users(UserID)
);

-- opportunities an investor saved to evaluate
CREATE TABLE IF NOT EXISTS saved_opportunities(
    UserID INT NOT NULL,
    OpportunityID VARCHAR(40) NOT NULL,
    Details TEXT NOT NULL,
    PRIMARY KEY (UserID, OpportunityID),
    FOREIGN KEY (UserID) REFERENCES users(UserID)
);

-- last discover search of each investor
CREATE TABLE IF NOT EXISTS discoveries(
    UserID INT NOT NULL,
    Results MEDIUMTEXT NOT NULL,
    PRIMARY KEY (UserID),
    FOREIGN KEY (UserID) REFERENCES users(UserID)
);

-- saved evaluations
CREATE TABLE IF NOT EXISTS evaluation_history(
    EvaluationHistoryID INT NOT NULL AUTO_INCREMENT,
    UserID INT NOT NULL,
    OpportunityID VARCHAR(40) NOT NULL,
    OpportunityLabel VARCHAR(200) NOT NULL,
    OperationType VARCHAR(20) NOT NULL,
    OperationData TEXT NOT NULL,
    OperationResult MEDIUMTEXT NOT NULL,
    CreatedAt DATETIME NOT NULL,
    PRIMARY KEY (EvaluationHistoryID),
    FOREIGN KEY (UserID) REFERENCES users(UserID)
);
