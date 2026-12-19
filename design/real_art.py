"""Product images from official art (design/real-art/).

Games use their official Steam cover; games without one, gift cards and
subscriptions use the brand logo on the brand colour, with a value chip.
The art is copyrighted by its owners: keep the store private (class demo).
Used by restyle_images.py when design/real-art/ exists.
"""
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ART_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "real-art")
F_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"

# logo key -> (background colour, recolour mode)
#   keep: logo as is; white: grey/black parts turn white; allwhite: whole logo white
LOGO = {
    "minecraft": ((38, 66, 30), "keep"), "fortnite": ((44, 58, 168), "white"),
    "valorant": ((15, 25, 35), "keep"), "roblox": ((35, 37, 40), "white"),
    "genshin": ((36, 52, 88), "white"), "lol": ((9, 20, 40), "keep"),
    "steam": ((23, 40, 60), "white"), "playstation": ((0, 67, 156), "white"),
    "psplus": ((10, 30, 80), "white"), "xbox": ((16, 124, 16), "allwhite"),
    "gamepass": ((16, 124, 16), "allwhite"), "nintendo": ((30, 30, 34), "keep"),
    "apple": ((29, 29, 31), "white"), "googleplay": ((245, 246, 248), "keep"),
    "razer": ((8, 8, 8), "keep"), "amazon": ((35, 47, 62), "white"),
    "netflix": ((10, 10, 10), "keep"), "disney": ((14, 26, 67), "allwhite"),
    "spotify": ((18, 18, 18), "keep"), "shahid": ((12, 12, 14), "white"),
    "osn": ((12, 12, 14), "keep"), "primevideo": ((0, 5, 13), "keep"),
    "appletv": ((10, 10, 10), "white"), "youtube": ((15, 15, 15), "white"),
    "crunchyroll": ((22, 22, 22), "keep"), "hbomax": ((0, 43, 231), "white"),
    "anghami": ((40, 16, 80), "white"),
}

# product slug -> (art key, value chip or None)
PRODUCT_ART = {
    "minecraft-java-and-bedrock-edition-pc": ("minecraft", "JAVA & BEDROCK"),
    "grand-theft-auto-v-premium-edition-rockstar": ("gta5", None),
    "red-dead-redemption-2-rockstar": ("rdr2", None),
    "ea-sports-fc-26-standard-edition-ea-app": ("fc26", None),
    "elden-ring-steam": ("eldenring", None),
    "cyberpunk-2077-gog": ("cyberpunk", None),
    "call-of-duty-black-ops-6-xbox-series-x-s": ("bo6", None),
    "hogwarts-legacy-steam": ("hogwarts", None),
    "the-witcher-3-wild-hunt-complete-edition-gog": ("witcher3", None),
    "forza-horizon-5-xbox-pc": ("forza5", None),
    "rust-steam": ("rust", None),
    "palworld-steam": ("palworld", None),
    "fortnite-account-50-plus-skins-full-access": ("fortnite", "ACCOUNT"),
    "valorant-account-immortal-rank-30-skins": ("valorant", "ACCOUNT"),
    "steam-account-20-random-games": ("steam", "ACCOUNT"),
    "minecraft-java-account-full-access": ("minecraft", "ACCOUNT"),
    "rocket-league-account-champion-rank": ("rocketleague", "ACCOUNT"),
    "ea-fc-26-ultimate-team-starter-account": ("fc26", "ACCOUNT"),
    "fortnite-1-000-v-bucks": ("fortnite", "1,000 V-BUCKS"),
    "fortnite-2-800-v-bucks": ("fortnite", "2,800 V-BUCKS"),
    "fortnite-5-000-v-bucks": ("fortnite", "5,000 V-BUCKS"),
    "fortnite-13-500-v-bucks": ("fortnite", "13,500 V-BUCKS"),
    "valorant-475-vp": ("valorant", "475 VP"),
    "valorant-1-000-vp": ("valorant", "1,000 VP"),
    "valorant-2-050-vp": ("valorant", "2,050 VP"),
    "valorant-5-350-vp": ("valorant", "5,350 VP"),
    "roblox-800-robux": ("roblox", "800 ROBUX"),
    "roblox-2-000-robux": ("roblox", "2,000 ROBUX"),
    "roblox-4-500-robux": ("roblox", "4,500 ROBUX"),
    "apex-legends-1-000-apex-coins": ("apex", "1,000 COINS"),
    "call-of-duty-2-400-cod-points": ("bo6", "2,400 CP"),
    "ea-sports-fc-26-2-800-fc-points": ("fc26", "2,800 FC POINTS"),
    "pubg-mobile-660-uc": ("pubg", "660 UC"),
    "genshin-impact-980-genesis-crystals": ("genshin", "980 CRYSTALS"),
    "league-of-legends-1-380-rp": ("lol", "1,380 RP"),
    "netflix-gift-card-usd-25": ("netflix", "$25"),
    "netflix-gift-card-usd-50": ("netflix", "$50"),
    "netflix-premium-1-month-subscription": ("netflix", "1 MONTH"),
    "disney-plus-premium-1-month": ("disney", "1 MONTH"),
    "disney-plus-premium-12-months": ("disney", "12 MONTHS"),
    "spotify-premium-individual-3-months": ("spotify", "3 MONTHS"),
    "spotify-premium-individual-12-months": ("spotify", "12 MONTHS"),
    "shahid-vip-1-month": ("shahid", "VIP · 1 MONTH"),
    "shahid-vip-12-months": ("shahid", "VIP · 12 MONTHS"),
    "osn-plus-3-months": ("osn", "3 MONTHS"),
    "amazon-prime-video-1-month": ("primevideo", "1 MONTH"),
    "apple-tv-plus-3-months": ("appletv", "3 MONTHS"),
    "youtube-premium-1-month": ("youtube", "1 MONTH"),
    "crunchyroll-mega-fan-12-months": ("crunchyroll", "12 MONTHS"),
    "hbo-max-1-month": ("hbomax", "1 MONTH"),
    "anghami-plus-6-months": ("anghami", "PLUS · 6 MONTHS"),
    "playstation-store-gift-card-usd-10": ("playstation", "$10"),
    "playstation-store-gift-card-usd-25": ("playstation", "$25"),
    "playstation-store-gift-card-usd-50": ("playstation", "$50"),
    "playstation-plus-essential-12-months": ("psplus", "12 MONTHS"),
    "xbox-gift-card-usd-25": ("xbox", "$25"),
    "xbox-gift-card-usd-50": ("xbox", "$50"),
    "xbox-game-pass-ultimate-1-month": ("gamepass", "1 MONTH"),
    "xbox-game-pass-ultimate-3-months": ("gamepass", "3 MONTHS"),
    "steam-wallet-gift-card-usd-20": ("steam", "$20"),
    "steam-wallet-gift-card-usd-50": ("steam", "$50"),
    "nintendo-eshop-card-usd-35": ("nintendo", "$35"),
    "apple-gift-card-usd-25": ("apple", "$25"),
    "google-play-gift-card-usd-15": ("googleplay", "$15"),
    "google-play-gift-card-usd-25": ("googleplay", "$25"),
    "razer-gold-usd-20": ("razer", "GOLD · $20"),
    "amazon-gift-card-usd-50": ("amazon", "$50"),
}


def available():
    return os.path.isdir(ART_DIR)


def _find(key):
    for name in (f"{key}-tall.jpg", f"{key}-wide.jpg", f"{key}.png", f"{key}.jpg"):
        p = os.path.join(ART_DIR, name)
        if os.path.exists(p):
            return p, name.split(".")[0].rsplit("-", 1)[-1] if "-" in name else "logo"
    raise FileNotFoundError(key)


def _cover_fill(img, W, H):
    s = max(W / img.width, H / img.height)
    r = img.resize((int(img.width * s) + 1, int(img.height * s) + 1), Image.LANCZOS)
    return r.crop(((r.width - W) // 2, (r.height - H) // 2, (r.width - W) // 2 + W, (r.height - H) // 2 + H))


def _recolor(logo, mode):
    if mode == "keep":
        return logo
    px = logo.load()
    for y in range(logo.height):
        for x in range(logo.width):
            r, g, b, a = px[x, y]
            if not a:
                continue
            if mode == "allwhite" or (max(r, g, b) - min(r, g, b) < 40):
                px[x, y] = (255, 255, 255, a)
    return logo


def _chip(img, text):
    d = ImageDraw.Draw(img)
    W, H = img.size
    size = 40
    f = ImageFont.truetype(F_BOLD, size)
    while d.textlength(text, font=f) > W - 140 and size > 22:
        size -= 2
        f = ImageFont.truetype(F_BOLD, size)
    tw = d.textlength(text, font=f)
    w, h = int(tw + 56), 72
    x, y = (W - w) // 2, H - h - 44
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).rounded_rectangle([x, y, x + w, y + h], radius=h // 2, fill=(8, 10, 14, 200))
    img.alpha_composite(layer)
    bb = d.textbbox((0, 0), text, font=f)
    d.text((x + 28, y + (h - (bb[3] - bb[1])) // 2 - bb[1]), text, font=f, fill=(255, 255, 255))


def _rounded(img, radius):
    m = Image.new("L", img.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, img.width - 1, img.height - 1], radius=radius, fill=255)
    img = img.convert("RGBA")
    img.putalpha(m)
    return img


def compose(key, chip=None, size=800):
    W = H = size
    path, kind = _find(key)
    art = Image.open(path).convert("RGBA")
    if kind in ("tall", "wide"):
        img = _cover_fill(art, W, H).filter(ImageFilter.GaussianBlur(28))
        img.alpha_composite(Image.new("RGBA", (W, H), (8, 10, 14, 120)))
        box_w, box_h = (int(W * .64), int(H * .94)) if kind == "tall" else (int(W * .94), int(H * .6))
        s = min(box_w / art.width, box_h / art.height)
        a = _rounded(art.resize((int(art.width * s), int(art.height * s)), Image.LANCZOS), 18)
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        x, y = (W - a.width) // 2, (H - a.height) // 2
        ImageDraw.Draw(sh).rounded_rectangle([x + 6, y + 18, x + a.width + 6, y + a.height + 18], radius=22, fill=(0, 0, 0, 160))
        img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(22)))
        img.alpha_composite(a, (x, y))
    else:
        bg, mode = LOGO[key]
        img = Image.new("RGBA", (W, H), bg + (255,))
        light = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        tone = (255, 255, 255, 34) if sum(bg) < 600 else (0, 0, 0, 14)
        ImageDraw.Draw(light).ellipse([-W * .2, -H * .5, W * .9, H * .6], fill=tone)
        img.alpha_composite(light.filter(ImageFilter.GaussianBlur(W // 6)))
        logo = _recolor(art.copy(), mode)
        bbox = logo.getbbox()
        if bbox:
            logo = logo.crop(bbox)
        s = min(W * .66 / logo.width, H * .34 / logo.height)
        logo = logo.resize((max(1, int(logo.width * s)), max(1, int(logo.height * s))), Image.LANCZOS)
        img.alpha_composite(logo, ((W - logo.width) // 2, (H - logo.height) // 2 - (40 if chip else 0)))
    if chip:
        _chip(img, chip)
    return img
