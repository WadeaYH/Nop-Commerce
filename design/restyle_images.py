"""Marketplace image set: product + category covers, homepage tiles and the logo.

Replaces the pictures already in the database (matched by SeoFilename), so no product,
order or cart data changes. Homepage tile art goes into the theme (design/theme-images/).

Product images use official art from design/real-art/ (see real_art.py) when that folder exists.

Usage:  python design/restyle_images.py ["STORE NAME"]
        sqlcmd -S localhost -E -d PixelKeys -C -f 65001 -b -i design/restyle_images.sql
        python design/build_theme.py
        then delete src/Presentation/Nop.Web/wwwroot/images/thumbs/* and restart the site
"""
import hashlib
import time
import io
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "catalog"))
import build_catalog as bc  # noqa: E402
from catalog_data import CATEGORIES, PRODUCTS  # noqa: E402
import real_art  # noqa: E402  official art, used when design/real-art/ exists

THEME_IMG = os.path.join(HERE, "theme-images")
os.makedirs(THEME_IMG, exist_ok=True)
F_BLACK = r"C:\Windows\Fonts\seguibl.ttf"
F_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
F_SEMI = r"C:\Windows\Fonts\seguisb.ttf"
BG = (14, 16, 22)
ACCENT = (184, 240, 74)
STORE_NAME = (sys.argv[1] if len(sys.argv) > 1 else "YOUR STORE").upper()

# muted hues, picked per product so a category is not one flat colour
HUES = [(124, 92, 255), (64, 132, 255), (0, 170, 190), (34, 170, 110), (230, 160, 40),
        (235, 95, 70), (220, 60, 120), (150, 90, 230)]
BRAND = {"netflix": (229, 9, 20), "spotify": (30, 185, 84), "shahid": (40, 170, 160), "disney": (40, 80, 200),
         "playstation": (0, 90, 200), "xbox": (16, 124, 16), "steam": (40, 80, 130), "nintendo": (228, 0, 15),
         "apple": (120, 120, 135), "google": (52, 168, 83), "roblox": (200, 50, 50), "valorant": (255, 70, 85),
         "fortnite": (100, 90, 240), "pubg": (240, 160, 30), "minecraft": (90, 160, 60), "osn": (200, 150, 40),
         "game pass": (16, 124, 16), "fifa": (30, 160, 90), "ea sports": (30, 160, 90), "free fire": (240, 120, 30)}


def hue_for(text):
    low = text.lower()
    for k, v in BRAND.items():
        if k in low:
            return v
    return HUES[int(hashlib.md5(text.encode()).hexdigest(), 16) % len(HUES)]


def mix(a, b, t):
    return tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3))


def fit(draw, text, path, max_w, start, min_size=28):
    size = start
    f = ImageFont.truetype(path, size)
    while draw.textlength(text, font=f) > max_w and size > min_size:
        size -= 2
        f = ImageFont.truetype(path, size)
    return f


def wrap(draw, text, path, max_w, start, lines=2):
    """Largest font size where text fits in `lines` lines of max_w."""
    words = text.split()
    for size in range(start, 30, -2):
        f = ImageFont.truetype(path, size)
        out, cur = [], ""
        for w in words:
            t = (cur + " " + w).strip()
            if draw.textlength(t, font=f) <= max_w:
                cur = t
            else:
                if cur:
                    out.append(cur)
                cur = w
        out.append(cur)
        if len(out) <= lines and all(draw.textlength(o, font=f) <= max_w for o in out):
            return f, out
    return ImageFont.truetype(path, 30), [text]


def grain(img, amount=10, seed=1):
    rnd = random.Random(seed)
    w, h = img.size
    noise = Image.new("L", (w // 2, h // 2))
    noise.putdata([rnd.randint(0, 255) for _ in range(noise.width * noise.height)])
    noise = noise.resize((w, h))
    layer = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    layer.putalpha(noise.point(lambda v: int(v * amount / 255)))
    img.alpha_composite(layer)


def backdrop(W, H, hue, seed, light=(0.8, 0.15)):
    img = Image.new("RGBA", (W, H), mix(BG, hue, .16) + (255,))
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    cx, cy = int(W * light[0]), int(H * light[1])
    r = int(max(W, H) * .55)
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=mix(hue, (255, 255, 255), .1) + (120,))
    glow = glow.filter(ImageFilter.GaussianBlur(max(W, H) // 5))
    img.alpha_composite(glow)
    # two big rotated slabs for depth
    for i, (scale, alpha, ang) in enumerate([(1.0, 70, 18), (.72, 55, -10)]):
        s = int(min(W, H) * scale)
        slab = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        ImageDraw.Draw(slab).rounded_rectangle([0, 0, s - 1, s - 1], radius=s // 7,
                                               fill=mix(hue, (255, 255, 255), .08 * i) + (alpha,))
        slab = slab.rotate(ang, expand=True, resample=Image.BICUBIC)
        img.alpha_composite(slab, (int(W * .55 - i * W * .05), int(H * .35 + i * H * .12)))
    grain(img, 12, seed)
    return img


def cover(title, sub, tag, seed_text, size=800):
    W = H = size
    hue = hue_for(seed_text)
    img = backdrop(W, H, hue, len(seed_text))
    d = ImageDraw.Draw(img)
    pad = 64
    tf = ImageFont.truetype(F_SEMI, 26)
    d.rounded_rectangle([pad, pad, pad + 14, pad + 14], radius=3, fill=mix(hue, (255, 255, 255), .45))
    d.text((pad + 26, pad - 9), tag, font=tf, fill=(230, 232, 240, 210))
    f, lines = wrap(d, title, F_BLACK, W - 2 * pad, 132)
    lh = int(f.size * 1.02)
    sub_f = fit(d, sub, F_SEMI, W - 2 * pad, 38)
    y = H - pad - 74 - lh * len(lines)
    for ln in lines:
        d.text((pad - 4, y), ln, font=f, fill=(255, 255, 255))
        y += lh
    d.text((pad, H - pad - 44), sub, font=sub_f, fill=mix(hue, (255, 255, 255), .62))
    return img


def jpeg(img, q=88):
    buf = io.BytesIO()
    img.convert("RGB").save(buf, "JPEG", quality=q, optimize=True, progressive=True)
    return buf.getvalue()


def fan(img, covers, box, rtl=False):
    """Draw product covers fanned inside box=(x0, y0, x1, y1)."""
    x0, y0, x1, y1 = box
    n = len(covers)
    cs = int(min((x1 - x0) / (1 + .62 * (n - 1)) * .9, (y1 - y0) * .8))
    angs = [-9, 0, 9][:n] if n == 3 else ([0] if n == 1 else [-6, 6])
    order = [0, 2, 1] if n == 3 else list(range(n))
    total = cs + int(cs * .62) * (n - 1)
    start = x0 + ((x1 - x0) - total) // 2
    for i in order:
        c = covers[i].resize((cs, cs), Image.LANCZOS)
        m = Image.new("L", (cs, cs), 0)
        ImageDraw.Draw(m).rounded_rectangle([0, 0, cs - 1, cs - 1], radius=cs // 16, fill=255)
        c.putalpha(m)
        a = angs[i] * (-1 if rtl else 1)
        c = c.rotate(a, expand=True, resample=Image.BICUBIC)
        sh = Image.new("RGBA", c.size, (0, 0, 0, 0))
        sh.putalpha(c.split()[3].point(lambda v: int(v * .65)))
        sh = sh.filter(ImageFilter.GaussianBlur(cs // 14))
        x = start + int(cs * .62) * i - (c.width - cs) // 2
        y = y0 + ((y1 - y0) - cs) // 2 - (c.height - cs) // 2 + (-int(cs * .04) if i == 1 and n == 3 else int(cs * .04))
        img.alpha_composite(sh, (x + cs // 30, y + cs // 14))
        img.alpha_composite(c, (x, y))


def scrim(img, rtl, strength=235, reach=.62, bottom=False):
    W, H = img.size
    g = Image.new("L", (W, H))
    px = g.load()
    if bottom:
        for y in range(H):
            t = max(0.0, (y / H - (1 - reach)) / reach)
            v = int(strength * t ** 1.3)
            for x in range(W):
                px[x, y] = v
    else:
        col = []
        for x in range(W):
            xx = (W - 1 - x) if rtl else x
            t = max(0.0, 1 - xx / (W * reach))
            col.append(int(strength * t ** 1.4))
        for x in range(W):
            for y in range(H):
                px[x, y] = col[x]
    layer = Image.new("RGBA", (W, H), BG + (0,))
    layer.putalpha(g)
    img.alpha_composite(layer)


def hero_tiles(product_covers):
    by_slug = product_covers
    main_keys = ["grand-theft-auto-v-premium-edition-rockstar", "elden-ring-steam",
                 "the-witcher-3-wild-hunt-complete-edition-gog"]
    tiles = {
        "hero-keys": dict(size=(1400, 880), hue=(124, 92, 255), covers=main_keys, box=(.5, .1, .98, .9), mode="side"),
        "hero-topups": dict(size=(800, 420), hue=(230, 140, 40), mode="bottom",
                            covers=["fortnite-2-800-v-bucks", "valorant-1-000-vp"], box=(.52, .03, .99, .62)),
        "hero-streaming": dict(size=(800, 420), hue=(229, 9, 20), mode="bottom",
                               covers=["netflix-premium-1-month-subscription", "shahid-vip-1-month"], box=(.52, .03, .99, .62)),
    }
    for key, t in tiles.items():
        W, H = t["size"]
        for rtl in (False, True):
            img = backdrop(W, H, t["hue"], len(key), light=(.2 if rtl else .8, .2))
            bx = t["box"]
            if rtl:
                bx = (1 - bx[2], bx[1], 1 - bx[0], bx[3])
            covers = [by_slug[s] for s in t["covers"] if s in by_slug]
            fan(img, covers, (int(W * bx[0]), int(H * bx[1]), int(W * bx[2]), int(H * bx[3])), rtl)
            if t["mode"] == "side":
                scrim(img, rtl, 240, .62)
                scrim(img, rtl, 160, .45, bottom=True)
            else:
                scrim(img, rtl, 245, .55, bottom=True)
            name = key + ("-rtl" if rtl else "") + ".jpg"
            open(os.path.join(THEME_IMG, name), "wb").write(jpeg(img, 86))


def logo():
    S = 4
    H = 64 * S
    font = ImageFont.truetype(F_BLACK, 40 * S)
    tmp = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    tw = int(tmp.textlength(STORE_NAME, font=font))
    W = H + 18 * S + tw + 4 * S
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, H - 1, H - 1], radius=16 * S, fill=ACCENT + (255,))
    ink = BG + (255,)
    # key glyph
    d.ellipse([14 * S, 14 * S, 34 * S, 34 * S], outline=ink, width=6 * S)
    d.line([(30 * S, 30 * S), (50 * S, 50 * S)], fill=ink, width=6 * S)
    d.line([(42 * S, 42 * S), (36 * S, 48 * S)], fill=ink, width=5 * S)
    d.line([(48 * S, 48 * S), (43 * S, 53 * S)], fill=ink, width=5 * S)
    bb = d.textbbox((0, 0), STORE_NAME, font=font)
    d.text((H + 18 * S, (H - (bb[3] - bb[1])) // 2 - bb[1]), STORE_NAME, font=font, fill=(255, 255, 255, 255))
    img = img.resize((W // 2, H // 2), Image.LANCZOS)  # 2x for sharp display at 32-40px
    buf = io.BytesIO()
    img.save(buf, "PNG", optimize=True)
    return buf.getvalue()


def q(s):
    return "N'" + s.replace("'", "''") + "'"


# Each run gives the pictures a new file name (seo-name-v<stamp>), so browsers that cached
# the old picture under the old name load the new one instead of showing the stale copy.
VERSION = time.strftime("%m%d%H%M")


def match(seo, col="SeoFilename"):
    return f"({col} = {q(seo)} OR {col} LIKE {q(seo + '-v[0-9]%')})"


def update_sql(seo, data, mime="image/jpeg"):
    return (f"UPDATE pb SET BinaryData = 0x{data.hex()} FROM PictureBinary pb JOIN Picture p ON p.Id = pb.PictureId "
            f"WHERE {match(seo, 'p.SeoFilename')};\n"
            f"UPDATE Picture SET MimeType = {q(mime)}, IsNew = 1, SeoFilename = {q(seo + '-v' + VERSION)} WHERE {match(seo)};\n"
            f"SET @n = @n + @@ROWCOUNT;")


def main():
    sql = ["SET NOCOUNT ON;", "SET XACT_ABORT ON;", "BEGIN TRAN;", "DECLARE @n int = 0;"]
    slugs, covers = set(), {}
    for p in PRODUCTS:
        s = bc.slugify(p["name"])
        base, i = s, 2
        while s in slugs:
            s = f"{base}-{i}"
            i += 1
        slugs.add(s)
        title = " ".join(w if any(ch.isdigit() for ch in w) or (len(w) <= 3 and w not in ("OPS", "RED")) else w.capitalize()
                         for w in p["img"][0].split())
        if real_art.available() and s in real_art.PRODUCT_ART:
            img = real_art.compose(*real_art.PRODUCT_ART[s])
        else:
            img = cover(title, p["img"][1], bc.KIND_TAG[p["kind"]], p["name"])
        covers[s] = img
        data = jpeg(img)
        open(os.path.join(bc.IMG_DIR, f"{s}.jpg"), "wb").write(data)
        sql.append(update_sql(s, data))
    # category tiles: product art only, the page prints the (translated) category name over it
    slug_of = dict(zip([p["name"] for p in PRODUCTS], list(covers)))
    for key, (name, _ar, _d, _dar, parent, *_rest) in CATEGORIES.items():
        members = [slug_of[p["name"]] for p in PRODUCTS
                   if p["cat"] == key or CATEGORIES[p["cat"]][4] == key]
        picks = [covers[m] for m in members[:3]]
        W, H = 800, 600
        img = backdrop(W, H, hue_for(name), len(key), light=(.75, .1))
        fan(img, picks, (int(W * .08), int(H * .02), int(W * .92), int(H * .72)))
        scrim(img, False, 235, .5, bottom=True)
        data = jpeg(img)
        open(os.path.join(bc.IMG_DIR, f"category-{key}.jpg"), "wb").write(data)
        sql.append(update_sql(key, data))
    hero_tiles(covers)
    lg = logo()
    open(os.path.join(HERE, "assets", "logo.png"), "wb").write(lg)
    sql.append(update_sql("store-logo", lg, "image/png"))
    sql += ["COMMIT;", "SELECT @n AS pictures_updated;"]
    open(os.path.join(HERE, "restyle_images.sql"), "w", encoding="utf-8").write("\n".join(sql))
    print(f"{len(CATEGORIES)} categories + {len(PRODUCTS)} products restyled, hero tiles in {THEME_IMG}, logo '{STORE_NAME}'")


if __name__ == "__main__":
    main()
