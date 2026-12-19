"""Builds the "NeonDark" (marketplace) nopCommerce theme from the stock DefaultClean theme.

1. copies Themes/DefaultClean -> Themes/NeonDark (DefaultClean itself is never modified)
2. rewrites light colours in styles.css / styles.rtl.css to dark ones, per CSS property
3. copies design/market.css and design/theme-views/ into the theme and loads it after the main stylesheet

Re-run after editing market.css:  python design/build_theme.py
"""
import json
import os
import re
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THEMES = os.path.join(ROOT, "src", "Presentation", "Nop.Web", "Themes")
SRC = os.path.join(THEMES, "DefaultClean")
DST = os.path.join(THEMES, "NeonDark")
HERE = os.path.dirname(os.path.abspath(__file__))

LIGHT_BG = {"#fff", "#ffffff", "white"}
SOFT_BG = {"#f6f6f6", "#f9f9f9", "#fafafa", "#f3f3f3", "#f2f2f2", "#f0f0f0", "#eee", "#eeeeee",
           "#eaeaea", "#e6e6e6", "#e9eff6", "rgba(242, 242, 242, 1)"}
MID_BG = {"#ddd", "#dddddd", "#ccc", "#cccccc", "#cecece", "#e1e1e1"}
LINE = LIGHT_BG | SOFT_BG | MID_BG | {"#bbb", "#c0c0c0", "#cacece", "#cfd6e1", "#cedbe1"}
DARK_TEXT = {"#444", "#333", "#222", "#000", "#555", "#6b6b6b", "#757575"}
GREY_TEXT = {"#777", "#888", "#999", "#aaa", "#909090"}

COLOR_RE = re.compile(r"#[0-9a-fA-F]{3,6}\b|rgba\(\s*242,\s*242,\s*242,\s*1\)|\bwhite\b")


def recolor(prop, value):
    prop = prop.strip().lower()

    def sub(mapping):
        return COLOR_RE.sub(lambda m: mapping(m.group(0).lower()) or m.group(0), value)

    if prop.startswith("background"):
        return sub(lambda c: "var(--nd-surface)" if c in LIGHT_BG else
                   "var(--nd-surface-2)" if c in SOFT_BG else
                   "var(--nd-surface-3)" if c in MID_BG else None)
    if prop.startswith("border") or prop.startswith("outline") or prop in ("box-shadow",):
        return sub(lambda c: "var(--nd-line)" if c in LINE else None)
    if prop == "color":
        return sub(lambda c: "var(--nd-text)" if c in DARK_TEXT else "var(--nd-muted)" if c in GREY_TEXT else None)
    return value


DECL_RE = re.compile(r"([a-zA-Z-]+)\s*:\s*([^;{}]+)(;|(?=}))")


def transform(css):
    css = css.replace("--accent-blue-color: #4ab2f1;", "--accent-blue-color: #8b5cf6;")
    css = css.replace("--accent-blue-active-color: #248ece;", "--accent-blue-active-color: #cbf776;")
    css = css.replace("--gray-color: #6B6B6B;", "--gray-color: #a3a3c2;")
    css = css.replace("--dark-gray-color: #444;", "--dark-gray-color: #ececf8;")
    return DECL_RE.sub(lambda m: f"{m.group(1)}: {recolor(m.group(1), m.group(2))}{m.group(3)}", css)


FONT_LINKS = """
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600;700&display=swap" />
<script src="~/Themes/NeonDark/Content/js/market.js" defer></script>
"""


def main():
    if os.path.exists(DST):
        shutil.rmtree(DST)
    shutil.copytree(SRC, DST)
    json.dump({
        "SystemName": "NeonDark",
        "FriendlyName": "Marketplace Dark (gaming store)",
        "SupportRTL": True,
        "PreviewImageUrl": "~/Themes/NeonDark/preview.jpg",
        "PreviewText": "Clean dark marketplace theme with one lime accent, based on DefaultClean",
    }, open(os.path.join(DST, "theme.json"), "w", encoding="utf-8"), indent=2)

    css_dir = os.path.join(DST, "Content", "css")
    for name in ("styles.css", "styles.rtl.css"):
        path = os.path.join(css_dir, name)
        css = open(path, encoding="utf-8-sig").read()
        open(path, "w", encoding="utf-8").write(transform(css))
    shutil.copy(os.path.join(HERE, "market.css"), os.path.join(css_dir, "market.css"))
    js_dir = os.path.join(DST, "Content", "js")
    os.makedirs(js_dir, exist_ok=True)
    shutil.copy(os.path.join(HERE, "market.js"), os.path.join(js_dir, "market.js"))
    views = os.path.join(HERE, "theme-views")
    for dirpath, _, files in os.walk(views):
        for f in files:
            rel = os.path.relpath(os.path.join(dirpath, f), views)
            dst = os.path.join(DST, "Views", rel)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy(os.path.join(dirpath, f), dst)
    for extra in os.listdir(os.path.join(HERE, "theme-images")) if os.path.isdir(os.path.join(HERE, "theme-images")) else []:
        shutil.copy(os.path.join(HERE, "theme-images", extra), os.path.join(DST, "Content", "images", extra))

    head = os.path.join(DST, "Views", "Shared", "Head.cshtml")
    src = open(head, encoding="utf-8-sig").read()
    marker = 'NopHtml.AppendCssFileParts($"~/Themes/{themeName}/Content/css/styles{(supportRtl ? ".rtl" : "")}.css");'
    assert marker in src, "Head.cshtml changed upstream"
    # AppendCssFileParts puts each file in FRONT of the earlier ones, so add market.css first to have it load last
    src = src.replace(marker, 'NopHtml.AppendCssFileParts($"~/Themes/{themeName}/Content/css/market.css");\n    ' + marker)
    src += FONT_LINKS
    open(head, "w", encoding="utf-8").write(src)
    if os.path.exists(os.path.join(HERE, "preview.jpg")):
        shutil.copy(os.path.join(HERE, "preview.jpg"), os.path.join(DST, "preview.jpg"))
    print("NeonDark theme written to", DST)


if __name__ == "__main__":
    main()
