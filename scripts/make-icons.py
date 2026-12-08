#!/usr/bin/env python3
"""Draws the app's icons. Original artwork, MIT licensed with the rest of this repository.

    python3 scripts/make-icons.py        (needs Pillow: pip3 install pillow)

Writes:
  brand/icon.png             1024px app icon: a dial with one lap of the day marked on it.
                             Feed it to `yarn tauri icon brand/icon.png` to regenerate
                             src-tauri/icons/ (then delete the android/ and ios/ folders it adds).
  src-tauri/icons/tray.png   menu-bar icon, a black-on-transparent template image; macOS tints
                             it to match the menu bar (light, dark, highlighted).

brand/icon.svg is the same drawing for the website; keep the two in step.
"""
import math, pathlib
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
S = 4  # supersampling factor; drawn large, then scaled down for smooth edges


def arc(draw, c, r, w, a0, a1, fill):
    """A round-capped arc from a0 to a1 degrees, clockwise from 12 o'clock."""
    box = [c[0] - r, c[1] - r, c[0] + r, c[1] + r]
    draw.arc(box, a0 - 90, a1 - 90, fill=fill, width=w)
    for a in (a0, a1):
        t = math.radians(a - 90)
        x, y = c[0] + (r - w / 2) * math.cos(t), c[1] + (r - w / 2) * math.sin(t)
        draw.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=fill)


def app_icon():
    n = 1024 * S
    img = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    # Tile on Apple's 824px icon grid, with a vertical violet gradient.
    tile = Image.new("RGBA", (n, n))
    td = ImageDraw.Draw(tile)
    top, bottom = (0x7B, 0x6C, 0xF2), (0x4E, 0x3F, 0xC4)
    for y in range(n):
        k = y / n
        td.line([(0, y), (n, y)], fill=tuple(round(a + (b - a) * k) for a, b in zip(top, bottom)) + (255,))
    mask = Image.new("L", (n, n), 0)
    ImageDraw.Draw(mask).rounded_rectangle([100 * S, 100 * S, 924 * S, 924 * S], 184 * S, fill=255)
    img.paste(tile, (0, 0), mask)

    # Translucent parts go on their own layers and are blended in; drawing them straight onto
    # the tile would replace its pixels and punch see-through holes in it.
    def layer(paint):
        lay = Image.new("RGBA", (n, n), (0, 0, 0, 0))
        paint(ImageDraw.Draw(lay))
        img.alpha_composite(lay)

    c, r, w = (512 * S, 512 * S), 270 * S, 64 * S
    layer(lambda d: arc(d, c, r, w, 0, 360, (255, 255, 255, 64)))      # the day: a faint ring
    layer(lambda d: arc(d, c, r, w, 20, 150, (0x5F, 0xE3, 0xA8, 255)))  # one lap of it, green
    d = ImageDraw.Draw(img)
    # Hour marks at 12, 3, 6 and 9, and the centre: it reads as a dial.
    for a in (0, 90, 180, 270):
        t = math.radians(a - 90)
        x, y = c[0] + 150 * S * math.cos(t), c[1] + 150 * S * math.sin(t)
        layer(lambda d, x=x, y=y: d.ellipse([x - 16 * S, y - 16 * S, x + 16 * S, y + 16 * S], fill=(255, 255, 255, 150)))
    d.ellipse([c[0] - 34 * S, c[1] - 34 * S, c[0] + 34 * S, c[1] + 34 * S], fill=(255, 255, 255, 255))
    out = ROOT / "brand/icon.png"
    out.parent.mkdir(exist_ok=True)
    img.resize((1024, 1024), Image.LANCZOS).save(out)
    print("wrote", out.relative_to(ROOT))


def tray_icon():
    n = 44 * S  # 22pt menu bar at 2x
    img = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    c, r = (n / 2, n / 2), 18 * S
    for paint in (lambda d: arc(d, c, r, round(3 * S), 0, 360, (0, 0, 0, 110)),   # the day, faint
                  lambda d: arc(d, c, r, round(6 * S), 20, 150, (0, 0, 0, 255))):  # the lap, solid
        lay = Image.new("RGBA", (n, n), (0, 0, 0, 0))
        paint(ImageDraw.Draw(lay))
        img.alpha_composite(lay)
    d = ImageDraw.Draw(img)
    d.ellipse([c[0] - 3.5 * S, c[1] - 3.5 * S, c[0] + 3.5 * S, c[1] + 3.5 * S], fill=(0, 0, 0, 255))
    out = ROOT / "src-tauri/icons/tray.png"
    img.resize((44, 44), Image.LANCZOS).save(out)
    print("wrote", out.relative_to(ROOT))


if __name__ == "__main__":
    app_icon()
    tray_icon()
