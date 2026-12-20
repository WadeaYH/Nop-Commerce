"""PIX Store logo, favicon and store-name SQL.

Logo: a lime rounded tile with a pixel-art "P" (the P's bowl hides a small pixel heart of 4 blocks
that reads as a game "pixel"), then the wordmark PIX (lime) STORE (white).
Writes design/assets/logo-pix.png, design/assets/pix-mark.png, design/assets/favicon.ico and design/brand.sql.
Run: python design/make_logo.py
"""
import io
import os
import time

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "assets")
os.makedirs(OUT, exist_ok=True)
F_BLACK = r"C:\Windows\Fonts\seguibl.ttf"
LIME = (184, 240, 74, 255)
LIME_DEEP = (111, 154, 28, 255)
INK = (12, 14, 19, 255)
PURPLE = (124, 92, 255, 255)
WHITE = (255, 255, 255, 255)

# 7 x 9 pixel "P"; 1 = ink block, 2 = purple accent block (the "pixel" in the bowl)
P = [
    "111110.",
    "1111111",
    "11...11",
    "11.2.11",
    "1111111",
    "111111.",
    "11.....",
    "11.....",
    "11.....",
]


def mark(size):
    """The square app mark at `size` px."""
    S = 8
    big = size * S
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = int(big * .26)
    # 3D lip like the site's buttons
    d.rounded_rectangle([0, int(big * .06), big - 1, big - 1], radius=r, fill=LIME_DEEP)
    d.rounded_rectangle([0, 0, big - 1, int(big * .94)], radius=r, fill=LIME)
    cols, rows = len(P[0]), len(P)
    cell = int(big * .086)
    gx = (big - cols * cell) // 2 + int(cell * .15)
    gy = (int(big * .94) - rows * cell) // 2
    gap = max(1, cell // 9)
    for y, row in enumerate(P):
        for x, ch in enumerate(row):
            if ch == ".":
                continue
            c = PURPLE if ch == "2" else INK
            d.rectangle([gx + x * cell + gap, gy + y * cell + gap, gx + (x + 1) * cell - gap, gy + (y + 1) * cell - gap], fill=c)
    # sparkle pixels top-right
    sp = cell
    sx, sy = big - int(big * .2), int(big * .12)
    d.rectangle([sx, sy, sx + sp * .7, sy + sp * .7], fill=WHITE)
    return img.resize((size, size), Image.LANCZOS)


def wordmark(height=64, store_color=WHITE):
    S = 4
    H = height * S
    font = ImageFont.truetype(F_BLACK, int(38 * S))
    tmp = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    w1 = int(tmp.textlength("PIX", font=font))
    w2 = int(tmp.textlength("STORE", font=font))
    gap = int(10 * S)
    W = H + int(16 * S) + w1 + gap + w2 + int(4 * S)
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    img.alpha_composite(mark(H), (0, 0))
    d = ImageDraw.Draw(img)
    bb = d.textbbox((0, 0), "PIX", font=font)
    y = (int(H * .94) - (bb[3] - bb[1])) // 2 - bb[1]
    x = H + int(16 * S)
    d.text((x, y), "PIX", font=font, fill=LIME)
    d.text((x + w1 + gap, y), "STORE", font=font, fill=store_color)
    if store_color != WHITE:
        d.text((x, y), "PIX", font=font, fill=(79, 128, 10, 255))
    return img.resize((W // 2, H // 2), Image.LANCZOS)  # 2x for sharp display at 32-40px


def png(img):
    b = io.BytesIO()
    img.save(b, "PNG", optimize=True)
    return b.getvalue()


def q(s):
    return "N'" + s.replace("'", "''") + "'"


logo = png(wordmark())
open(os.path.join(OUT, "logo-pix.png"), "wb").write(logo)
open(os.path.join(OUT, "pix-mark.png"), "wb").write(png(mark(512)))
os.makedirs(os.path.join(HERE, "theme-images"), exist_ok=True)
open(os.path.join(HERE, "theme-images", "logo-pix-light.png"), "wb").write(png(wordmark(store_color=INK)))
mark(256).save(os.path.join(OUT, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])

ver = time.strftime("%m%d%H%M")
sql = f"""SET NOCOUNT ON;
-- PIX Store: new logo picture (replaces the bytes of the current store logo), store name and titles
DECLARE @logo int = (SELECT CAST(Value AS int) FROM Setting WHERE Name = 'storeinformationsettings.logopictureid');
UPDATE PictureBinary SET BinaryData = 0x{logo.hex()} WHERE PictureId = @logo;
UPDATE Picture SET MimeType = N'image/png', IsNew = 1, SeoFilename = N'pix-store-logo-v{ver}', AltAttribute = N'PIX Store', TitleAttribute = N'PIX Store' WHERE Id = @logo;
UPDATE Store SET Name = N'PIX Store', CompanyName = N'PIX Store', DefaultTitle = N'PIX Store',
  HomepageTitle = N'PIX Store | Game keys, top-ups and gift cards',
  HomepageDescription = N'Official game keys, in-game currency, streaming plans and gift cards. Codes arrive in seconds.',
  DefaultMetaDescription = N'PIX Store: official game keys, top-ups and gift cards with instant delivery.'
  WHERE Id = 1;
UPDATE EmailAccount SET DisplayName = N'PIX Store' WHERE Id = 1;
UPDATE LocaleStringResource SET ResourceValue = N'PIX STORE' WHERE ResourceName = 'pixelkeys.pdf.storename';
UPDATE Setting SET Value = N' | ' WHERE Name = 'seosettings.pagetitleseparator';
-- Arabic titles for the home page
DELETE FROM LocalizedProperty WHERE LocaleKeyGroup = 'Store' AND EntityId = 1 AND LanguageId = 2 AND LocaleKey IN ('HomepageTitle', 'HomepageDescription', 'DefaultTitle', 'Name');
INSERT INTO LocalizedProperty (EntityId, LanguageId, LocaleKeyGroup, LocaleKey, LocaleValue) VALUES
 (1, 2, 'Store', 'Name', N'PIX Store'),
 (1, 2, 'Store', 'DefaultTitle', N'PIX Store'),
 (1, 2, 'Store', 'HomepageTitle', N'PIX Store | مفاتيح الألعاب والشحن وبطاقات الهدايا'),
 (1, 2, 'Store', 'HomepageDescription', N'مفاتيح ألعاب رسمية وعملات ألعاب واشتراكات بث وبطاقات هدايا. يصلك الرمز خلال ثوانٍ.');
SELECT Name, DefaultTitle FROM Store WHERE Id = 1;
"""
open(os.path.join(HERE, "brand.sql"), "w", encoding="utf-8-sig").write(sql)
print("logo", len(logo), "bytes; brand.sql written")
