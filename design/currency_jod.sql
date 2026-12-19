-- Jordanian Dinar as a store currency (rate per 1 USD).
IF NOT EXISTS (SELECT 1 FROM Currency WHERE CurrencyCode = 'JOD')
INSERT INTO Currency (Name, CurrencyCode, Rate, DisplayLocale, CustomFormatting, LimitedToStores, Published, DisplayOrder, CreatedOnUtc, UpdatedOnUtc, RoundingTypeId)
VALUES ('Jordanian Dinar', 'JOD', 0.7090, '', '#,##0.000 ''JOD''', 0, 1, 6, GETUTCDATE(), GETUTCDATE(), 0);
