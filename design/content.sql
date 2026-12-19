SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRAN;
DECLARE @ar int = (SELECT Id FROM Language WHERE UniqueSeoCode='ar'), @id int;
SET @id = (SELECT Id FROM Topic WHERE SystemName=N'HomepageText');
UPDATE Topic SET Title=N'', Body=N'<div class="nd-hero">
<h2>Level up <span>instantly</span>.</h2>
<p>Game keys, in-game currency, streaming subscriptions and gift cards, delivered to your inbox in seconds at the best prices online.</p>
<div class="nd-cta"><a href="/game-keys">Browse game keys</a><a class="nd-ghost" href="/in-game-currency">Top up now</a></div>
</div>
<div class="nd-perks">
<div><strong>Instant delivery</strong>Codes arrive in seconds, 24/7.</div>
<div><strong>Secure checkout</strong>Protected payments in 5 currencies.</div>
<div><strong>Best prices</strong>Up to 80% off official store prices.</div>
<div><strong>Real support</strong>Help in Arabic and English, every day.</div>
</div<div class="nd-promo"><span class="nd-promo-label">Promo codes</span><span><code>NEON15</code> 15% off your order</span><span><code>SAVE10</code> $10 off</span><span><code>GAMES20</code> 20% off all games</span><span><code>WELCOME5</code> $5 off your first order</span></div>
</div>' WHERE Id=@id;
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Topic' AND LocaleKey=N'Title' AND EntityId=@id;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (@id, @ar, N'Topic', N'Title', N'');
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Topic' AND LocaleKey=N'Body' AND EntityId=@id;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (@id, @ar, N'Topic', N'Body', N'<div class="nd-hero">
<h2>ارفع مستواك <span>فوراً</span>.</h2>
<p>مفاتيح ألعاب وعملات داخل الألعاب واشتراكات منصات البث وبطاقات الهدايا، تصلك خلال ثوانٍ وبأفضل الأسعار.</p>
<div class="nd-cta"><a href="/game-keys">تصفح مفاتيح الألعاب</a><a class="nd-ghost" href="/in-game-currency">اشحن الآن</a></div>
</div>
<div class="nd-perks">
<div><strong>تسليم فوري</strong>تصلك الأكواد خلال ثوانٍ على مدار الساعة.</div>
<div><strong>دفع آمن</strong>دفع محمي بخمس عملات.</div>
<div><strong>أفضل الأسعار</strong>خصومات تصل إلى 80% عن أسعار المتاجر الرسمية.</div>
<div><strong>دعم حقيقي</strong>مساعدة بالعربية والإنجليزية كل يوم.</div>
</div<div class="nd-promo"><span class="nd-promo-label">أكواد الخصم</span><span><code>NEON15</code> خصم 15% على طلبك</span><span><code>SAVE10</code> خصم 10$</span><span><code>GAMES20</code> خصم 20% على جميع الألعاب</span><span><code>WELCOME5</code> خصم 5$ على أول طلب</span></div>
</div>');
SET @id = (SELECT Id FROM Topic WHERE SystemName=N'AboutUs');
UPDATE Topic SET Title=N'About us', Body=N'<p>We are an online marketplace for digital gaming and entertainment products. Everything we sell is delivered as a digital code, so there is nothing to wait for and nothing to ship.</p>
<h3>What we sell</h3><ul><li><strong>Games:</strong> activation keys for Steam, Xbox, EA App, Rockstar and GOG, plus ready-to-play accounts.</li><li><strong>In-game currency:</strong> V-Bucks, Valorant Points, Robux, PUBG UC and more.</li><li><strong>Streaming:</strong> Netflix, Shahid, Disney+, Spotify, OSN+ and other subscriptions.</li><li><strong>Gift cards:</strong> PlayStation, Xbox, Steam, Nintendo, Apple, Google Play and more.</li></ul>
<h3>Why gamers choose us</h3><p>Instant delivery, prices in your currency, support in Arabic and English, and a replacement guarantee if a code ever fails.</p>' WHERE Id=@id;
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Topic' AND LocaleKey=N'Title' AND EntityId=@id;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (@id, @ar, N'Topic', N'Title', N'من نحن');
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Topic' AND LocaleKey=N'Body' AND EntityId=@id;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (@id, @ar, N'Topic', N'Body', N'<p>نحن متجر إلكتروني للمنتجات الرقمية الخاصة بالألعاب والترفيه. كل منتجاتنا تُسلّم ككود رقمي، فلا انتظار ولا شحن.</p>
<h3>ماذا نبيع؟</h3><ul><li><strong>الألعاب:</strong> مفاتيح تفعيل لـ Steam وXbox وEA App وRockstar وGOG، بالإضافة إلى حسابات جاهزة للعب.</li><li><strong>عملات الألعاب:</strong> V-Bucks ونقاط فالورانت وروبوكس وشدات ببجي وغيرها.</li><li><strong>منصات البث:</strong> اشتراكات نتفليكس وشاهد وديزني+ وسبوتيفاي وOSN+ وغيرها.</li><li><strong>بطاقات الهدايا:</strong> بلايستيشن وإكس بوكس وستيم ونينتندو وآبل وجوجل بلاي وغيرها.</li></ul>
<h3>لماذا يختارنا اللاعبون؟</h3><p>تسليم فوري، وأسعار بعملتك، ودعم بالعربية والإنجليزية، وضمان استبدال إذا لم يعمل الكود.</p>');
SET @id = (SELECT Id FROM Topic WHERE SystemName=N'ShippingInfo');
UPDATE Topic SET Title=N'Delivery & refunds', Body=N'<h3>Instant digital delivery</h3><p>All products are digital. As soon as your payment is confirmed, your code (or account details) appears on the order details page and is sent to your email. Most orders are delivered within a few minutes.</p>
<h3>Refunds and replacements</h3><ul><li>If a code does not work, contact us within 7 days and we will replace it or refund you in full.</li><li>Codes that have been revealed and redeemed cannot be returned.</li><li>Game accounts include a 30-day replacement warranty.</li></ul>
<h3>Region</h3><p>Check the region on the product page before buying. Region-locked codes only work in the listed region.</p>' WHERE Id=@id;
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Topic' AND LocaleKey=N'Title' AND EntityId=@id;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (@id, @ar, N'Topic', N'Title', N'التسليم والاسترداد');
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Topic' AND LocaleKey=N'Body' AND EntityId=@id;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (@id, @ar, N'Topic', N'Body', N'<h3>تسليم رقمي فوري</h3><p>جميع المنتجات رقمية. بمجرد تأكيد الدفع، يظهر الكود (أو بيانات الحساب) في صفحة تفاصيل الطلب ويُرسل إلى بريدك الإلكتروني. معظم الطلبات تُسلّم خلال دقائق.</p>
<h3>الاسترداد والاستبدال</h3><ul><li>إذا لم يعمل الكود، تواصل معنا خلال 7 أيام وسنستبدله أو نعيد لك المبلغ كاملاً.</li><li>لا يمكن إرجاع الأكواد التي تم كشفها واستخدامها.</li><li>حسابات الألعاب تشمل ضمان استبدال لمدة 30 يوماً.</li></ul>
<h3>المنطقة</h3><p>تحقق من المنطقة في صفحة المنتج قبل الشراء. الأكواد المقيدة بمنطقة تعمل فقط في المنطقة المذكورة.</p>');
SET @id = (SELECT Id FROM Topic WHERE SystemName=N'PrivacyInfo');
UPDATE Topic SET Title=N'Privacy notice', Body=N'<p>We only collect what we need to deliver your order: your name, email address and country. Payment details are handled by the payment provider and are never stored on our servers.</p>
<ul><li>We use your email to send your codes and order updates.</li><li>We never sell your personal data.</li><li>You can export or delete your data at any time from <em>My account</em>.</li></ul>' WHERE Id=@id;
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Topic' AND LocaleKey=N'Title' AND EntityId=@id;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (@id, @ar, N'Topic', N'Title', N'سياسة الخصوصية');
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Topic' AND LocaleKey=N'Body' AND EntityId=@id;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (@id, @ar, N'Topic', N'Body', N'<p>نجمع فقط ما نحتاجه لتسليم طلبك: الاسم والبريد الإلكتروني والدولة. بيانات الدفع تتم معالجتها لدى مزود الدفع ولا تُخزن على خوادمنا أبداً.</p>
<ul><li>نستخدم بريدك الإلكتروني لإرسال الأكواد وتحديثات الطلب.</li><li>لا نبيع بياناتك الشخصية أبداً.</li><li>يمكنك تصدير بياناتك أو حذفها في أي وقت من صفحة <em>حسابي</em>.</li></ul>');
SET @id = (SELECT Id FROM Topic WHERE SystemName=N'ConditionsOfUse');
UPDATE Topic SET Title=N'Conditions of use', Body=N'<ul><li>Digital codes are for personal use and may not be resold.</li><li>Make sure the platform and region match your account before buying.</li><li>Accounts must have their password and recovery email changed immediately after purchase.</li><li>We may cancel orders that look fraudulent and refund the payment.</li></ul>' WHERE Id=@id;
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Topic' AND LocaleKey=N'Title' AND EntityId=@id;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (@id, @ar, N'Topic', N'Title', N'شروط الاستخدام');
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Topic' AND LocaleKey=N'Body' AND EntityId=@id;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (@id, @ar, N'Topic', N'Body', N'<ul><li>الأكواد الرقمية للاستخدام الشخصي ولا يجوز إعادة بيعها.</li><li>تأكد من تطابق المنصة والمنطقة مع حسابك قبل الشراء.</li><li>يجب تغيير كلمة مرور الحسابات وبريد الاسترداد فور الشراء.</li><li>يحق لنا إلغاء الطلبات المشبوهة وإعادة المبلغ.</li></ul>');
SET @id = (SELECT Id FROM Setting WHERE Name='checkmoneyorderpaymentsettings.descriptiontext');
UPDATE Setting SET Value=N'<p><strong>Demo payment method.</strong> Place your order now and pay by bank transfer or mobile wallet. Payment instructions are sent to your email, and your codes are delivered as soon as the payment is confirmed.</p>' WHERE Id=@id;
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Setting' AND LocaleKey=N'Value' AND EntityId=@id;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (@id, @ar, N'Setting', N'Value', N'<p><strong>طريقة دفع تجريبية.</strong> أكمل طلبك الآن وادفع عبر التحويل البنكي أو المحفظة الإلكترونية. ستصلك تعليمات الدفع على بريدك الإلكتروني، وتُسلّم الأكواد فور تأكيد الدفع.</p>');
DELETE FROM LocaleStringResource WHERE LanguageId=1 AND ResourceName=N'plugins.friendlyname.payments.checkmoneyorder';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (1, N'plugins.friendlyname.payments.checkmoneyorder', N'Bank transfer / Mobile wallet');
DELETE FROM LocaleStringResource WHERE LanguageId=@ar AND ResourceName=N'plugins.friendlyname.payments.checkmoneyorder';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (@ar, N'plugins.friendlyname.payments.checkmoneyorder', N'تحويل بنكي / محفظة إلكترونية');
DELETE FROM LocaleStringResource WHERE LanguageId=1 AND ResourceName=N'plugins.payment.checkmoneyorder.paymentmethoddescription';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (1, N'plugins.payment.checkmoneyorder.paymentmethoddescription', N'Pay by bank transfer or mobile wallet');
DELETE FROM LocaleStringResource WHERE LanguageId=@ar AND ResourceName=N'plugins.payment.checkmoneyorder.paymentmethoddescription';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (@ar, N'plugins.payment.checkmoneyorder.paymentmethoddescription', N'ادفع بالتحويل البنكي أو المحفظة الإلكترونية');
DELETE FROM LocaleStringResource WHERE LanguageId=1 AND ResourceName=N'footer.taxshipping.incltax';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (1, N'footer.taxshipping.incltax', N'All prices include tax. Instant <a href="{0}">digital delivery</a>.');
DELETE FROM LocaleStringResource WHERE LanguageId=@ar AND ResourceName=N'footer.taxshipping.incltax';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (@ar, N'footer.taxshipping.incltax', N'جميع الأسعار شاملة الضريبة. <a href="{0}">تسليم رقمي فوري</a>.');
DELETE FROM LocaleStringResource WHERE LanguageId=1 AND ResourceName=N'shoppingcart.taxshipping.incltax';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (1, N'shoppingcart.taxshipping.incltax', N'All prices include tax. Instant <a href="{0}">digital delivery</a>.');
DELETE FROM LocaleStringResource WHERE LanguageId=@ar AND ResourceName=N'shoppingcart.taxshipping.incltax';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (@ar, N'shoppingcart.taxshipping.incltax', N'جميع الأسعار شاملة الضريبة. <a href="{0}">تسليم رقمي فوري</a>.');
DELETE FROM LocaleStringResource WHERE LanguageId=1 AND ResourceName=N'order.taxshipping.incltax';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (1, N'order.taxshipping.incltax', N'All prices include tax. Instant <a href="{0}">digital delivery</a>.');
DELETE FROM LocaleStringResource WHERE LanguageId=@ar AND ResourceName=N'order.taxshipping.incltax';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (@ar, N'order.taxshipping.incltax', N'جميع الأسعار شاملة الضريبة. <a href="{0}">تسليم رقمي فوري</a>.');
DELETE FROM LocaleStringResource WHERE LanguageId=1 AND ResourceName=N'wishlist.taxshipping.incltax';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (1, N'wishlist.taxshipping.incltax', N'All prices include tax. Instant <a href="{0}">digital delivery</a>.');
DELETE FROM LocaleStringResource WHERE LanguageId=@ar AND ResourceName=N'wishlist.taxshipping.incltax';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (@ar, N'wishlist.taxshipping.incltax', N'جميع الأسعار شاملة الضريبة. <a href="{0}">تسليم رقمي فوري</a>.');
DELETE FROM LocaleStringResource WHERE LanguageId=1 AND ResourceName=N'products.price.taxshipping.incltax';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (1, N'products.price.taxshipping.incltax', N'Instant <a href="{0}">digital delivery</a>');
DELETE FROM LocaleStringResource WHERE LanguageId=@ar AND ResourceName=N'products.price.taxshipping.incltax';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (@ar, N'products.price.taxshipping.incltax', N'<a href="{0}">تسليم رقمي فوري</a>');
DELETE FROM LocaleStringResource WHERE LanguageId=1 AND ResourceName=N'homepage.products';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (1, N'homepage.products', N'Featured products');
DELETE FROM LocaleStringResource WHERE LanguageId=@ar AND ResourceName=N'homepage.products';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (@ar, N'homepage.products', N'منتجات مميزة');
DELETE FROM LocaleStringResource WHERE LanguageId=1 AND ResourceName=N'shoppingcart.totals.shipping.notrequired';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (1, N'shoppingcart.totals.shipping.notrequired', N'Not required (digital delivery)');
DELETE FROM LocaleStringResource WHERE LanguageId=@ar AND ResourceName=N'shoppingcart.totals.shipping.notrequired';
INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES (@ar, N'shoppingcart.totals.shipping.notrequired', N'غير مطلوب (تسليم رقمي)');
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Menu' AND LocaleKey=N'Name' AND EntityId=3;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (3, @ar, N'Menu', N'Name', N'معلومات');
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Menu' AND LocaleKey=N'Name' AND EntityId=4;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (4, @ar, N'Menu', N'Name', N'خدمة العملاء');
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup=N'Menu' AND LocaleKey=N'Name' AND EntityId=5;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (5, @ar, N'Menu', N'Name', N'حسابي');
UPDATE Setting SET Value='False' WHERE Name=N'rewardpointssettings.enabled';
UPDATE Setting SET Value='False' WHERE Name=N'blogsettings.enabled';
UPDATE Setting SET Value='False' WHERE Name=N'catalogsettings.compareproductsenabled';
UPDATE Setting SET Value='False' WHERE Name=N'newssettings.enabled';
UPDATE Setting SET Value='False' WHERE Name=N'forumsettings.forumsenabled';
DECLARE @w nvarchar(max) = (SELECT Value FROM Setting WHERE Name='widgetsettings.activewidgetsystemnames');
SET @w = (SELECT STRING_AGG(value, ',') FROM STRING_SPLIT(@w, ',') WHERE value NOT IN (N'Misc.RFQ', N'Misc.Polls', N'Misc.News', N'Misc.Forums', N'Payments.PayPalCommerce', N'Misc.Brevo', N'Misc.Omnisend', N'Tax.Avalara'));
UPDATE Setting SET Value=ISNULL(@w, '') WHERE Name='widgetsettings.activewidgetsystemnames';
UPDATE MenuItem SET Published=0 WHERE Id IN (14, 16);
COMMIT;
SELECT Name, Value FROM Setting WHERE Name='widgetsettings.activewidgetsystemnames';