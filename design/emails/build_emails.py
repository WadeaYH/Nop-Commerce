"""Builds the store's customer emails in the store look (English and Arabic).

Writes emails.sql (run it on the database) and preview/*.html (the emails with sample values filled in).
Run:  python design/emails/build_emails.py
"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))

INK, LIME, MUTED, SOFT, LINE = '#0c0e13', '#b8f04a', '#5b6272', '#f5f7fa', '#e4e7ec'
FONT = "'Segoe UI', Tahoma, Arial, sans-serif"
STRIP = ['#b8f04a', '#7c5cff', '#ff6b5e', '#ffc83d']


def layout(lang, preheader, emoji, title, intro, content='', cta=None, note=''):
    """Wraps an email's own content in the shared frame: dark page, logo, white card, colour strip, button, footer."""
    rtl = lang == 'ar'
    d = 'rtl' if rtl else 'ltr'
    start = 'right' if rtl else 'left'
    foot = ('أرسلنا لك هذه الرسالة لأن لديك حساباً أو طلباً في <a href="%Store.URL%" style="color:#b8f04a;text-decoration:none;">%Store.Name%</a>. '
            'تحتاج مساعدة؟ اكتب لنا على <a href="mailto:%Store.Email%" style="color:#b8f04a;text-decoration:none;">%Store.Email%</a>.') if rtl else \
           ('You\'re getting this email because you have an account or an order at <a href="%Store.URL%" style="color:#b8f04a;text-decoration:none;">%Store.Name%</a>. '
            'Need help? Write to <a href="mailto:%Store.Email%" style="color:#b8f04a;text-decoration:none;">%Store.Email%</a>.')
    strip = ''.join(f'<td height="6" style="height:6px;line-height:6px;font-size:0;background:{c};">&nbsp;</td>' for c in STRIP)
    button = ''
    if cta:
        button = (f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 6px;"><tr>'
                  f'<td style="background:{LIME};border-radius:14px;box-shadow:0 4px 0 #6f9a1c;">'
                  f'<a href="{cta[1]}" target="_blank" style="display:inline-block;padding:15px 30px;font-family:{FONT};font-size:16px;font-weight:700;color:{INK};text-decoration:none;">{cta[0]} {"←" if rtl else "→"}</a>'
                  f'</td></tr></table>')
    note_html = f'<p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:#8a93a3;">{note}</p>' if note else ''
    return (
        f'<div dir="{d}" style="margin:0;padding:0;background:{INK};">'
        f'<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:{INK};">{preheader}</div>'
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:{INK};"><tr><td align="center" style="padding:30px 12px 36px;">'
        f'<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;" dir="{d}">'
        # logo row
        f'<tr><td style="padding:0 6px 18px;text-align:{start};">'
        f'<a href="%Store.URL%" style="text-decoration:none;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="{d}"><tr>'
        f'<td width="42" height="42" align="center" style="width:42px;height:42px;background:{LIME};border-radius:12px;font-size:22px;line-height:42px;">&#128273;</td>'
        f'<td style="padding:0 12px;font-family:{FONT};font-size:19px;font-weight:800;letter-spacing:.5px;color:#ffffff;text-transform:uppercase;">%Store.Name%</td>'
        f'</tr></table></a></td></tr>'
        # card
        f'<tr><td style="background:#ffffff;border-radius:22px;overflow:hidden;">'
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>{strip}</tr></table>'
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="{d}"><tr><td style="padding:34px 34px 34px;font-family:{FONT};color:{INK};text-align:{start};">'
        f'<div style="font-size:44px;line-height:1;margin-bottom:14px;">{emoji}</div>'
        f'<h1 style="margin:0 0 10px;font-family:{FONT};font-size:26px;line-height:1.25;font-weight:800;color:{INK};">{title}</h1>'
        f'<p style="margin:0;font-size:15px;line-height:1.65;color:{MUTED};">{intro}</p>'
        f'{content}{button}{note_html}'
        f'</td></tr></table>'
        f'</td></tr>'
        # footer
        f'<tr><td style="padding:22px 18px 0;font-family:{FONT};font-size:12px;line-height:1.7;color:#8a93a3;text-align:center;">{foot}</td></tr>'
        f'</table></td></tr></table></div>'
    )


def box(lang, rows, title=None):
    """A light grey info box with label/value rows."""
    rtl = lang == 'ar'
    start, end = ('right', 'left') if rtl else ('left', 'right')
    head = f'<div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#8a93a3;margin-bottom:8px;">{title}</div>' if title else ''
    body = ''.join(
        f'<tr><td style="padding:5px 0;font-size:14px;color:{MUTED};text-align:{start};">{k}</td>'
        f'<td style="padding:5px 0;font-size:14px;font-weight:700;color:{INK};text-align:{end};">{v}</td></tr>' for k, v in rows)
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;background:{SOFT};border-radius:16px;">'
            f'<tr><td style="padding:16px 18px;">{head}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">{body}</table></td></tr></table>')


def plain_box(lang, html, title):
    rtl = lang == 'ar'
    start = 'right' if rtl else 'left'
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;background:{SOFT};border-radius:16px;">'
            f'<tr><td style="padding:16px 18px;font-size:14px;line-height:1.6;color:{INK};text-align:{start};">'
            f'<div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#8a93a3;margin-bottom:6px;">{title}</div>{html}</td></tr></table>')


def products(lang):
    t = 'ما طلبته' if lang == 'ar' else 'What you ordered'
    return (f'<div style="margin-top:26px;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#8a93a3;margin-bottom:8px;">{t}</div>'
            f'<div style="font-size:14px;color:{INK};border-radius:14px;overflow:hidden;">%Order.Product(s)%</div>')


def chips(items):
    return '<div style="margin-top:22px;">' + ''.join(
        f'<span style="display:inline-block;margin:0 6px 8px 0;padding:8px 14px;border-radius:999px;background:{SOFT};font-size:13px;font-weight:600;color:{INK};">{i}</span>' for i in items) + '</div>'


def order_box(lang):
    if lang == 'ar':
        return box(lang, [('رقم الطلب', '#%Order.OrderNumber%'), ('التاريخ', '%Order.CreatedOn%'), ('طريقة الدفع', '%Order.PaymentMethod%')], 'تفاصيل الطلب')
    return box(lang, [('Order number', '#%Order.OrderNumber%'), ('Date', '%Order.CreatedOn%'), ('Paid with', '%Order.PaymentMethod%')], 'Order details')


def billing(lang):
    html = '%Order.BillingFirstName% %Order.BillingLastName%<br /><span style="color:#5b6272;">%Order.BillingEmail%<br />%Order.BillingCountry%</span>'
    return plain_box(lang, html, 'الفاتورة باسم' if lang == 'ar' else 'Billed to')


def shipping(lang):
    t = 'عنوان الشحن' if lang == 'ar' else 'Shipping to'
    m = 'طريقة الشحن' if lang == 'ar' else 'Shipping method'
    html = ('%Order.ShippingFirstName% %Order.ShippingLastName%<br /><span style="color:#5b6272;">%Order.ShippingAddress1% %Order.ShippingAddress2%<br />'
            f'%Order.ShippingCity% %Order.ShippingZipPostalCode% %Order.ShippingCountry%<br />{m}: %Order.ShippingMethod%</span>')
    return '%if (%Order.Shippable%) ' + plain_box(lang, html, t) + ' endif%'


def order_email(lang, emoji, title, intro, cta_text, note='', codes=False):
    # %Order.Codes% is filled by the store plugin (CodeDeliveryConsumer): the order's codes as cards, empty before payment
    return layout(lang, intro, emoji, title, intro,
                  ('%Order.Codes%' if codes else '') + order_box(lang) + billing(lang) + shipping(lang) + products(lang),
                  (cta_text, '%Order.OrderURLForCustomer%'), note)


# id: (name, {lang: (subject, body)})
T = {}

T[7] = {
    'en': ('Welcome to %Store.Name%, player one 🎮', layout('en', 'Your account is ready. Here is what you can do now.', '🎮',
        'Welcome aboard, %Customer.FirstName%!',
        'Your account is ready. Game keys, top-ups, gift cards and streaming plans are now a few clicks away, and your codes show up seconds after you pay.',
        chips(['⚡ Codes in seconds', '💸 Pay in USD, JOD, SAR, AED, EGP or EUR', '🤖 24/7 shopping assistant', '🕹️ Play Coin Maze for 10% off'])
        + box('en', [('Your first-order code', '<span style="background:#b8f04a;border-radius:8px;padding:4px 10px;font-family:Consolas,monospace;">WELCOME5</span>'), ('Saves you', '$5 on your first order')]),
        ('Start shopping', '%Store.URL%'),
        'If you didn\'t create this account, just ignore this email or write to %Store.Email%.')),
    'ar': ('أهلاً بك في %Store.Name% 🎮', layout('ar', 'حسابك جاهز. هذا ما يمكنك فعله الآن.', '🎮',
        'أهلاً بك يا %Customer.FirstName%!',
        'حسابك جاهز. مفاتيح الألعاب وشحن العملات وبطاقات الهدايا واشتراكات البث أصبحت على بُعد نقرات، والرمز يصلك بعد الدفع بثوانٍ.',
        chips(['⚡ الرموز خلال ثوانٍ', '💸 ادفع بالدينار أو الدولار أو الريال', '🤖 مساعد تسوق على مدار الساعة', '🕹️ العب Coin Maze واربح خصم 10%'])
        + box('ar', [('كود أول طلب', '<span style="background:#b8f04a;border-radius:8px;padding:4px 10px;font-family:Consolas,monospace;">WELCOME5</span>'), ('توفّر', '5$ على أول طلب')]),
        ('ابدأ التسوق', '%Store.URL%'),
        'إذا لم تنشئ هذا الحساب، تجاهل هذه الرسالة أو راسلنا على %Store.Email%.')),
}

T[3] = {
    'en': ('Confirm your email for %Store.Name%', layout('en', 'One click and your account is active.', '✉️',
        'One click and you\'re in',
        'Hi %Customer.FirstName%, please confirm this is your email address so we can activate your account.',
        '', ('Activate my account', '%Customer.AccountActivationURL%'),
        'If you didn\'t sign up, you can safely ignore this email.')),
    'ar': ('أكّد بريدك في %Store.Name%', layout('ar', 'نقرة واحدة ويصبح حسابك فعالاً.', '✉️',
        'نقرة واحدة وتبدأ',
        'مرحباً %Customer.FirstName%، أكّد أن هذا بريدك الإلكتروني لنفعّل حسابك.',
        '', ('فعّل حسابي', '%Customer.AccountActivationURL%'),
        'إذا لم تسجّل عندنا، تجاهل هذه الرسالة.')),
}

T[4] = {
    'en': ('Confirm your new email for %Store.Name%', layout('en', 'Confirm your new email address.', '🔁',
        'Confirm your new email',
        'Hi %Customer.FullName%, you changed the email on your account. Confirm the new address to keep getting your codes and receipts.',
        '', ('Confirm new email', '%Customer.EmailRevalidationURL%'),
        'If you didn\'t change it, write to %Store.Email% right away.')),
    'ar': ('أكّد بريدك الجديد في %Store.Name%', layout('ar', 'أكّد عنوان بريدك الجديد.', '🔁',
        'أكّد بريدك الجديد',
        'مرحباً %Customer.FullName%، غيّرت البريد في حسابك. أكّد العنوان الجديد لتستمر في استلام رموزك وفواتيرك.',
        '', ('أكّد البريد الجديد', '%Customer.EmailRevalidationURL%'),
        'إذا لم تغيّره أنت، راسلنا فوراً على %Store.Email%.')),
}

T[6] = {
    'en': ('Reset your %Store.Name% password', layout('en', 'Pick a new password in a few seconds.', '🔐',
        'Forgot your password? No problem.',
        'Hi %Customer.FirstName%, someone (hopefully you) asked to reset the password for this account. Click the button to choose a new one.',
        '', ('Choose a new password', '%Customer.PasswordRecoveryURL%'),
        'If you didn\'t ask for this, ignore this email. Your password stays the same.')),
    'ar': ('أعد تعيين كلمة مرور %Store.Name%', layout('ar', 'اختر كلمة مرور جديدة في ثوانٍ.', '🔐',
        'نسيت كلمة المرور؟ لا مشكلة.',
        'مرحباً %Customer.FirstName%، طلب أحدهم (نأمل أنه أنت) إعادة تعيين كلمة مرور هذا الحساب. اضغط الزر لاختيار كلمة جديدة.',
        '', ('اختر كلمة مرور جديدة', '%Customer.PasswordRecoveryURL%'),
        'إذا لم تطلب ذلك، تجاهل هذه الرسالة وستبقى كلمة مرورك كما هي.')),
}

T[24] = {
    'en': ('Order #%Order.OrderNumber% is in! 🎉', order_email('en', '🎉', 'Thanks, %Order.BillingFirstName%! Your order is in.',
        'We got your order. As soon as the payment is confirmed, your codes appear on your order page.', 'View my order & codes')),
    'ar': ('وصلنا طلبك رقم %Order.OrderNumber% 🎉', order_email('ar', '🎉', 'شكراً يا %Order.BillingFirstName%! وصلنا طلبك.',
        'استلمنا طلبك. بمجرد تأكيد الدفع تظهر رموزك في صفحة الطلب.', 'عرض طلبي ورموزي')),
}

T[47] = {
    'en': ('Payment received for order #%Order.OrderNumber% ✅', order_email('en', '✅', 'Payment received!',
        'Your payment for order #%Order.OrderNumber% went through. Your codes are ready on your order page.', 'Get my codes')),
    'ar': ('تم استلام الدفع للطلب رقم %Order.OrderNumber% ✅', order_email('ar', '✅', 'تم استلام الدفع!',
        'تمت عملية الدفع للطلب رقم %Order.OrderNumber%. رموزك جاهزة في صفحة الطلب.', 'احصل على رموزي')),
}

T[21] = {
    'en': ('Order #%Order.OrderNumber% is complete: your codes are inside 🕹️', order_email('en', '🕹️', 'Here are your codes. Game on!',
        'Payment received and order #%Order.OrderNumber% is complete. Your codes are below, and your invoice is attached.', 'Open my order',
        'Got a minute? Leave a review on what you bought. It helps other players choose.', codes=True)),
    'ar': ('اكتمل الطلب رقم %Order.OrderNumber%: رموزك في الداخل 🕹️', order_email('ar', '🕹️', 'هذه رموزك. استمتع باللعب!',
        'وصلنا الدفع واكتمل الطلب رقم %Order.OrderNumber%. رموزك بالأسفل، والفاتورة مرفقة.', 'افتح طلبي',
        'عندك دقيقة؟ اكتب تقييماً لما اشتريته، فهذا يساعد اللاعبين الآخرين.', codes=True)),
}

T[17] = {
    'en': ('Order #%Order.OrderNumber% was cancelled', order_email('en', '🛑', 'Your order was cancelled',
        'Order #%Order.OrderNumber% has been cancelled. If you paid, the money goes back the same way you paid.', 'See order details',
        'Didn\'t expect this? Write to %Store.Email% and we\'ll sort it out.')),
    'ar': ('تم إلغاء الطلب رقم %Order.OrderNumber%', order_email('ar', '🛑', 'تم إلغاء طلبك',
        'تم إلغاء الطلب رقم %Order.OrderNumber%. إذا دفعت، سيعود المبلغ بنفس طريقة الدفع.', 'تفاصيل الطلب',
        'لم تتوقع ذلك؟ راسلنا على %Store.Email% وسنحل الأمر.')),
}

T[37] = {
    'en': ('New note on order #%Order.OrderNumber%', layout('en', 'There\'s a new note on your order.', '📝',
        'A new note on your order',
        'Hi %Customer.FullName%, we added a note to order #%Order.OrderNumber%:',
        plain_box('en', '%Order.NewNoteText%', 'Note'), ('Open my order', '%Order.OrderURLForCustomer%'))),
    'ar': ('ملاحظة جديدة على الطلب رقم %Order.OrderNumber%', layout('ar', 'هناك ملاحظة جديدة على طلبك.', '📝',
        'ملاحظة جديدة على طلبك',
        'مرحباً %Customer.FullName%، أضفنا ملاحظة على الطلب رقم %Order.OrderNumber%:',
        plain_box('ar', '%Order.NewNoteText%', 'الملاحظة'), ('افتح طلبي', '%Order.OrderURLForCustomer%'))),
}

T[14] = {
    'en': ('Confirm your %Store.Name% newsletter', layout('en', 'Confirm to get deals and new games.', '📬',
        'Want deals and new games?',
        'Confirm your subscription and we\'ll send you the best deals and new releases. One email a week at most.',
        '', ('Yes, subscribe me', '%NewsLetterSubscription.ActivationUrl%'),
        'Got this by mistake? Just delete it and nothing happens.')),
    'ar': ('أكّد اشتراكك في نشرة %Store.Name%', layout('ar', 'أكّد لتصلك العروض والألعاب الجديدة.', '📬',
        'تريد العروض والألعاب الجديدة؟',
        'أكّد اشتراكك وسنرسل لك أفضل العروض والإصدارات الجديدة. رسالة واحدة في الأسبوع كحد أقصى.',
        '', ('نعم، اشترك', '%NewsLetterSubscription.ActivationUrl%'),
        'وصلتك بالخطأ؟ احذفها ولن يحدث شيء.')),
}

T[15] = {
    'en': ('Unsubscribe from the %Store.Name% newsletter', layout('en', 'Confirm you want to stop the newsletter.', '👋',
        'Sad to see you go',
        'Click the button to stop getting our newsletter. You can sign up again any time.',
        '', ('Unsubscribe', '%NewsLetterSubscription.DeactivationUrl%'))),
    'ar': ('إلغاء الاشتراك في نشرة %Store.Name%', layout('ar', 'أكّد أنك تريد إيقاف النشرة.', '👋',
        'يحزننا رحيلك',
        'اضغط الزر لإيقاف النشرة البريدية. يمكنك الاشتراك مجدداً في أي وقت.',
        '', ('إلغاء الاشتراك', '%NewsLetterSubscription.DeactivationUrl%'))),
}

T[2] = {
    'en': ('%Product.Name% is back in stock!', layout('en', 'The product you wanted is available again.', '🔔',
        'It\'s back!',
        'Hi %Customer.FullName%, <a href="%BackInStockSubscription.ProductUrl%" style="color:#0c0e13;font-weight:700;">%BackInStockSubscription.ProductName%</a> is available again. Grab it before it sells out.',
        '', ('Buy it now', '%BackInStockSubscription.ProductUrl%'))),
    'ar': ('%Product.Name% متوفر من جديد!', layout('ar', 'المنتج الذي أردته متوفر مجدداً.', '🔔',
        'عاد من جديد!',
        'مرحباً %Customer.FullName%، المنتج <a href="%BackInStockSubscription.ProductUrl%" style="color:#0c0e13;font-weight:700;">%BackInStockSubscription.ProductName%</a> متوفر مجدداً. اشترِه قبل أن ينفد.',
        '', ('اشترِ الآن', '%BackInStockSubscription.ProductUrl%'))),
}


def q(s):
    return s.replace("'", "''")


sql = ['-- Store-styled customer emails (English in MessageTemplate, Arabic in LocalizedProperty). Built by build_emails.py.',
       'SET NOCOUNT ON;']
for tid, langs in T.items():
    sub, body = langs['en']
    sql.append(f"UPDATE MessageTemplate SET Subject = N'{q(sub)}', Body = N'{q(body)}' WHERE Id = {tid};")
    sub, body = langs['ar']
    for key, val in (('Subject', sub), ('Body', body)):
        sql.append(
            f"IF EXISTS (SELECT 1 FROM LocalizedProperty WHERE EntityId = {tid} AND LanguageId = 2 AND LocaleKeyGroup = 'MessageTemplate' AND LocaleKey = '{key}') "
            f"UPDATE LocalizedProperty SET LocaleValue = N'{q(val)}' WHERE EntityId = {tid} AND LanguageId = 2 AND LocaleKeyGroup = 'MessageTemplate' AND LocaleKey = '{key}' "
            f"ELSE INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES ({tid}, 2, 'MessageTemplate', '{key}', N'{q(val)}');")
# products table colours (header, rows, totals) to match
sql.append("UPDATE Setting SET Value = '#b8f04a' WHERE Name = 'messagetemplatessettings.color1';")
sql.append("UPDATE Setting SET Value = '#f5f7fa' WHERE Name = 'messagetemplatessettings.color2';")
sql.append("UPDATE Setting SET Value = '#eef0f4' WHERE Name = 'messagetemplatessettings.color3';")
sql.append("SELECT COUNT(*) styled FROM MessageTemplate WHERE Body LIKE N'%#b8f04a%';")
with open(os.path.join(HERE, 'emails.sql'), 'w', encoding='utf-8-sig') as f:
    f.write('\n'.join(sql) + '\n')

# previews with sample values
SAMPLE = {
    'Store.Name': 'PIX Store', 'Store.URL': 'http://localhost:59580/', 'Store.Email': 'support@pixelkeys.test',
    'Customer.FirstName': 'Sara', 'Customer.FullName': 'Sara Haddad', 'Order.OrderNumber': '12',
    'Order.CreatedOn': 'Saturday, December 19, 2026', 'Order.PaymentMethod': 'PayPal', 'Order.BillingFirstName': 'Sara', 'Order.BillingLastName': 'Haddad',
    'Order.BillingEmail': 'sara@example.com', 'Order.BillingCountry': 'Jordan', 'Order.NewNoteText': 'Your Steam key was re-sent.',
    'Product.Name': 'Elden Ring', 'BackInStockSubscription.ProductName': 'Elden Ring',
}
PRODUCTS = ('<table border="0" style="width:100%;"><tr style="background-color:#b8f04a;text-align:center;"><th>Name</th><th>Price</th><th>Qty</th><th>Total</th></tr>'
            '<tr style="background-color:#f5f7fa;text-align:center;"><td style="padding:0.6em 0.4em;text-align:left;">Grand Theft Auto V: Premium Edition<br />SKU: KEY-GTAV-PE</td>'
            '<td style="padding:0.6em 0.4em;text-align:right;">$14.99</td><td style="padding:0.6em 0.4em;text-align:center;">1</td><td style="padding:0.6em 0.4em;text-align:right;">$14.99</td></tr>'
            '<tr style="text-align:right;"><td>&nbsp;</td><td colspan="2" style="background-color:#eef0f4;padding:0.6em 0.4 em;"><strong>Order Total:</strong></td>'
            '<td style="background-color:#eef0f4;padding:0.6em 0.4 em;"><strong>$14.99</strong></td></tr></table>')
CODES = ('<div style="margin-top:24px;font-family:Segoe UI,Tahoma,Arial,sans-serif;"><div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#8a93a3;margin-bottom:8px;">Your codes</div>'
         '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:10px;background:#0c0e13;border-radius:14px;"><tr><td style="padding:14px 18px;">'
         '<div style="font-size:13px;color:#b3bacb;margin-bottom:8px;">Grand Theft Auto V: Premium Edition</div>'
         '<div style="display:inline-block;padding:8px 14px;border-radius:10px;background:#b8f04a;color:#0c0e13;font-family:Consolas,monospace;font-size:18px;font-weight:700;letter-spacing:2px;">PIX-7KQM-2WXA-9HTE</div></td></tr></table>'
         '<div style="font-size:13px;line-height:1.6;color:#8a93a3;">Copy a code and redeem it on its platform (Steam, Xbox or the app). They\'re also saved on your order page.</div></div>')
os.makedirs(os.path.join(HERE, 'preview'), exist_ok=True)
for tid, langs in T.items():
    for lang, (sub, body) in langs.items():
        html = re.sub(r'%if \(%Order\.Shippable%\).*? endif%', '', body, flags=re.S).replace('%Order.Product(s)%', PRODUCTS).replace('%Order.Codes%', CODES)
        html = re.sub(r'%([A-Za-z.()]+)%', lambda m: SAMPLE.get(m.group(1), '#'), html)
        sub = re.sub(r'%([A-Za-z.()]+)%', lambda m: SAMPLE.get(m.group(1), m.group(1)), sub)
        with open(os.path.join(HERE, 'preview', f'{tid}-{lang}.html'), 'w', encoding='utf-8') as f:
            f.write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><title>{sub}</title></head><body style="margin:0">{html}</body></html>')
print(len(T), 'emails, sql + previews written')
