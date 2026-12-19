# -*- coding: utf-8 -*-
"""Store content (EN + AR): homepage hero, info pages, payment wording, menu names,
and switching off features a digital code store does not need.

Usage:  python design/content.py && sqlcmd -S localhost -E -d PixelKeys -C -f 65001 -b -i design/content.sql
(restart the site afterwards)
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))

HOME_EN = """<section class="mk-hero">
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
<div class="mk-codes"><span>Promo codes</span><span class="mk-code"><code>NEON15</code>15% off your order</span><span class="mk-code"><code>SAVE10</code>$10 off</span><span class="mk-code"><code>GAMES20</code>20% off games</span><span class="mk-code"><code>WELCOME5</code>$5 off your first order</span></div>"""

HOME_AR = """<section class="mk-hero">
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
<div class="mk-codes"><span>أكواد الخصم</span><span class="mk-code"><code>NEON15</code>خصم 15% على طلبك</span><span class="mk-code"><code>SAVE10</code>خصم 10$</span><span class="mk-code"><code>GAMES20</code>خصم 20% على الألعاب</span><span class="mk-code"><code>WELCOME5</code>خصم 5$ على أول طلب</span></div>"""

TOPICS = {
    # SystemName: (title_en, body_en, title_ar, body_ar)
    "HomepageText": ("", HOME_EN, "", HOME_AR),
    "AboutUs": ("About us", """<p>We are an online marketplace for digital gaming and entertainment products. Everything we sell is delivered as a digital code, so there is nothing to wait for and nothing to ship.</p>
<h3>What we sell</h3><ul><li><strong>Games:</strong> activation keys for Steam, Xbox, EA App, Rockstar and GOG, plus ready-to-play accounts.</li><li><strong>In-game currency:</strong> V-Bucks, Valorant Points, Robux, PUBG UC and more.</li><li><strong>Streaming:</strong> Netflix, Shahid, Disney+, Spotify, OSN+ and other subscriptions.</li><li><strong>Gift cards:</strong> PlayStation, Xbox, Steam, Nintendo, Apple, Google Play and more.</li></ul>
<h3>Why gamers choose us</h3><p>Instant delivery, prices in your currency, support in Arabic and English, and a replacement guarantee if a code ever fails.</p>""",
                "من نحن", """<p>نحن متجر إلكتروني للمنتجات الرقمية الخاصة بالألعاب والترفيه. كل منتجاتنا تُسلّم ككود رقمي، فلا انتظار ولا شحن.</p>
<h3>ماذا نبيع؟</h3><ul><li><strong>الألعاب:</strong> مفاتيح تفعيل لـ Steam وXbox وEA App وRockstar وGOG، بالإضافة إلى حسابات جاهزة للعب.</li><li><strong>عملات الألعاب:</strong> V-Bucks ونقاط فالورانت وروبوكس وشدات ببجي وغيرها.</li><li><strong>منصات البث:</strong> اشتراكات نتفليكس وشاهد وديزني+ وسبوتيفاي وOSN+ وغيرها.</li><li><strong>بطاقات الهدايا:</strong> بلايستيشن وإكس بوكس وستيم ونينتندو وآبل وجوجل بلاي وغيرها.</li></ul>
<h3>لماذا يختارنا اللاعبون؟</h3><p>تسليم فوري، وأسعار بعملتك، ودعم بالعربية والإنجليزية، وضمان استبدال إذا لم يعمل الكود.</p>"""),
    "ShippingInfo": ("Delivery & refunds", """<h3>Instant digital delivery</h3><p>All products are digital. As soon as your payment is confirmed, your code (or account details) appears on the order details page and is sent to your email. Most orders are delivered within a few minutes.</p>
<h3>Refunds and replacements</h3><ul><li>If a code does not work, contact us within 7 days and we will replace it or refund you in full.</li><li>Codes that have been revealed and redeemed cannot be returned.</li><li>Game accounts include a 30-day replacement warranty.</li></ul>
<h3>Region</h3><p>Check the region on the product page before buying. Region-locked codes only work in the listed region.</p>""",
                     "التسليم والاسترداد", """<h3>تسليم رقمي فوري</h3><p>جميع المنتجات رقمية. بمجرد تأكيد الدفع، يظهر الكود (أو بيانات الحساب) في صفحة تفاصيل الطلب ويُرسل إلى بريدك الإلكتروني. معظم الطلبات تُسلّم خلال دقائق.</p>
<h3>الاسترداد والاستبدال</h3><ul><li>إذا لم يعمل الكود، تواصل معنا خلال 7 أيام وسنستبدله أو نعيد لك المبلغ كاملاً.</li><li>لا يمكن إرجاع الأكواد التي تم كشفها واستخدامها.</li><li>حسابات الألعاب تشمل ضمان استبدال لمدة 30 يوماً.</li></ul>
<h3>المنطقة</h3><p>تحقق من المنطقة في صفحة المنتج قبل الشراء. الأكواد المقيدة بمنطقة تعمل فقط في المنطقة المذكورة.</p>"""),
    "PrivacyInfo": ("Privacy notice", """<p>We only collect what we need to deliver your order: your name, email address and country. Payment details are handled by the payment provider and are never stored on our servers.</p>
<ul><li>We use your email to send your codes and order updates.</li><li>We never sell your personal data.</li><li>You can export or delete your data at any time from <em>My account</em>.</li></ul>""",
                    "سياسة الخصوصية", """<p>نجمع فقط ما نحتاجه لتسليم طلبك: الاسم والبريد الإلكتروني والدولة. بيانات الدفع تتم معالجتها لدى مزود الدفع ولا تُخزن على خوادمنا أبداً.</p>
<ul><li>نستخدم بريدك الإلكتروني لإرسال الأكواد وتحديثات الطلب.</li><li>لا نبيع بياناتك الشخصية أبداً.</li><li>يمكنك تصدير بياناتك أو حذفها في أي وقت من صفحة <em>حسابي</em>.</li></ul>"""),
    "ConditionsOfUse": ("Conditions of use", """<ul><li>Digital codes are for personal use and may not be resold.</li><li>Make sure the platform and region match your account before buying.</li><li>Accounts must have their password and recovery email changed immediately after purchase.</li><li>We may cancel orders that look fraudulent and refund the payment.</li></ul>""",
                        "شروط الاستخدام", """<ul><li>الأكواد الرقمية للاستخدام الشخصي ولا يجوز إعادة بيعها.</li><li>تأكد من تطابق المنصة والمنطقة مع حسابك قبل الشراء.</li><li>يجب تغيير كلمة مرور الحسابات وبريد الاسترداد فور الشراء.</li><li>يحق لنا إلغاء الطلبات المشبوهة وإعادة المبلغ.</li></ul>"""),
}

PAY_DESC_EN = ("<p><strong>Demo payment method.</strong> Place your order now and pay by bank transfer or mobile wallet. "
               "Payment instructions are sent to your email, and your codes are delivered as soon as the payment is confirmed.</p>")
PAY_DESC_AR = ("<p><strong>طريقة دفع تجريبية.</strong> أكمل طلبك الآن وادفع عبر التحويل البنكي أو المحفظة الإلكترونية. "
               "ستصلك تعليمات الدفع على بريدك الإلكتروني، وتُسلّم الأكواد فور تأكيد الدفع.</p>")

# (resource name, english, arabic)
RESOURCES = [
    ("plugins.friendlyname.payments.checkmoneyorder", "Bank transfer / Mobile wallet", "تحويل بنكي / محفظة إلكترونية"),
    ("plugins.payment.checkmoneyorder.paymentmethoddescription", "Pay by bank transfer or mobile wallet", "ادفع بالتحويل البنكي أو المحفظة الإلكترونية"),
    ("footer.taxshipping.incltax", "All prices include tax. Instant <a href=\"{0}\">digital delivery</a>.", "جميع الأسعار شاملة الضريبة. <a href=\"{0}\">تسليم رقمي فوري</a>."),
    ("shoppingcart.taxshipping.incltax", "All prices include tax. Instant <a href=\"{0}\">digital delivery</a>.", "جميع الأسعار شاملة الضريبة. <a href=\"{0}\">تسليم رقمي فوري</a>."),
    ("order.taxshipping.incltax", "All prices include tax. Instant <a href=\"{0}\">digital delivery</a>.", "جميع الأسعار شاملة الضريبة. <a href=\"{0}\">تسليم رقمي فوري</a>."),
    ("wishlist.taxshipping.incltax", "All prices include tax. Instant <a href=\"{0}\">digital delivery</a>.", "جميع الأسعار شاملة الضريبة. <a href=\"{0}\">تسليم رقمي فوري</a>."),
    ("products.price.taxshipping.incltax", "Instant <a href=\"{0}\">digital delivery</a>", "<a href=\"{0}\">تسليم رقمي فوري</a>"),
    ("homepage.products", "Featured products", "منتجات مميزة"),
    ("shoppingcart.totals.shipping.notrequired", "Not required (digital delivery)", "غير مطلوب (تسليم رقمي)"),
]

MENU_NAMES = {3: ("Information", "معلومات"), 4: ("Customer service", "خدمة العملاء"), 5: ("My account", "حسابي")}

SETTINGS_OFF = ["rewardpointssettings.enabled", "blogsettings.enabled", "catalogsettings.compareproductsenabled",
                "newssettings.enabled", "forumsettings.forumsenabled"]
WIDGETS_OFF = ["Misc.RFQ", "Misc.Polls", "Misc.News", "Misc.Forums", "Payments.PayPalCommerce", "Misc.Brevo", "Misc.Omnisend", "Tax.Avalara"]
MENU_ITEMS_OFF = [14, 16]  # footer: Blog, Compare products list


def q(s):
    return "N'" + s.replace("'", "''") + "'"


def loc(entity, group, key, value):
    return (f"DELETE FROM LocalizedProperty WHERE LanguageId=@ar AND LocaleKeyGroup={q(group)} AND LocaleKey={q(key)} AND EntityId={entity};\n"
            f"INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES ({entity}, @ar, {q(group)}, {q(key)}, {q(value)});")


def main():
    s = ["SET NOCOUNT ON;", "SET XACT_ABORT ON;", "BEGIN TRAN;",
         "DECLARE @ar int = (SELECT Id FROM Language WHERE UniqueSeoCode='ar'), @id int;"]
    for sysname, (t_en, b_en, t_ar, b_ar) in TOPICS.items():
        s.append(f"SET @id = (SELECT Id FROM Topic WHERE SystemName={q(sysname)});")
        s.append(f"UPDATE Topic SET Title={q(t_en)}, Body={q(b_en)} WHERE Id=@id;")
        s.append(loc("@id", "Topic", "Title", t_ar))
        s.append(loc("@id", "Topic", "Body", b_ar))
    s.append("SET @id = (SELECT Id FROM Setting WHERE Name='checkmoneyorderpaymentsettings.descriptiontext');")
    s.append(f"UPDATE Setting SET Value={q(PAY_DESC_EN)} WHERE Id=@id;")
    s.append(loc("@id", "Setting", "Value", PAY_DESC_AR))
    for name, en, ar in RESOURCES:
        for lang, val in (("1", en), ("@ar", ar)):
            s.append(f"DELETE FROM LocaleStringResource WHERE LanguageId={lang} AND ResourceName={q(name)};")
            s.append(f"INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) VALUES ({lang}, {q(name)}, {q(val)});")
    for mid, (en, ar) in MENU_NAMES.items():
        s.append(loc(str(mid), "Menu", "Name", ar))
    for name in SETTINGS_OFF:
        s.append(f"UPDATE Setting SET Value='False' WHERE Name={q(name)};")
    s.append("DECLARE @w nvarchar(max) = (SELECT Value FROM Setting WHERE Name='widgetsettings.activewidgetsystemnames');")
    s.append("SET @w = (SELECT STRING_AGG(value, ',') FROM STRING_SPLIT(@w, ',') WHERE value NOT IN ("
             + ", ".join(q(w) for w in WIDGETS_OFF) + "));")
    s.append("UPDATE Setting SET Value=ISNULL(@w, '') WHERE Name='widgetsettings.activewidgetsystemnames';")
    s.append(f"UPDATE MenuItem SET Published=0 WHERE Id IN ({', '.join(map(str, MENU_ITEMS_OFF))});")
    s.append("COMMIT;")
    s.append("SELECT Name, Value FROM Setting WHERE Name='widgetsettings.activewidgetsystemnames';")
    open(os.path.join(HERE, "content.sql"), "w", encoding="utf-8").write("\n".join(s))
    print("content.sql written")


if __name__ == "__main__":
    main()
