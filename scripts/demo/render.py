#!/usr/bin/env python3
"""Make every image of docs/media from a real Herdr window with fictional data:

    uv run --no-project --with fonttools python3 scripts/demo/render.py [--only NAME ...] [--badges PATH]
    uv run --no-project --with fonttools python3 scripts/demo/brand.py   # then the banners and the social preview

It starts a second Herdr window with the tool of scripts/demo/herdr (its own home, its own core, your own Herdr
untouched), fills it with the fictional SHOP world of herdr/world.json, drives it, shoots each frame, and stops
the window. It waits for 20 s with no keyboard or pointer input before it opens the window, so do not touch the
machine until it prints "window ... first frame". It needs `ffmpeg` and `rsvg-convert` (`brew install ffmpeg librsvg`).

Scenes are data (SCENES below). A frame is a list of steps, a hold time and an optional key chip.
A step is one of:

    do <word> [args]       herdr-app do ...      (switcher.query:<text> sets the query)
    label <agent> k=v      hc label ...
    state <agent> <state>  agents state ...      (idle, working, blocked, done, error)
    quiet                  wait until no toast shows
    wait <seconds>

A step that starts with "?" may fail. Frame steps run first, then the window settles, then the frame is shot.
"""

from __future__ import annotations

import argparse
import os
import shlex
import shutil
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DEMO = HERE / "herdr"
MEDIA = ROOT / "docs" / "media"
FONTS = ROOT / "docs" / "demo" / "fonts"

MOD = "switcher"  # The mod id. It names the demo (HERDR_DEMO), so 3 repos can render at the same time.
WINDOW = "900x560"  # Points. A 838 px hero is then close to 1 px for 1 point.
FPS = 20
INK, SNOW = "#0B1020", "#E6EDF3"
ACCENT = "#9F8FEF"

ENV = {**os.environ, "HERDR_DEMO": MOD, "HERDR_DEMO_SIZE": WINDOW, "FONTCONFIG_FILE": str(FONTS / "fonts.conf")}


@dataclass(frozen=True)
class Frame:
    steps: tuple[str, ...] = ()
    hold: float = 1.0  # Seconds the frame shows in the GIF.
    chip: str = ""  # The text of the key chip. Empty: no chip.
    still: bool = False  # This frame is the PNG still of the scene. Default: the last frame.
    settle: float = 0.9  # Seconds to wait after the steps, before the shot.


@dataclass(frozen=True)
class Scene:
    name: str
    width: int  # px of the image: 838 for a hero, 760 for a feature.
    frames: tuple[Frame, ...]
    crop: tuple[int, int, int, int] | None = None  # x, y, w, h in window points. None: the whole window.
    setup: tuple[str, ...] = ()  # Steps before the first frame. They are not shot.


OPEN = "do mod.open --name switcher"
CLOSE = "do switcher.close"
GO = "do switcher.go"
# A hidden window shows "Loading..." under Spaces until the selected space changes and an agent gets the focus.
HOME = ("?" + CLOSE, "do space.select --index 2", "wait 1", "do space.select --index 1", "wait 1",
        "do tab.select --id tb-shop-api-1", OPEN, "do switcher.query:refunds", GO, "wait 1", "quiet")
POPUP = (110, 24, 680, 334)  # The popup of the switcher, with a margin.


def query(text: str, hold: float = 0.55, **kw) -> Frame:
    return Frame((f"do {shlex.quote('switcher.query:' + text)}",), hold, settle=0.5, **kw)


SCENES = (
    Scene("hero", 838, (
        Frame((), 1.3),
        Frame((OPEN,), 1.2, chip="⌘ K"),
        query("r"), query("ra"), query("ra 1"), query("ra 14"),
        query("ra 143", hold=1.5, still=True),
        Frame((GO,), 2.2, chip="↵"),
    ), setup=HOME),
    Scene("match", 760, (
        Frame((), 0.8),
        Frame((OPEN,), 0.9, chip="⌘ K"),
        query("sa"), query("sa 1"), query("sa 14"),
        query("sa 142", hold=1.5, still=True),
        query("142 sa", hold=1.7),
        Frame((CLOSE,), 0.6),
    ), crop=POPUP, setup=HOME),
    Scene("back", 760, (
        Frame((), 1.3),
        Frame((OPEN,), 1.4, chip="⌘ K"),
        Frame((GO,), 1.4, chip="↵"),
        Frame((OPEN,), 1.4, chip="⌘ K", still=True),
        Frame((GO,), 1.8, chip="↵"),
    ), setup=HOME + (OPEN, "do switcher.query:web", GO, OPEN, GO, "quiet")),
    Scene("badges", 760, (
        Frame((), 0.8),
        Frame((OPEN,), 1.7, chip="⌘ K"),
        Frame(("label rate-limit agent.status=build", "state rate-limit working"), 1.7),
        Frame(("label refunds agent.status=review", "state refunds done"), 1.7, still=True),
        Frame(("label backups agent.status=blocked", "state backups blocked"), 1.8),
        Frame((CLOSE,), 0.6),
    ), crop=POPUP, setup=HOME),
)


def demo(tool: str, *args: str, check: bool = True, show: bool = False) -> subprocess.CompletedProcess:
    """Run a tool of scripts/demo/herdr. Its output shows only when `show` is set, or when it fails."""
    done = subprocess.run([str(DEMO / tool), *args], env=ENV, text=True, capture_output=True)
    if show or (check and done.returncode):
        sys.stdout.write(done.stdout)
        sys.stderr.write(done.stderr)
    if check and done.returncode:
        raise SystemExit(f"{tool} {' '.join(args)} failed with exit {done.returncode}")
    return done


def toast_shows() -> bool:
    status = demo("run", "herdr-app", "status").stdout
    return '"toast"' in status


def run_step(text: str) -> None:
    optional = text.startswith("?")
    verb, *args = shlex.split(text.lstrip("?"))
    if verb == "do":
        demo("run", "herdr-app", "do", *args, check=not optional)
    elif verb == "label":
        demo("run", "hc", "label", *args)
    elif verb == "state":
        demo("agents", "state", *args)
    elif verb == "quiet":
        for _ in range(60):
            if not toast_shows():
                break
            time.sleep(0.5)
        time.sleep(0.3)
    elif verb == "wait":
        time.sleep(float(args[0]))
    else:
        raise SystemExit(f"unknown step: {text}")
    if verb != "quiet" and verb != "wait":
        time.sleep(0.25)


def chip_png(text: str, out: Path, height: int) -> None:
    """The key chip as a PNG, drawn with the fonts of docs/demo/fonts."""
    sys.path.insert(0, str(HERE))
    from wordmark import text_width

    font = height * 0.5
    width = round(text_width(FONTS / "Inter-Bold.ttf", text, font) + height * 0.9)
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">
  <rect x="1" y="1" width="{width - 2}" height="{height - 2}" rx="{height / 4:g}" fill="{INK}" fill-opacity="0.92" stroke="{ACCENT}" stroke-width="2"/>
  <text x="{width / 2:g}" y="{height * 0.67:g}" text-anchor="middle" font-family="Inter" font-size="{font:g}" font-weight="bold" fill="{SNOW}">{text}</text>
</svg>"""
    subprocess.run(["rsvg-convert", "-o", str(out)], input=svg, text=True, check=True, env=ENV)


def shoot(scene: Scene, frame: Frame, out: Path, work: Path) -> None:
    args = [str(out), "--width", str(scene.width)]
    if scene.crop:
        args += ["--crop", ",".join(map(str, scene.crop))]
    demo("shot", *args)
    if not frame.chip:
        return
    height = round(scene.width * 0.04)
    chip = work / "chip.png"
    chip_png(frame.chip, chip, height)
    margin = round(scene.width * 0.02)
    stamped = work / "stamped.png"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(out), "-i", str(chip), "-filter_complex",
                    f"overlay=W-w-{margin}:H-h-{margin}", str(stamped)], check=True)
    stamped.replace(out)


def make_gif(frames: list[tuple[Path, float]], out: Path) -> None:
    listing = out.parent / f".{out.stem}.txt"
    lines = [f"file '{path}'\nduration {hold}" for path, hold in frames] + [f"file '{frames[-1][0]}'"]
    listing.write_text("\n".join(lines) + "\n")
    try:
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(listing),
                        "-filter_complex",
                        f"fps={FPS},split[a][b];[a]palettegen=stats_mode=full[p];"
                        "[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
                        "-loop", "0", str(out)], check=True)
    finally:
        listing.unlink()


def render(scene: Scene, work: Path) -> None:
    print(f"scene {scene.name}: {len(scene.frames)} frames", flush=True)
    for step in scene.setup:
        run_step(step)
    time.sleep(0.8)
    shots: list[tuple[Path, float]] = []
    for i, frame in enumerate(scene.frames):
        for step in frame.steps:
            run_step(step)
        time.sleep(frame.settle)
        path = work / f"{scene.name}-{i:02d}.png"
        shoot(scene, frame, path, work)
        shots.append((path, frame.hold))
    make_gif(shots, MEDIA / f"{scene.name}.gif")
    still = next((p for (p, _), f in zip(shots, scene.frames) if f.still), shots[-1][0])
    shutil.copy(still, MEDIA / f"{scene.name}.png")
    print(f"  {scene.name}.gif and {scene.name}.png written", flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--only", nargs="+", choices=[s.name for s in SCENES], help="render only these scenes")
    parser.add_argument("--badges", default=str(ROOT.parent / "herdr-agent-badges"),
                        help="a clone of herdr-agent-badges, installed in the demo window")
    parser.add_argument("--keep", action="store_true", help="leave the demo window running (stop it with herdr/down)")
    args = parser.parse_args()
    MEDIA.mkdir(parents=True, exist_ok=True)
    mods = [str(ROOT)] + ([args.badges] if Path(args.badges, "install.sh").exists() else [])
    if len(mods) == 1:
        print(f"no agent-badges clone at {args.badges}: rows show no badge", file=sys.stderr)
    scenes = [s for s in SCENES if not args.only or s.name in args.only]
    work = Path(tempfile.mkdtemp(prefix=f"{MOD}-demo-"))
    try:
        demo("up", *mods[::-1], show=True)
        demo("agents", "start")
        for scene in scenes:
            render(scene, work)
    finally:
        shutil.rmtree(work, ignore_errors=True)
        if not args.keep:
            demo("down", check=False, show=True)


if __name__ == "__main__":
    main()
# signed-by: media-switcher | 2026-12-10 | claude-sonnet-5-5
