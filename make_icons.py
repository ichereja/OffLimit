"""Generate 16/48/128 icons and a 440x280 promo tile.

Run: python make_icons.py
"""
import math
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).parent
ICONS = ROOT / "icons"
ICONS.mkdir(exist_ok=True)

BG = (18, 18, 18, 255)       # #121212
FG = (255, 255, 255, 255)
TRANS = (0, 0, 0, 0)


def find_bold(size: int):
    for path in (
        "C:/Windows/Fonts/segoeuib.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
    ):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def make_icon(size: int) -> Image.Image:
    """Transparent background + big white 'no' symbol (circle + slash)."""
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), TRANS)
    draw = ImageDraw.Draw(img)

    pad = max(scale, s // 32)
    circle_thickness = max(scale, s // 8)
    bbox = (pad, pad, s - 1 - pad, s - 1 - pad)
    draw.ellipse(bbox, outline=FG, width=circle_thickness)

    cx, cy = s / 2, s / 2
    r = (s - 2 * pad) / 2 - circle_thickness / 2
    angle = math.radians(-45)
    dx, dy = math.cos(angle) * r, math.sin(angle) * r
    slash_w = max(scale, s // 8)
    draw.line(
        [(cx - dx, cy - dy), (cx + dx, cy + dy)],
        fill=FG,
        width=slash_w,
    )

    return img.resize((size, size), Image.LANCZOS)


def make_promo() -> Image.Image:
    W, H = 440, 280
    img = Image.new("RGBA", (W, H), BG)
    draw = ImageDraw.Draw(img)

    border_w = 6
    draw.rectangle([0, 0, W - 1, H - 1], outline=FG, width=border_w)

    # Icon on the left, vertically centered
    icon_size = 130
    icon = make_icon(icon_size)
    icon_x = 30
    icon_y = (H - icon_size) // 2
    img.paste(icon, (icon_x, icon_y), icon)

    title_font = find_bold(46)
    sub_font = find_bold(13)

    text_x = icon_x + icon_size + 28  # 188

    line1 = "OFF"
    line2 = "LIMIT"
    sub = "BLOCK DISTRACTING SITES"

    b1 = draw.textbbox((0, 0), line1, font=title_font)
    b2 = draw.textbbox((0, 0), line2, font=title_font)
    bs = draw.textbbox((0, 0), sub, font=sub_font)

    h1 = b1[3] - b1[1]
    h2 = b2[3] - b2[1]
    hs = bs[3] - bs[1]
    gap = 2
    sub_gap = 14
    total_h = h1 + gap + h2 + sub_gap + hs
    start_y = (H - total_h) // 2

    draw.text((text_x - b1[0], start_y - b1[1]), line1, fill=FG, font=title_font)
    y2 = start_y + h1 + gap
    draw.text((text_x - b2[0], y2 - b2[1]), line2, fill=FG, font=title_font)
    y3 = y2 + h2 + sub_gap
    draw.text((text_x - bs[0], y3 - bs[1]), sub, fill=FG, font=sub_font)

    return img


for sz in (16, 48, 128):
    out = ICONS / f"icon{sz}.png"
    make_icon(sz).save(out, "PNG")
    print(f"wrote {out}")

promo_path = ROOT / "promo-440x280.png"
make_promo().save(promo_path, "PNG")
print(f"wrote {promo_path}")
