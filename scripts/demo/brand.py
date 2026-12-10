"""The brand files of docs/brand: the two banners and the social preview. The mark is the hand-made file mark.svg,
and the wordmark is outlined by wordmark.py. The social preview shows docs/media/hero.png, so run render.py first.

    uv run --no-project --with fonttools python3 scripts/demo/brand.py

It needs `rsvg-convert` (`brew install librsvg`).
"""

from __future__ import annotations

import base64
import os
import re
import struct
import subprocess
from pathlib import Path

from wordmark import text_width, wordmark

MOD = "switcher"
TAGLINE = "Jump to any agent, tab or space with Cmd-K."
TAGLINE_LINES = ("Jump to any agent, tab", "or space with Cmd-K.")  # The two lines of the social preview.
CHIP = "A Herdr app mod"
SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"

# The palette of the family. Dark and light name the ink of the text, not the page.
INK, SNOW, FOG, STEEL, SLATE = "#0B1020", "#E6EDF3", "#8C9BAB", "#5B667E", "#2A3350"
ACCENT_DARK, ACCENT_LIGHT = "#9F8FEF", "#6E5DC6"
ROOT = Path(__file__).resolve().parents[2]
FONTS = ROOT / "docs" / "demo" / "fonts"
COLORS = {"dark": {"word": SNOW, "accent": ACCENT_DARK, "tagline": FOG, "chip": ACCENT_DARK},
          "light": {"word": INK, "accent": ACCENT_LIGHT, "tagline": STEEL, "chip": ACCENT_LIGHT}}

os.environ["FONTCONFIG_FILE"] = str(FONTS / "fonts.conf")


def mark_body(path: Path) -> str:
    """The shapes of mark.svg, without its <svg> element."""
    return re.search(r"<svg[^>]*>(.*)</svg>", path.read_text(), re.DOTALL).group(1).strip()


def banner(theme: str, mark: str) -> str:
    """The banner of the spec, with its content centred: the text is at most as wide as the tagline in Inter, and
    the reader's system font is close to it."""
    ink = COLORS[theme]
    word, word_w = wordmark(MOD, 96, 288, 196, ink["word"], ink["accent"])
    content = 288 + max(word_w, text_width(FONTS / "Inter-Regular.ttf", TAGLINE, 30)) - 48
    shift = round((1600 - content) / 2 - 48)
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="800" height="180" viewBox="0 0 1600 360" role="img" aria-label="{MOD}, a Herdr app mod">
  <title>{MOD}, a Herdr app mod</title>
  <g transform="translate({shift} 0)">
  <g transform="translate(48 84) scale(3)">{mark}</g>
  {word}
  <text x="288" y="252" font-family="{SANS}" font-size="30" fill="{ink['tagline']}">{TAGLINE}</text>
  <text x="288" y="300" font-family="{SANS}" font-size="22" font-weight="600" fill="{ink['chip']}">{CHIP}</text>
  </g>
</svg>
"""


def social(mark: str, window_png: Path) -> str:
    """The 1280 x 640 card: the brand at the left, and the Herdr window that bleeds off the right edge."""
    word, _ = wordmark(MOD, 72, 80, 300, SNOW, ACCENT_DARK)
    full_w, full_h = struct.unpack(">II", window_png.read_bytes()[16:24])
    data = base64.b64encode(window_png.read_bytes()).decode()
    win_x, win_y, win_w, bar = 600, 96, 720, 36
    shown_h = round(win_w * full_h / full_w)
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640" role="img" aria-label="{MOD}, a Herdr app mod">
  <title>{MOD}, a Herdr app mod</title>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{INK}"/><stop offset="1" stop-color="#2A2150"/></linearGradient>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#000" flood-opacity="0.55"/></filter>
    <clipPath id="win"><rect x="{win_x}" y="{win_y}" width="{win_w}" height="{bar + shown_h + 40}" rx="14"/></clipPath>
  </defs>
  <rect width="1280" height="640" fill="url(#bg)"/>
  <g transform="translate(80 96) scale({112 / 64:g})">{mark}</g>
  {word}
  <text x="80" y="352" font-family="Inter" font-size="30" fill="{FOG}">{TAGLINE_LINES[0]}</text>
  <text x="80" y="394" font-family="Inter" font-size="30" fill="{FOG}">{TAGLINE_LINES[1]}</text>
  <rect x="80" y="430" width="222" height="44" rx="22" fill="#151B2E" stroke="{ACCENT_DARK}" stroke-width="2"/>
  <text x="191" y="459" text-anchor="middle" font-family="Inter" font-size="22" font-weight="bold" fill="{ACCENT_DARK}">{CHIP}</text>
  <rect x="{win_x}" y="{win_y}" width="{win_w}" height="{bar + shown_h + 40}" rx="14" fill="{INK}" stroke="{SLATE}" stroke-width="2" filter="url(#shadow)"/>
  <g clip-path="url(#win)">
    <circle cx="{win_x + 20}" cy="{win_y + 18}" r="5.5" fill="#FF5F57"/><circle cx="{win_x + 38}" cy="{win_y + 18}" r="5.5" fill="#FEBC2E"/>
    <circle cx="{win_x + 56}" cy="{win_y + 18}" r="5.5" fill="#28C840"/>
    <line x1="{win_x}" y1="{win_y + bar}" x2="{win_x + win_w}" y2="{win_y + bar}" stroke="{SLATE}" stroke-width="2"/>
    <image href="data:image/png;base64,{data}" x="{win_x}" y="{win_y + bar}" width="{win_w}" height="{shown_h}"/>
  </g>
</svg>
"""


def build(out: Path = ROOT / "docs") -> None:
    brand = out / "brand"
    mark = mark_body(brand / "mark.svg")
    hero = out / "media" / "hero.png"
    if not hero.exists():
        raise SystemExit(f"{hero} is missing: run scripts/demo/render.py first")
    for theme in COLORS:
        (brand / f"banner-{theme}.svg").write_text(banner(theme, mark))
    (brand / "social-preview.svg").write_text(social(mark, hero))
    subprocess.run(["rsvg-convert", "--width", "1280", "-o", str(brand / "social-preview.png"),
                    str(brand / "social-preview.svg")], check=True)


if __name__ == "__main__":
    build()
