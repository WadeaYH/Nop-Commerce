-- Arabic texts for the PDF invoice, plus the invoice's own extra texts (English = 1, Arabic = 2).
SET NOCOUNT ON;
DECLARE @ar TABLE (Name nvarchar(200), V nvarchar(400));
INSERT INTO @ar VALUES
(N'pdf.address', N'العنوان'), (N'pdf.address.company', N'الشركة'), (N'pdf.address.fax', N'الفاكس'), (N'pdf.address.name', N'الاسم'),
(N'pdf.address.paymentmethod', N'طريقة الدفع'), (N'pdf.address.phone', N'الهاتف'), (N'pdf.address.shippingmethod', N'طريقة التسليم'),
(N'pdf.address.vatnumber', N'الرقم الضريبي'), (N'pdf.address2', N'العنوان 2'), (N'pdf.addressline', N'العنوان'),
(N'pdf.billinginformation', N'معلومات الفوترة'), (N'pdf.discount', N'الخصم'), (N'pdf.giftcardinfo', N'بطاقة هدية ({0})'),
(N'pdf.order', N'طلب رقم {0}'), (N'pdf.orderdate', N'التاريخ'), (N'pdf.ordernotes', N'ملاحظات الطلب'), (N'pdf.ordertotal', N'الإجمالي'),
(N'pdf.paymentmethodadditionalfee', N'رسوم طريقة الدفع'), (N'pdf.pickuppoint', N'نقطة الاستلام'),
(N'pdf.product.name', N'المنتج'), (N'pdf.product.price', N'السعر'), (N'pdf.product.quantity', N'الكمية'), (N'pdf.product.sku', N'رمز المنتج'),
(N'pdf.product.stockquantity', N'الكمية المتوفرة'), (N'pdf.product.total', N'المجموع'), (N'pdf.product.vendorname', N'البائع'), (N'pdf.product.weight', N'الوزن'),
(N'pdf.rewardpoints', N'{0} نقطة مكافأة'), (N'pdf.shipment', N'شحنة رقم {0}'), (N'pdf.shipping', N'الشحن'),
(N'pdf.shippinginformation', N'معلومات الشحن'), (N'pdf.subtotal', N'المجموع الفرعي'), (N'pdf.tax', N'الضريبة'), (N'pdf.taxrate', N'ضريبة {0}%');
UPDATE d SET ResourceValue = a.V FROM LocaleStringResource d JOIN @ar a ON d.ResourceName = a.Name WHERE d.LanguageId = 2;
INSERT INTO LocaleStringResource (ResourceName, ResourceValue, LanguageId)
SELECT a.Name, a.V, 2 FROM @ar a WHERE NOT EXISTS (SELECT 1 FROM LocaleStringResource d WHERE d.ResourceName = a.Name AND d.LanguageId = 2);

DECLARE @t TABLE (Name nvarchar(200), En nvarchar(400), Ar nvarchar(400));
INSERT INTO @t VALUES
(N'pixelkeys.pdf.invoice', N'INVOICE', N'فاتورة'),
(N'pixelkeys.pdf.orderdetails', N'Order details', N'تفاصيل الطلب'),
(N'pixelkeys.pdf.digitaldelivery', N'Instant digital delivery', N'تسليم رقمي فوري'),
(N'pixelkeys.pdf.thanks', N'Thanks for playing with us! Your codes are waiting on your order page.', N'شكراً لأنك تلعب معنا! رموزك في صفحة طلبك.'),
(N'pixelkeys.pdf.storename', N'YOUR STORE', N'YOUR STORE');
MERGE LocaleStringResource AS d
USING (SELECT Name, 1 AS LanguageId, En AS V FROM @t UNION ALL SELECT Name, 2, Ar FROM @t) AS s
ON d.ResourceName = s.Name AND d.LanguageId = s.LanguageId
WHEN MATCHED THEN UPDATE SET ResourceValue = s.V
WHEN NOT MATCHED THEN INSERT (ResourceName, ResourceValue, LanguageId) VALUES (s.Name, s.V, s.LanguageId);

-- show the store logo on invoices
UPDATE Setting SET Value = (SELECT Value FROM Setting WHERE Name = 'storeinformationsettings.logopictureid') WHERE Name = 'pdfsettings.logopictureid';
SELECT COUNT(*) arabic_pdf_texts FROM LocaleStringResource WHERE LanguageId = 2 AND ResourceName LIKE 'pdf.%' AND ResourceValue LIKE N'%[ء-ي]%';
