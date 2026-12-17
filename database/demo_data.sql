-- demo data, every account password is Demo@1234 (this empties the tables first)
SET NAMES utf8mb4;
USE refad_db;

DELETE FROM suggestion_supporters;
DELETE FROM suggestions;
DELETE FROM partnership_alerts;
DELETE FROM partnership_requests;
DELETE FROM saved_opportunities;
DELETE FROM discoveries;
DELETE FROM evaluation_history;
DELETE FROM opportunities;
DELETE FROM users;
ALTER TABLE suggestions AUTO_INCREMENT = 1;
ALTER TABLE partnership_alerts AUTO_INCREMENT = 1;
ALTER TABLE partnership_requests AUTO_INCREMENT = 1;
ALTER TABLE evaluation_history AUTO_INCREMENT = 1;
ALTER TABLE opportunities AUTO_INCREMENT = 1;
ALTER TABLE users AUTO_INCREMENT = 1;

INSERT INTO users (UserID, Name, Email, PasswordHash, Role) VALUES
(1, 'Faisal Al-Ghamdi', 'faisal.investor@example.com', '$2y$10$lU1KolE9Utpbo6uDAh.OAORrgxBqjSRTiG.XioK9Rhqm66nDxrQAS', 'Investor'),
(2, 'Noura Al-Harbi', 'noura.investor@example.com', '$2y$10$lU1KolE9Utpbo6uDAh.OAORrgxBqjSRTiG.XioK9Rhqm66nDxrQAS', 'Investor'),
(3, 'Khalid Bakr', 'khalid.investor@example.com', '$2y$10$lU1KolE9Utpbo6uDAh.OAORrgxBqjSRTiG.XioK9Rhqm66nDxrQAS', 'Investor'),
(4, 'Sara Al-Zahrani', 'sara.resident@example.com', '$2y$10$lU1KolE9Utpbo6uDAh.OAORrgxBqjSRTiG.XioK9Rhqm66nDxrQAS', 'Resident'),
(5, 'Abdullah Al-Qahtani', 'abdullah.resident@example.com', '$2y$10$lU1KolE9Utpbo6uDAh.OAORrgxBqjSRTiG.XioK9Rhqm66nDxrQAS', 'Resident'),
(6, 'Reem Al-Otaibi', 'reem.resident@example.com', '$2y$10$lU1KolE9Utpbo6uDAh.OAORrgxBqjSRTiG.XioK9Rhqm66nDxrQAS', 'Resident'),
(7, 'Mohammed Basaleh', 'mohammed.resident@example.com', '$2y$10$lU1KolE9Utpbo6uDAh.OAORrgxBqjSRTiG.XioK9Rhqm66nDxrQAS', 'Resident'),
(8, 'Lama Fallatah', 'lama.resident@example.com', '$2y$10$lU1KolE9Utpbo6uDAh.OAORrgxBqjSRTiG.XioK9Rhqm66nDxrQAS', 'Resident'),
(9, 'Huda Al-Shehri', 'huda.resident@example.com', '$2y$10$lU1KolE9Utpbo6uDAh.OAORrgxBqjSRTiG.XioK9Rhqm66nDxrQAS', 'Resident');

INSERT INTO suggestions (ResidentSuggestionID, Title, Description, NeighborhoodID, BusinessCategoryID, GuestIdentifier, AuthorKey, SupportCount, CreatedAt) VALUES
(1, 'A quiet café for families near Al-Balad', 'Visitors and families walking through Al-Balad have almost nowhere calm to sit. A café with shaded seating and local coffee would be busy all day.', 5, 1, NULL, 'user-4', 5, '2026-12-14 09:20:00'),
(2, 'Specialty coffee shop with study space in Al Zahra', 'Many students live around here and study in noisy places. We need a café with Wi-Fi, power sockets and a quiet corner.', 3, 1, NULL, 'user-5', 4, '2026-12-13 17:05:00'),
(3, 'Fresh bakery open from early morning', 'The closest bakery is a long drive away. A neighborhood bakery open from 5 AM would help every family on this street.', 4, 3, NULL, 'user-6', 3, '2026-12-12 07:40:00'),
(4, 'Neighborhood café in Al Rawdah', 'We would love a friendly café where neighbors can meet after work, with seating outside in the evening.', 1, 1, NULL, 'user-7', 4, '2026-12-11 19:30:00'),
(5, 'Licensed daycare center for working parents', 'Working parents in Al Rawdah struggle to find a trusted daycare close to home. A licensed center with trained staff is badly needed.', 1, 2, NULL, 'user-8', 5, '2026-12-10 12:15:00'),
(6, 'Daycare center in Al Salamah', 'There are many young families here but no daycare nearby. Even a small center with a safe play area would help.', 2, 2, NULL, 'user-4', 3, '2026-12-09 10:00:00'),
(7, 'Bakery with fresh bread and pastries', 'A small bakery selling fresh bread and traditional pastries would be popular in the mornings.', 2, 3, NULL, 'user-5', 2, '2026-12-08 08:10:00'),
(8, 'Bakery near the main road in Al Zahra', 'A bakery on the main road would be easy to reach for people going to work.', 3, 3, 'demo01', 'guest-demo01', 3, '2026-12-07 14:25:00'),
(9, 'Café with outdoor seating in Al Samer', 'The area has wide pavements and nice weather in the evening. A café with outdoor seating would suit it.', 4, 1, NULL, 'user-6', 2, '2026-12-06 18:45:00'),
(10, 'Traditional bakery in the old town', 'A traditional bakery would add to the character of Al-Balad and serve both residents and tourists.', 5, 3, NULL, 'user-7', 3, '2026-12-05 09:00:00'),
(11, '24-hour pharmacy in Al Zahra', 'At night we have to drive far to find an open pharmacy. A 24-hour pharmacy would be a real help for families.', 3, 9, NULL, 'user-8', 2, '2026-12-04 21:10:00'),
(12, 'Affordable gym for the neighborhood', 'Residents would like a gym with separate times for men and women at a fair monthly price.', 4, 10, NULL, 'user-4', 2, '2026-12-03 16:30:00'),
(13, 'Supermarket in Az Zomorod', 'We need a medium-size supermarket close to the homes so we do not drive for daily groceries.', 10200018001, 5, NULL, 'user-5', 1, '2026-12-02 11:50:00'),
(14, 'Pharmacy near the Al Rawdah park', 'A pharmacy beside the park would help elderly residents who walk there every day.', 1, 9, 'demo02', 'guest-demo02', 2, '2026-12-01 13:35:00');

INSERT INTO suggestion_supporters (ResidentSuggestionID, AuthorKey) VALUES
(1, 'user-5'),
(1, 'user-6'),
(1, 'user-7'),
(1, 'user-8'),
(1, 'guest-demo03'),
(2, 'user-4'),
(2, 'user-6'),
(2, 'user-8'),
(2, 'guest-demo03'),
(3, 'user-4'),
(3, 'user-5'),
(3, 'user-7'),
(4, 'user-4'),
(4, 'user-5'),
(4, 'user-6'),
(4, 'user-8'),
(5, 'user-4'),
(5, 'user-5'),
(5, 'user-6'),
(5, 'user-7'),
(5, 'guest-demo04'),
(6, 'user-6'),
(6, 'user-7'),
(6, 'user-8'),
(7, 'user-4'),
(7, 'user-7'),
(8, 'user-4'),
(8, 'user-5'),
(8, 'user-6'),
(9, 'user-7'),
(9, 'user-8'),
(10, 'user-4'),
(10, 'user-5'),
(10, 'user-6'),
(11, 'user-4'),
(11, 'user-5'),
(12, 'user-5'),
(12, 'user-8'),
(13, 'user-6'),
(14, 'user-4'),
(14, 'user-7');

INSERT INTO opportunities (CoInvestmentOpportunityID, UserID, Title, Description, PartnershipRequirements, EstimatedStartupCapitalSAR, AvailableBudgetSAR, DesiredPartnerContributionSAR, NeighborhoodID, BusinessCategoryID, BusinessStage, PlannedOpeningDate, ContactName, ContactPhone, ContactEmail, ContactMethod, CreatedAt) VALUES
(1, 1, 'Specialty café in Al-Balad historic district', 'We are opening a specialty café in a restored building in Al-Balad. The site is near the main visitor route and has a ground-floor terrace. Residents have asked for exactly this kind of place.', 'A partner who can invest in equipment and has experience in food and beverage. Profits shared by contribution.', 180000, 100000, 80000, 5, 1, 'Planning', '2027-03-01', 'Faisal Al-Ghamdi', '+966 50 123 4567', 'faisal.investor@example.com', 'WhatsApp', '2026-12-10 10:00:00'),
(2, 2, 'Neighborhood bakery in Al Samer', 'A small bakery producing fresh bread and pastries every morning for the Al Samer area. The shop is a short walk from the main street.', 'A partner with supply-chain or bakery experience. Monthly financial reporting expected.', 120000, 70000, 50000, 4, 3, 'Idea', '2027-04-15', 'Noura Al-Harbi', '+966 55 234 5678', 'noura.investor@example.com', 'Email', '2026-12-09 11:30:00'),
(3, 3, 'Licensed daycare center in Al Rawdah', 'A licensed daycare center for children aged 1 to 5, with a safe play area and trained staff. Strong demand from working parents.', 'A partner who can contribute capital for the fit-out and licensing. A long-term partnership is preferred.', 250000, 150000, 100000, 1, 2, 'In development', '2027-02-10', 'Khalid Bakr', '+966 56 345 6789', 'khalid.investor@example.com', 'Phone', '2026-12-08 09:15:00'),
(4, 1, '24-hour pharmacy in Al Zahra', 'A pharmacy open around the clock in Al Zahra. The pharmacist is already hired and the premises are under negotiation.', 'A partner who can invest capital. No day-to-day role is required.', 300000, 180000, 120000, 3, 9, 'Planning', '2027-05-01', 'Faisal Al-Ghamdi', '+966 50 123 4567', 'faisal.investor@example.com', 'Phone', '2026-12-11 15:45:00');

INSERT INTO partnership_requests (PartnershipRequestID, CoInvestmentOpportunityID, CoInvestorID, ProposedContributionSAR, Introduction, ContactDetails, Status, CreatedAt, DecidedAt) VALUES
(1, 1, 2, 50000, 'I run two cafés in Jeddah and would like to partner on the equipment side. I can also help with suppliers.', 'noura.investor@example.com', 'Pending', '2026-12-13 12:00:00', NULL),
(2, 1, 3, 40000, 'I am interested in the Al-Balad area and can join with a smaller contribution.', '+966 56 345 6789', 'Rejected', '2026-12-11 09:30:00', '2026-12-12 10:00:00'),
(3, 2, 1, 30000, 'I have experience with food businesses and would like to join this bakery project.', '+966 50 123 4567', 'Accepted', '2026-12-10 14:00:00', '2026-12-11 16:20:00'),
(4, 3, 2, 60000, 'I am looking for a long-term education-related investment and this project fits well.', 'noura.investor@example.com', 'Pending', '2026-12-14 08:45:00', NULL);

INSERT INTO partnership_alerts (UserID, Title, Message, IsRead) VALUES
(1, 'Specialty café in Al-Balad historic district', 'New partnership request', 0),
(3, 'Licensed daycare center in Al Rawdah', 'New partnership request', 0),
(3, 'Specialty café in Al-Balad historic district', 'Your partnership request was rejected', 1),
(1, 'Neighborhood bakery in Al Samer', 'Your partnership request was accepted', 1);
