SET NOCOUNT ON; SET XACT_ABORT ON; BEGIN TRAN;
DECLARE @ar int = (SELECT Id FROM Language WHERE UniqueSeoCode='ar');
DECLARE @id int = (SELECT Id FROM Topic WHERE SystemName='HomepageText');
UPDATE Topic SET Body=N'<section class="mk-hero">
<a class="mk-tile mk-tile-main" href="/game-keys"><img src="/Themes/NeonDark/Content/images/hero-keys.jpg?v=1219" alt="" loading="eager" /><div class="mk-copy"><span class="mk-kicker">Game keys</span><h2>PC and console games, up to 80% off</h2><p>Official keys for Steam, Xbox, EA App, Rockstar and GOG. Your code shows up seconds after you pay.</p><span class="mk-btn">Browse game keys</span></div></a>
<a class="mk-tile mk-tile-side" href="/in-game-currency"><img src="/Themes/NeonDark/Content/images/hero-topups.jpg?v=1219" alt="" loading="eager" /><div class="mk-copy"><span class="mk-kicker">Top-ups</span><h3>V-Bucks, VP, Robux and UC</h3><p class="mk-sub">Credited to your account in seconds</p></div></a>
<a class="mk-tile mk-tile-side" href="/streaming"><img src="/Themes/NeonDark/Content/images/hero-streaming.jpg?v=1219" alt="" loading="eager" /><div class="mk-copy"><span class="mk-kicker">Streaming</span><h3>Netflix, Shahid, Disney+</h3><p class="mk-sub">Monthly and yearly plans</p></div></a>
</section>
<ul class="mk-trust">
<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M13 3 5 13h6l-1 8 8-10h-6z"/></svg><span><strong>Instant delivery</strong>Codes arrive in seconds, day and night</span></li>
<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/></svg><span><strong>Secure checkout</strong>Pay in USD, EUR, EGP, SAR, AED or JOD</span></li>
<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/></svg><span><strong>Below official prices</strong>Save up to 80% on keys and cards</span></li>
<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><span><strong>Help in Arabic and English</strong>Ask our shopping assistant or our team</span></li>
</ul>
<div class="mk-codes"><span>Promo codes</span><span class="mk-code"><code>NEON15</code>15% off your order</span><span class="mk-code"><code>SAVE10</code>$10 off</span><span class="mk-code"><code>GAMES20</code>20% off games</span><span class="mk-code"><code>WELCOME5</code>$5 off your first order</span></div>' WHERE Id=@id;
DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup='Topic' AND LocaleKey='Body' AND EntityId=@id;
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES (@id, @ar, 'Topic', 'Body', N'<section class="mk-hero">
<a class="mk-tile mk-tile-main" href="/game-keys"><img src="/Themes/NeonDark/Content/images/hero-keys-rtl.jpg?v=1219" alt="" loading="eager" /><div class="mk-copy"><span class="mk-kicker">مفاتيح الألعاب</span><h2>ألعاب الكمبيوتر والكونسول بخصم حتى 80%</h2><p>مفاتيح رسمية لـ Steam وXbox وEA App وRockstar وGOG. يظهر الكود خلال ثوانٍ من الدفع.</p><span class="mk-btn">تصفح مفاتيح الألعاب</span></div></a>
<a class="mk-tile mk-tile-side" href="/in-game-currency"><img src="/Themes/NeonDark/Content/images/hero-topups-rtl.jpg?v=1219" alt="" loading="eager" /><div class="mk-copy"><span class="mk-kicker">شحن الألعاب</span><h3>V-Bucks ونقاط فالورانت وروبوكس وشدات</h3><p class="mk-sub">يُضاف إلى حسابك خلال ثوانٍ</p></div></a>
<a class="mk-tile mk-tile-side" href="/streaming"><img src="/Themes/NeonDark/Content/images/hero-streaming-rtl.jpg?v=1219" alt="" loading="eager" /><div class="mk-copy"><span class="mk-kicker">منصات البث</span><h3>نتفليكس وشاهد وديزني+</h3><p class="mk-sub">اشتراكات شهرية وسنوية</p></div></a>
</section>
<ul class="mk-trust">
<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M13 3 5 13h6l-1 8 8-10h-6z"/></svg><span><strong>تسليم فوري</strong>تصلك الأكواد خلال ثوانٍ ليلاً ونهاراً</span></li>
<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/></svg><span><strong>دفع آمن</strong>ادفع بالدولار أو اليورو أو الجنيه أو الريال أو الدرهم أو الدينار</span></li>
<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/></svg><span><strong>أقل من الأسعار الرسمية</strong>وفّر حتى 80% على المفاتيح والبطاقات</span></li>
<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><span><strong>دعم بالعربية والإنجليزية</strong>اسأل مساعد التسوق أو فريقنا</span></li>
</ul>
<div class="mk-codes"><span>أكواد الخصم</span><span class="mk-code"><code>NEON15</code>خصم 15% على طلبك</span><span class="mk-code"><code>SAVE10</code>خصم 10$</span><span class="mk-code"><code>GAMES20</code>خصم 20% على الألعاب</span><span class="mk-code"><code>WELCOME5</code>خصم 5$ على أول طلب</span></div>');
-- homepage slider replaced by the tiles above
UPDATE Setting SET Value = REPLACE(REPLACE(Value, ',Widgets.Swiper', ''), 'Widgets.Swiper,', '') WHERE Name = 'widgetsettings.activewidgetsystemnames';
UPDATE Product SET ShowOnHomepage = 1 WHERE Id IN (14, 4);
COMMIT;
SELECT Value FROM Setting WHERE Name = 'widgetsettings.activewidgetsystemnames';