"""The wordmark of a mod as outlined SVG paths, and the width of a text in a font.

The outlines come from JetBrains Mono ExtraBold (OFL, in docs/demo/fonts), so the wordmark looks the same in
every browser, with no font on the reader's machine. A hyphen is a one-cell block, in its own colour. A word with
no hyphen gets a cursor block after its last letter, in the same colour.

    uv run --no-project --with fonttools python3 scripts/demo/wordmark.py switcher > wordmark.svg
"""

from __future__ import annotations

import sys
from functools import cache
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

FONT = Path(__file__).resolve().parents[2] / "docs" / "demo" / "fonts" / "JetBrainsMono-ExtraBold.ttf"
BLOCK_HEIGHT = 0.18  # em
BLOCK_WIDTH = 0.5  # of a cell, for the cursor block


@cache
def _font(path: str) -> TTFont:
    return TTFont(path)


def text_width(font_path: str | Path, text: str, size: float) -> float:
    """The advance width of `text` in px at `size`, without kerning."""
    font = _font(str(font_path))
    cmap, hmtx = font.getBestCmap(), font["hmtx"]
    return sum(hmtx[cmap[ord(char)]][0] for char in text) * size / font["head"].unitsPerEm


def wordmark(text: str, size: float, x: float, baseline: float, fill: str, accent: str) -> tuple[str, float]:
    """The SVG of the wordmark with its left edge at x and its baseline at `baseline`, and its width in px."""
    font = _font(str(FONT))
    cmap, glyphs, hmtx = font.getBestCmap(), font.getGlyphSet(), font["hmtx"]
    em = font["head"].unitsPerEm
    scale = size / em
    pen = SVGPathPen(glyphs, ntos=lambda value: f"{value:g}")
    cursor, block = 0, None
    for char in text:
        name = cmap[ord(char)]
        advance = hmtx[name][0]
        if char == "-":
            bounds = BoundsPen(glyphs)
            glyphs[name].draw(bounds)
            block = (cursor, (bounds.bounds[1] + bounds.bounds[3]) / 2, advance)
        else:
            glyphs[name].draw(TransformPen(pen, (1, 0, 0, 1, cursor, 0)))
        cursor += advance
    svg = (f'<path transform="translate({x:g} {baseline:g}) scale({scale:g} {-scale:g})" fill="{fill}" '
           f'd="{pen.getCommands()}"/>')
    if block:
        left, middle, advance = block
        top = baseline - (middle + BLOCK_HEIGHT * em / 2) * scale
        svg += (f'<rect x="{x + left * scale:g}" y="{top:.2f}" width="{advance * scale:g}" '
                f'height="{BLOCK_HEIGHT * size:g}" fill="{accent}"/>')
        return svg, cursor * scale
    advance = hmtx[cmap[ord("m")]][0]
    left = cursor + advance * (1 - BLOCK_WIDTH) / 2
    svg += (f'<rect x="{x + left * scale:g}" y="{baseline - BLOCK_HEIGHT * size:g}" '
            f'width="{advance * BLOCK_WIDTH * scale:g}" height="{BLOCK_HEIGHT * size:g}" fill="{accent}"/>')
    return svg, (cursor + advance) * scale


if __name__ == "__main__":
    word = sys.argv[1] if len(sys.argv) > 1 else "switcher"
    body, width = wordmark(word, 96, 0, 96, "#E6EDF3", "#9F8FEF")
    sys.stdout.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{width:g}" height="130" '
                     f'viewBox="0 0 {width:g} 130" role="img" aria-label="{word}">{body}</svg>\n')
