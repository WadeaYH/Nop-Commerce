-- Texts for the restyled PayPal payment step (English = 1, Arabic = 2).
SET NOCOUNT ON;
DECLARE @t TABLE (Name nvarchar(200), En nvarchar(max), Ar nvarchar(max));
INSERT INTO @t VALUES
(N'plugins.payments.paypalcommerce.pk.title', N'Pay securely', N'ادفع بأمان'),
(N'plugins.payments.paypalcommerce.pk.subtitle', N'Choose PayPal or a debit or credit card. PayPal handles the payment, so we never see your card.', N'اختر PayPal أو بطاقة خصم أو ائتمان. يتولى PayPal الدفع، لذلك لا نرى بيانات بطاقتك أبداً.'),
(N'plugins.payments.paypalcommerce.pk.testtitle', N'Test mode: no real money moves.', N'وضع التجربة: لا يتم تحويل أموال حقيقية.'),
(N'plugins.payments.paypalcommerce.pk.testtext', N'Do not use a real card. Log in with a PayPal sandbox buyer account, or use a test card from PayPal''s card generator.', N'لا تستخدم بطاقة حقيقية. سجّل الدخول بحساب مشتري تجريبي من PayPal، أو استخدم بطاقة تجريبية من مولّد بطاقات PayPal.'),
(N'plugins.payments.paypalcommerce.pk.perk1', N'Your code appears right after payment', N'يظهر الكود مباشرة بعد الدفع'),
(N'plugins.payments.paypalcommerce.pk.perk2', N'Charged in US dollars', N'يتم الدفع بالدولار الأمريكي'),
(N'plugins.payments.paypalcommerce.pk.perk3', N'Protected by PayPal', N'محمي من PayPal');
MERGE LocaleStringResource AS d
USING (SELECT Name, 1 AS LanguageId, En AS V FROM @t UNION ALL SELECT Name, 2, Ar FROM @t) AS s
ON d.ResourceName = s.Name AND d.LanguageId = s.LanguageId
WHEN MATCHED THEN UPDATE SET ResourceValue = s.V
WHEN NOT MATCHED THEN INSERT (ResourceName, ResourceValue, LanguageId) VALUES (s.Name, s.V, s.LanguageId);
UPDATE Setting SET Value = 'false' WHERE Name = 'paypalcommercesettings.styletagline';
SELECT COUNT(*) texts FROM LocaleStringResource WHERE ResourceName LIKE 'plugins.payments.paypalcommerce.pk.%';
