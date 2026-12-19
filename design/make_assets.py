"""Creates the logo + homepage banners and an SQL file that installs them.

Usage:  python design/make_assets.py ["STORE NAME"]
        sqlcmd -S localhost -E -d PixelKeys -C -f 65001 -b -i design/assets.sql
        (restart the site afterwards)
The store name only affects the logo text; default is a placeholder.
"""
import io
import json
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PRODUCT_IMG = os.path.join(ROOT, "catalog", "images")
OUT = os.path.join(HERE, "assets")
os.makedirs(OUT, exist_ok=True)
F_BLACK = r"C:\Windows\Fonts\seguibl.ttf"
F_COND = r"C:\Windows\Fonts\bahnschrift.ttf"
VIOLET, CYAN, PINK = (139, 92, 246), (34, 211, 238), (236, 72, 153)

STORE_NAME = (sys.argv[1] if len(sys.argv) > 1 else "YOUR STORE").upper()


def glow_text(img, xy, text, font, fill, glow, blur=12):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).text(xy, text, font=font, fill=glow + (255,))
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    img.alpha_composite(layer)
    ImageDraw.Draw(img).text(xy, text, font=font, fill=fill)


def logo():
    W, H = 760, 160
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # icon: rounded hexagon-ish badge with a key
    badge = Image.new("RGBA", (130, 130), (0, 0, 0, 0))
    bd = ImageDraw.Draw(badge)
    bd.rounded_rectangle([8, 8, 122, 122], radius=30, outline=VIOLET + (255,), width=7)
    bd.ellipse([30, 34, 72, 76], outline=CYAN + (255,), width=8)          # key bow
    bd.line([(66, 70), (100, 104)], fill=CYAN + (255,), width=9)            # key blade
    bd.line([(86, 90), (76, 100)], fill=CYAN + (255,), width=8)             # tooth
    bd.line([(96, 100), (88, 108)], fill=CYAN + (255,), width=8)
    gl = badge.filter(ImageFilter.GaussianBlur(8))
    img.alpha_composite(gl, (14, 15))
    img.alpha_composite(badge, (14, 15))
    font = ImageFont.truetype(F_BLACK, 66)
    while d.textlength(STORE_NAME, font=font) > W - 190 and font.size > 30:
        font = ImageFont.truetype(F_BLACK, font.size - 4)
    glow_text(img, (170, 20), STORE_NAME, font, (255, 255, 255), VIOLET, 10)
    sub = ImageFont.truetype(F_COND, 24)
    d = ImageDraw.Draw(img)
    d.text((174, 106), "GAMES · TOP-UPS · STREAMING · GIFT CARDS", font=sub, fill=CYAN)
    img = img.crop(img.getbbox())
    buf = io.BytesIO()
    img.save(buf, "PNG", optimize=True)
    return buf.getvalue()


BANNERS = [
    dict(key="banner-game-keys", title="GAME KEYS", accent="UP TO 80% OFF",
         sub="Steam · Xbox · EA App · Rockstar · GOG", link="/game-keys", c1=VIOLET, c2=CYAN,
         imgs=["grand-theft-auto-v-premium-edition-rockstar.jpg", "elden-ring-steam.jpg",
               "the-witcher-3-wild-hunt-complete-edition-gog.jpg"]),
    dict(key="banner-top-ups", title="INSTANT TOP-UPS", accent="V-BUCKS · VP · ROBUX · UC",
         sub="Delivered in seconds, 24/7", link="/in-game-currency", c1=(245, 158, 11), c2=(239, 68, 68),
         imgs=["fortnite-2-800-v-bucks.jpg", "valorant-1-000-vp.jpg", "pubg-mobile-660-uc.jpg"]),
    dict(key="banner-streaming", title="STREAM MORE", accent="NETFLIX · SHAHID · DISNEY+",
         sub="Subscriptions & gift cards for every platform", link="/streaming", c1=(225, 29, 72), c2=VIOLET,
         imgs=["netflix-premium-1-month-subscription.jpg", "shahid-vip-1-month.jpg", "disney-plus-premium-1-month.jpg"]),
]


def banner(b):
    W, H = 1600, 560
    img = Image.new("RGBA", (W, H), (8, 8, 16, 255))
    px = img.load()
    for y in range(0, H, 2):
        for x in range(0, W, 2):
            t = x / W
            c = tuple(int(b["c1"][i] * (1 - t) * .35 + b["c2"][i] * t * .30 + 8) for i in range(3))
            for dy in (0, 1):
                for dx in (0, 1):
                    px[x + dx, y + dy] = c + (255,)
    # product cards, tilted; middle card drawn last so it sits on top
    for i in (0, 2, 1):
        path = os.path.join(PRODUCT_IMG, b["imgs"][i])
        if not os.path.exists(path):
            continue
        card = Image.open(path).convert("RGBA").resize((300, 300))
        mask = Image.new("L", card.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, 299, 299], radius=24, fill=255)
        card.putalpha(mask)
        card = card.rotate([8, 0, -8][i], expand=True, resample=Image.BICUBIC)
        shadow = Image.new("RGBA", card.size, b["c2"] + (0,))
        shadow.putalpha(card.split()[3].point(lambda a: int(a * .7)))
        shadow = shadow.filter(ImageFilter.GaussianBlur(22))
        x, y = 820 + i * 240, [140, 100, 140][i]
        img.alpha_composite(shadow, (x, y))
        img.alpha_composite(card, (x, y))
    big = ImageFont.truetype(F_BLACK, 96)
    while ImageDraw.Draw(img).textlength(b["title"], font=big) > 680:
        big = ImageFont.truetype(F_BLACK, big.size - 4)
    glow_text(img, (90, 150), b["title"], big, (255, 255, 255), b["c1"], 16)
    acc = ImageFont.truetype(F_COND, 46)
    glow_text(img, (96, 280), b["accent"], acc, b["c2"], b["c2"], 10)
    d = ImageDraw.Draw(img)
    d.text((96, 348), b["sub"], font=ImageFont.truetype(F_COND, 30), fill=(200, 200, 225))
    # CTA pill
    d.rounded_rectangle([96, 410, 330, 470], radius=30, fill=b["c1"])
    d.text((128, 421), "SHOP NOW  ›", font=ImageFont.truetype(F_COND, 30), fill=(255, 255, 255))
    buf = io.BytesIO()
    img.convert("RGB").save(buf, "JPEG", quality=88, optimize=True)
    return buf.getvalue()


def q(s):
    return "N'" + s.replace("'", "''") + "'"


def picture_sql(var, data, mime, seo, alt):
    return (f"DELETE pb FROM PictureBinary pb JOIN Picture p ON p.Id = pb.PictureId WHERE p.SeoFilename = {q(seo)};\n"
            f"DELETE FROM Picture WHERE SeoFilename = {q(seo)};\n"
            f"INSERT INTO Picture (MimeType, SeoFilename, AltAttribute, TitleAttribute, IsNew) VALUES ({q(mime)}, {q(seo)}, {q(alt)}, {q(alt)}, 1);\n"
            f"SET {var} = SCOPE_IDENTITY();\n"
            f"INSERT INTO PictureBinary (PictureId, BinaryData) VALUES ({var}, 0x{data.hex()});")


def main():
    sql = ["SET NOCOUNT ON;", "SET XACT_ABORT ON;", "BEGIN TRAN;", "DECLARE @logo int, @b1 int, @b2 int, @b3 int;"]
    data = logo()
    open(os.path.join(OUT, "logo.png"), "wb").write(data)
    sql.append(picture_sql("@logo", data, "image/png", "store-logo", "Store logo"))
    sql.append("UPDATE Setting SET Value = CAST(@logo AS nvarchar(20)) WHERE Name = 'storeinformationsettings.logopictureid';")
    slides = []
    for i, b in enumerate(BANNERS, 1):
        data = banner(b)
        open(os.path.join(OUT, b["key"] + ".jpg"), "wb").write(data)
        sql.append(picture_sql(f"@b{i}", data, "image/jpeg", b["key"], b["title"].title()))
        slides.append((f"@b{i}", b))
    parts = []
    for var, b in slides:
        parts.append("N'{\"PictureId\":' + CAST(" + var + " AS nvarchar(20)) + N',\"TitleText\":\"" + b["title"].title()
                     + "\",\"LinkUrl\":\"" + b["link"] + "\",\"AltText\":\"" + b["title"].title() + "\"}'")
    sql.append("UPDATE Setting SET Value = N'[' + " + " + N',' + ".join(parts) + " + N']' WHERE Name = 'swipersettings.slides';")
    sql.append("UPDATE Setting SET Value = 'True' WHERE Name = 'swipersettings.shownavigation';")
    sql.append("UPDATE Setting SET Value = '4500' WHERE Name = 'swipersettings.autoplaydelay';")
    sql.append("COMMIT;")
    sql.append("SELECT Name, LEFT(Value, 300) FROM Setting WHERE Name IN ('storeinformationsettings.logopictureid', 'swipersettings.slides');")
    open(os.path.join(HERE, "assets.sql"), "w", encoding="utf-8").write("\n".join(sql))
    print("logo + banners written to", OUT, "| assets.sql ready | logo text:", STORE_NAME)


if __name__ == "__main__":
    main()
