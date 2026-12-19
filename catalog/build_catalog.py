# -*- coding: utf-8 -*-
"""Generates product/category images and catalog.sql from catalog_data.py.

Usage:  python build_catalog.py
Then:   sqlcmd -S localhost -E -d PixelKeys -C -f 65001 -b -i catalog.sql
(restart the site afterwards: nopCommerce caches catalog data)
"""
import io
import os
import re

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

from catalog_data import CATEGORIES, PRODUCTS

HERE = os.path.dirname(os.path.abspath(__file__))
IMG_DIR = os.path.join(HERE, "images")
os.makedirs(IMG_DIR, exist_ok=True)
FONT_BIG = r"C:\Windows\Fonts\seguibl.ttf"
FONT_SMALL = r"C:\Windows\Fonts\bahnschrift.ttf"

KIND_TAG = {"key": "GAME KEY", "account": "ACCOUNT", "currency": "TOP-UP", "sub": "SUBSCRIPTION", "card": "GIFT CARD"}


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def fit_font(draw, text, path, max_w, start):
    size = start
    while size > 20:
        f = ImageFont.truetype(path, size)
        if draw.textlength(text, font=f) <= max_w:
            return f
        size -= 4
    return ImageFont.truetype(path, size)


def make_image(big, small, tag, c1, c2, size=800):
    c1, c2 = hex_rgb(c1), hex_rgb(c2)
    W = H = size
    img = Image.new("RGB", (W, H), (10, 10, 20))
    # diagonal gradient wash
    grad = Image.new("RGB", (W, H))
    gp = grad.load()
    for y in range(H):
        for x in range(0, W, 4):
            t = (x + y) / (W + H)
            col = tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3))
            for dx in range(4):
                gp[x + dx, y] = col
    img = Image.blend(img, grad, 0.28)
    d = ImageDraw.Draw(img)
    # grid lines for a "cyber" feel
    for i in range(0, W, 40):
        d.line([(i, 0), (i, H)], fill=(255, 255, 255, 8), width=1)
    img = Image.blend(img, Image.new("RGB", (W, H), (10, 10, 20)), 0.55)
    # glowing frame
    glow = Image.new("RGB", (W, H), (0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.rounded_rectangle([40, 40, W - 40, H - 40], radius=48, outline=c2, width=10)
    glow = glow.filter(ImageFilter.GaussianBlur(18))
    img = ImageChops.add(img, glow)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([40, 40, W - 40, H - 40], radius=48, outline=c2, width=4)
    # tag pill
    tf = ImageFont.truetype(FONT_SMALL, 30)
    tw = d.textlength(tag, font=tf)
    d.rounded_rectangle([80, 90, 80 + tw + 44, 140], radius=25, fill=c1)
    d.text((80 + 22, 98), tag, font=tf, fill=(255, 255, 255))
    # big text with glow
    bf = fit_font(d, big, FONT_BIG, W - 180, 150)
    bw = d.textlength(big, font=bf)
    bbox = d.textbbox((0, 0), big, font=bf)
    bh = bbox[3] - bbox[1]
    by = H // 2 - bh // 2 - 40 - bbox[1]
    txt_glow = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(txt_glow).text(((W - bw) / 2, by), big, font=bf, fill=c2)
    txt_glow = txt_glow.filter(ImageFilter.GaussianBlur(14))
    img = ImageChops.add(img, txt_glow)
    d = ImageDraw.Draw(img)
    d.text(((W - bw) / 2, by), big, font=bf, fill=(255, 255, 255))
    # small line
    sf = fit_font(d, small, FONT_SMALL, W - 200, 48)
    sw = d.textlength(small, font=sf)
    d.text(((W - sw) / 2, by + bbox[3] + 40), small, font=sf, fill=c2)
    # footer
    ff = ImageFont.truetype(FONT_SMALL, 28)
    foot = "INSTANT DIGITAL DELIVERY"
    fw = d.textlength(foot, font=ff)
    d.text(((W - fw) / 2, H - 130), foot, font=ff, fill=(200, 200, 220))
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=86, optimize=True)
    return buf.getvalue()


def slugify(s):
    s = s.lower().replace("&", "and").replace("$", "usd-").replace("+", "-plus")
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def q(s):
    return "NULL" if s is None else "N'" + str(s).replace("'", "''") + "'"


# ---------------- description templates ----------------
def full_desc(p):
    n, pl, rg = p["name"], p["platform"], p["region"]
    common = (f"<ul><li><strong>Platform:</strong> {pl}</li><li><strong>Region:</strong> {rg}</li>"
              f"<li><strong>Delivery:</strong> Instant. Your code appears on the order page and in your email.</li></ul>")
    if p["kind"] == "key":
        body = (f"<h3>What you get</h3><p>An official digital activation key for <strong>{n}</strong>.</p>{common}"
                f"<h3>How to activate</h3><ol><li>Open {pl} and sign in.</li><li>Choose <em>Activate a product</em> / <em>Redeem a code</em>.</li>"
                f"<li>Enter the key from your order and start playing.</li></ol>")
    elif p["kind"] == "account":
        body = (f"<h3>What you get</h3><p>A full-access <strong>{n}</strong>. You receive the login email and password.</p>{common}"
                f"<h3>After purchase</h3><ol><li>Sign in with the details from your order.</li><li>Change the password and recovery email right away.</li>"
                f"<li>Enjoy. Every account comes with a 30-day replacement warranty.</li></ol>")
    elif p["kind"] == "currency":
        body = (f"<h3>What you get</h3><p>A top-up code for <strong>{n}</strong>.</p>{common}"
                f"<h3>How to redeem</h3><ol><li>Go to the official redeem page or the in-game store.</li><li>Sign in to your account.</li>"
                f"<li>Enter the code and the balance is added instantly.</li></ol>")
    elif p["kind"] == "sub":
        body = (f"<h3>What you get</h3><p>A prepaid code for <strong>{n}</strong>.</p>{common}"
                f"<h3>How to redeem</h3><ol><li>Open the service's official redeem page.</li><li>Sign in or create an account.</li>"
                f"<li>Enter the code. Your subscription starts when you activate it.</li></ol>")
    else:
        body = (f"<h3>What you get</h3><p>A digital <strong>{n}</strong> code.</p>{common}"
                f"<h3>How to redeem</h3><ol><li>Sign in to your {pl} account.</li><li>Open <em>Redeem gift card</em>.</li>"
                f"<li>Enter the code and the value is added to your balance.</li></ol>")
    return body


def full_desc_ar(p):
    n, pl, rg = p["name_ar"], p["platform"], p["region"]
    common = (f"<ul><li><strong>المنصة:</strong> {pl}</li><li><strong>المنطقة:</strong> {rg}</li>"
              f"<li><strong>التسليم:</strong> فوري. يظهر الكود في صفحة الطلب وفي بريدك الإلكتروني.</li></ul>")
    if p["kind"] == "key":
        body = (f"<h3>ماذا ستحصل؟</h3><p>مفتاح تفعيل رقمي رسمي لـ <strong>{n}</strong>.</p>{common}"
                f"<h3>طريقة التفعيل</h3><ol><li>افتح {pl} وسجّل الدخول.</li><li>اختر <em>تفعيل منتج</em> / <em>استرداد كود</em>.</li>"
                f"<li>أدخل المفتاح من طلبك وابدأ اللعب.</li></ol>")
    elif p["kind"] == "account":
        body = (f"<h3>ماذا ستحصل؟</h3><p><strong>{n}</strong>. ستحصل على البريد الإلكتروني وكلمة المرور.</p>{common}"
                f"<h3>بعد الشراء</h3><ol><li>سجّل الدخول بالبيانات الموجودة في طلبك.</li><li>غيّر كلمة المرور وبريد الاسترداد فوراً.</li>"
                f"<li>استمتع! كل حساب يأتي مع ضمان استبدال لمدة 30 يوماً.</li></ol>")
    elif p["kind"] == "currency":
        body = (f"<h3>ماذا ستحصل؟</h3><p>كود شحن لـ <strong>{n}</strong>.</p>{common}"
                f"<h3>طريقة الاستخدام</h3><ol><li>ادخل إلى صفحة الاسترداد الرسمية أو متجر اللعبة.</li><li>سجّل الدخول إلى حسابك.</li>"
                f"<li>أدخل الكود وسيُضاف الرصيد فوراً.</li></ol>")
    elif p["kind"] == "sub":
        body = (f"<h3>ماذا ستحصل؟</h3><p>كود مدفوع مسبقاً لـ <strong>{n}</strong>.</p>{common}"
                f"<h3>طريقة الاستخدام</h3><ol><li>افتح صفحة الاسترداد الرسمية للخدمة.</li><li>سجّل الدخول أو أنشئ حساباً.</li>"
                f"<li>أدخل الكود. يبدأ اشتراكك عند التفعيل.</li></ol>")
    else:
        body = (f"<h3>ماذا ستحصل؟</h3><p>كود رقمي لـ <strong>{n}</strong>.</p>{common}"
                f"<h3>طريقة الاستخدام</h3><ol><li>سجّل الدخول إلى حسابك في {pl}.</li><li>افتح <em>استرداد بطاقة هدية</em>.</li>"
                f"<li>أدخل الكود وستُضاف القيمة إلى رصيدك.</li></ol>")
    return body


# ---------------- SQL ----------------
PRODUCT_DEFAULTS = {
    "ParentGroupedProductId": 0, "VendorId": 0, "ApprovedRatingSum": 0, "NotApprovedRatingSum": 0,
    "ApprovedTotalReviews": 0, "NotApprovedTotalReviews": 0, "SubjectToAcl": 0, "LimitedToStores": 0,
    "IsGiftCard": 0, "GiftCardTypeId": 0, "RequireOtherProducts": 0, "AutomaticallyAddRequiredProducts": 0,
    "IsDownload": 0, "DownloadId": 0, "UnlimitedDownloads": 0, "MaxNumberOfDownloads": 0,
    "DownloadActivationTypeId": 0, "HasSampleDownload": 0, "SampleDownloadId": 0, "HasUserAgreement": 0,
    "IsRecurring": 0, "RecurringCycleLength": 0, "RecurringCyclePeriodId": 0, "RecurringTotalCycles": 0,
    "IsRental": 0, "RentalPriceLength": 0, "RentalPricePeriodId": 0, "IsShipEnabled": 0, "IsFreeShipping": 0,
    "ShipSeparately": 0, "AdditionalShippingCharge": 0, "DeliveryDateId": 0, "IsTaxExempt": 0, "TaxCategoryId": 0,
    "ManageInventoryMethodId": 1, "ProductAvailabilityRangeId": 0, "UseMultipleWarehouses": 0, "WarehouseId": 0,
    "DisplayStockAvailability": 1, "DisplayStockQuantity": 0, "MinStockQuantity": 0, "LowStockActivityId": 0,
    "NotifyAdminForQuantityBelow": 5, "BackorderModeId": 0, "AllowBackInStockSubscriptions": 1,
    "OrderMinimumQuantity": 1, "OrderMaximumQuantity": 10, "AllowAddingOnlyExistingAttributeCombinations": 0,
    "DisplayAttributeCombinationImagesOnly": 0, "NotReturnable": 1, "DisableBuyButton": 0, "DisableWishlistButton": 0,
    "AvailableForPreOrder": 0, "CallForPrice": 0, "ProductCost": 0, "CustomerEntersPrice": 0,
    "MinimumCustomerEnteredPrice": 0, "MaximumCustomerEnteredPrice": 0, "BasepriceEnabled": 0, "BasepriceAmount": 0,
    "BasepriceUnitId": 0, "BasepriceBaseAmount": 0, "BasepriceBaseUnitId": 0, "Weight": 0, "Length": 0, "Width": 0,
    "Height": 0, "Deleted": 0, "AgeVerification": 0, "MinimumAgeToPurchase": 0, "ProductTypeId": 5,
    "ProductTemplateId": 1, "VisibleIndividually": 1, "AllowCustomerReviews": 1, "Published": 1,
}


def lit(v):
    if isinstance(v, str):
        return v if v in ("GETUTCDATE()", "NULL") or v.startswith("@") else q(v)
    if isinstance(v, bool):
        return "1" if v else "0"
    return str(v)


def insert(table, cols):
    return f"INSERT INTO [{table}] ({', '.join('[' + c + ']' for c in cols)}) VALUES ({', '.join(lit(v) for v in cols.values())});"


def picture_sql(var, data, seo, alt):
    return "\n".join([
        insert("Picture", {"MimeType": "image/jpeg", "SeoFilename": seo, "AltAttribute": alt, "TitleAttribute": alt, "IsNew": 1}),
        f"SET {var} = SCOPE_IDENTITY();",
        f"INSERT INTO [PictureBinary] ([PictureId], [BinaryData]) VALUES ({var}, 0x{data.hex()});",
    ])


def localized(entity_var, group, key, value):
    return insert("LocalizedProperty", {"EntityId": entity_var, "LanguageId": "@ar", "LocaleKeyGroup": group,
                                        "LocaleKey": key, "LocaleValue": value})


def main():
    out = ["SET NOCOUNT ON;", "SET XACT_ABORT ON;",
           "IF EXISTS (SELECT 1 FROM Category WHERE Name = N'In-Game Currency') THROW 50000, 'Catalog already imported', 1;",
           "BEGIN TRAN;",
           "DECLARE @ar int = (SELECT Id FROM Language WHERE UniqueSeoCode = 'ar');",
           "IF @ar IS NULL THROW 50001, 'Arabic language not found', 1;",
           "DECLARE @pic int, @prod int;"]
    slugs = set()

    def unique_slug(s):
        base, i = s, 2
        while s in slugs:
            s = f"{base}-{i}"
            i += 1
        slugs.add(s)
        return s

    # categories (parents first)
    for key, (name, name_ar, desc, desc_ar, parent, order, c1, c2) in CATEGORIES.items():
        var = "@cat_" + key.replace("-", "_")
        data = make_image(name.upper(), "Shop now", "CATEGORY", c1, c2)
        open(os.path.join(IMG_DIR, f"category-{key}.jpg"), "wb").write(data)
        out.append(f"DECLARE {var} int;")
        out.append(picture_sql("@pic", data, key, name))
        out.append(insert("Category", {
            "Name": name, "Description": f"<p>{desc}</p>", "MetaTitle": name, "MetaDescription": desc,
            "CategoryTemplateId": 1, "ParentCategoryId": ("@cat_" + parent.replace("-", "_")) if parent else 0,
            "PictureId": "@pic", "PageSize": 12, "AllowCustomersToSelectPageSize": 1, "PageSizeOptions": "12, 24, 48",
            "ShowOnHomepage": 0 if parent else 1, "SubjectToAcl": 0, "LimitedToStores": 0, "Published": 1, "Deleted": 0,
            "DisplayOrder": order, "CreatedOnUtc": "GETUTCDATE()", "UpdatedOnUtc": "GETUTCDATE()",
            "PriceRangeFiltering": 1, "PriceFrom": 0, "PriceTo": 0, "ManuallyPriceRange": 0, "RestrictFromVendors": 0}))
        out.append(f"SET {var} = SCOPE_IDENTITY();")
        out.append(insert("UrlRecord", {"EntityName": "Category", "Slug": unique_slug(key), "EntityId": var, "IsActive": 1, "LanguageId": 0}))
        out.append(localized(var, "Category", "Name", name_ar))
        out.append(localized(var, "Category", "Description", f"<p>{desc_ar}</p>"))

    for i, p in enumerate(PRODUCTS):
        cat = CATEGORIES[p["cat"]]
        c1, c2 = cat[6], cat[7]
        slug = unique_slug(slugify(p["name"]))
        data = make_image(p["img"][0], p["img"][1], KIND_TAG[p["kind"]], c1, c2)
        open(os.path.join(IMG_DIR, f"{slug}.jpg"), "wb").write(data)
        out.append(f"-- {p['sku']}")
        out.append(picture_sql("@pic", data, slug, p["name"]))
        cols = dict(PRODUCT_DEFAULTS)
        cols.update({
            "Name": p["name"], "Sku": p["sku"], "ShortDescription": p["short"], "FullDescription": full_desc(p),
            "MetaTitle": p["name"], "MetaDescription": p["short"], "ShowOnHomepage": int(p["featured"]),
            "StockQuantity": 40 + (i * 37) % 460, "Price": p["price"], "OldPrice": p["old"],
            "MarkAsNew": int(p["new"]), "DisplayOrder": i, "CreatedOnUtc": "GETUTCDATE()", "UpdatedOnUtc": "GETUTCDATE()",
        })
        out.append(insert("Product", cols))
        out.append("SET @prod = SCOPE_IDENTITY();")
        out.append(insert("Product_Picture_Mapping", {"PictureId": "@pic", "ProductId": "@prod", "DisplayOrder": 1}))
        cat_vars = ["@cat_" + p["cat"].replace("-", "_")]
        if cat[4]:
            cat_vars.append("@cat_" + cat[4].replace("-", "_"))
        for cv in cat_vars:
            out.append(insert("Product_Category_Mapping", {"CategoryId": cv, "ProductId": "@prod", "IsFeaturedProduct": 0, "DisplayOrder": i}))
        out.append(insert("UrlRecord", {"EntityName": "Product", "Slug": slug, "EntityId": "@prod", "IsActive": 1, "LanguageId": 0}))
        out.append(localized("@prod", "Product", "Name", p["name_ar"]))
        out.append(localized("@prod", "Product", "ShortDescription", p["short_ar"]))
        out.append(localized("@prod", "Product", "FullDescription", full_desc_ar(p)))

    out += ["COMMIT;",
            "SELECT (SELECT COUNT(*) FROM Category) AS categories, (SELECT COUNT(*) FROM Product) AS products, "
            "(SELECT COUNT(*) FROM Picture) AS pictures, (SELECT COUNT(*) FROM LocalizedProperty WHERE LanguageId=@ar) AS arabic_texts;"]
    open(os.path.join(HERE, "catalog.sql"), "w", encoding="utf-8").write("\n".join(out))
    print(f"{len(CATEGORIES)} categories, {len(PRODUCTS)} products -> catalog.sql, images in {IMG_DIR}")


if __name__ == "__main__":
    main()
