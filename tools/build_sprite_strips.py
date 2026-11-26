#!/usr/bin/env python3
"""Builds Phaser spritesheet strips from a PixelLab character export (brief §10).

Reads <src>/metadata.json, takes each animation's east-facing frames and writes
one horizontal strip per animation to <out>/<anim>.png, plus manifest.json.

Feet are levelled to FEET_Y so switching animation never makes the character
bob. Grounded animations are levelled frame by frame; airborne ones (jump,
dash, shoot_down) are shifted as a whole so their arc survives.

Usage: python3 tools/build_sprite_strips.py [src] [out] [--feet N] [--pick picks.json]

--feet   feet line in the frame (default 60; must match PLAYER_ART.feetY)
--cell   shrink every frame to an N x N cell (box filter, colours snapped
         back to the frame's own palette, alpha made crisp), so a character
         generated too big matches the game's scale
--pick   JSON {"anim": {"from": "export_anim", "frames": [i, ...]}}: which export
         animation and frames make each game animation (PixelLab's animations
         start from the standing pose, which a loop must skip). Animations not
         listed are taken whole.
The frame size is read from the frames themselves (PixelLab animates on a
larger canvas than the character's own size).
"""
import json
import sys
from pathlib import Path

from PIL import Image

import argparse

args = argparse.ArgumentParser()
args.add_argument("src", nargs="?", default="src/art/Jessica")
args.add_argument("out", nargs="?", default="public/sprites/jessica")
args.add_argument("--feet", type=int, default=60)  # must match PLAYER_ART.feetY
args.add_argument("--pick", default=None)
args.add_argument("--cell", type=int, default=None)  # shrink frames to this cell size (keeps the look)
opts = args.parse_args()
FEET_Y = opts.feet
AIRBORNE = {"jump", "dash", "shoot_down"}
ALPHA_MIN = 40

src = Path(opts.src)
out = Path(opts.out)
out.mkdir(parents=True, exist_ok=True)

meta = json.loads((src / "metadata.json").read_text())
state = meta["states"][0]
anims = state["frames"]["animations"]
first = Image.open(src / next(iter(anims.values()))["east"][0])
w, h = first.size
if opts.cell:
    scale = opts.cell / w
    w = h = opts.cell
else:
    scale = 1


def shrink(img):
    if scale == 1:
        return img
    nw, nh = round(img.width * scale), round(img.height * scale)
    small = img.resize((nw, nh), Image.BOX)
    palette = img.convert("RGB").quantize(colors=48, method=Image.Quantize.MEDIANCUT)
    out = small.convert("RGB").quantize(palette=palette, dither=Image.Dither.NONE).convert("RGBA")
    out.putalpha(small.getchannel("A").point(lambda v: 255 if v >= 110 else 0))
    return out


picks = json.loads(Path(opts.pick).read_text()) if opts.pick else {}
plan = {name: {"from": name, "frames": None} for name in anims}
for name, pick in picks.items():
    if name.startswith("_"):
        continue
    plan[name] = {"from": pick.get("from", name), "frames": pick.get("frames")}
for name in picks.get("_drop", []):
    plan.pop(name, None)


def fit(img):
    """Centres a smaller frame (template animations come on the character's own,
    smaller canvas) in a w x h cell, keeping its bottom edge."""
    if img.size == (w, h):
        return img
    cell = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    cell.alpha_composite(img, ((w - img.width) // 2, h - img.height - (h - img.height) // 2))
    return cell


def bottom(img):
    box = img.getchannel("A").point(lambda a: 255 if a > ALPHA_MIN else 0).getbbox()
    return box[3] if box else h


manifest = {"frameWidth": w, "frameHeight": h, "feetY": FEET_Y, "animations": {}}
for name, spec in sorted(plan.items()):
    paths = anims[spec["from"]]["east"]
    if spec["frames"] is not None:
        paths = [paths[i] for i in spec["frames"]]
    frames = [fit(shrink(Image.open(src / p).convert("RGBA"))) for p in paths]
    if name in AIRBORNE:
        shift = FEET_Y - max(bottom(f) for f in frames)
        shifts = [shift] * len(frames)
    else:
        shifts = [FEET_Y - bottom(f) for f in frames]

    strip = Image.new("RGBA", (w * len(frames), h), (0, 0, 0, 0))
    for i, (frame, dy) in enumerate(zip(frames, shifts)):
        # Move the frame dy px down (or up if negative) inside its own cell.
        if dy >= 0:
            strip.alpha_composite(frame.crop((0, 0, w, h - dy)), (i * w, dy))
        else:
            strip.alpha_composite(frame.crop((0, -dy, w, h)), (i * w, 0))
    strip.save(out / f"{name}.png")
    manifest["animations"][name] = len(frames)
    print(f"{name:17s} {len(frames)} frames  shifts {shifts}")

(out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
print(f"-> {out}")
