-- Coupon codes for the store. Amounts are in the primary currency (USD) and are
-- converted automatically when the customer shops in EUR / EGP / SAR / AED.
-- Re-runnable: deletes and recreates the codes below.
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRAN;

DELETE m FROM Discount_AppliedToCategories m JOIN Discount d ON d.Id = m.Discount_Id
 WHERE d.CouponCode IN ('SAVE10', 'NEON15', 'GAMES20', 'WELCOME5');
DELETE FROM Discount WHERE CouponCode IN ('SAVE10', 'NEON15', 'GAMES20', 'WELCOME5');

-- DiscountTypeId: 1 = order total, 5 = categories, 20 = order subtotal
-- DiscountLimitationId: 0 = unlimited, 25 = N times per customer
INSERT INTO Discount (Name, CouponCode, AdminComment, DiscountTypeId, UsePercentage, DiscountPercentage, DiscountAmount,
                      MaximumDiscountAmount, StartDateUtc, EndDateUtc, RequiresCouponCode, IsCumulative,
                      DiscountLimitationId, LimitationTimes, MaximumDiscountedQuantity, AppliedToSubCategories, IsActive, VendorId)
VALUES
 (N'$10 off any order', 'SAVE10', N'Fixed amount: $10 off the order total.', 1, 0, 0, 10, NULL, NULL, NULL, 1, 0, 0, 1, NULL, 0, 1, NULL),
 (N'15% off your order (max $25)', 'NEON15', N'Percentage: 15% off the order subtotal, capped at $25.', 20, 1, 15, 0, 25, NULL, NULL, 1, 0, 0, 1, NULL, 0, 1, NULL),
 (N'20% off all games (max $20)', 'GAMES20', N'Percentage on a category: 20% off Games, Game Keys and Game Accounts, capped at $20.', 5, 1, 20, 0, 20, NULL, NULL, 1, 0, 0, 1, NULL, 1, 1, NULL),
 (N'Welcome gift: $5 off', 'WELCOME5', N'Fixed amount: $5 off the order total, once per customer.', 1, 0, 0, 5, NULL, NULL, NULL, 1, 0, 25, 1, NULL, 0, 1, NULL);

INSERT INTO Discount_AppliedToCategories (Discount_Id, Category_Id)
SELECT d.Id, c.Id FROM Discount d CROSS JOIN Category c
 WHERE d.CouponCode = 'GAMES20' AND c.Name = N'Games';


COMMIT;
SELECT Id, CouponCode, DiscountTypeId, UsePercentage, DiscountPercentage, DiscountAmount, MaximumDiscountAmount, DiscountLimitationId
  FROM Discount ORDER BY Id;
