#!/usr/bin/env python3
"""Builds Phaser spritesheet strips from a PixelLab character export (brief §10).

Reads <src>/metadata.json, takes each animation's east-facing frames and writes
one horizontal strip per animation to <out>/<anim>.png, plus manifest.json.

Feet are levelled to FEET_Y so switching animation never makes the character
bob. Grounded animations are levelled frame by frame; airborne ones (jump,
dash, shoot_down) are shifted as a whole so their arc survives.

Usage: python3 tools/build_sprite_strips.py [src] [out]
"""
import json
import sys
from pathlib import Path

from PIL import Image

FEET_Y = 60  # must match PLAYER_ART.feetY in src/config/playerArt.js
AIRBORNE = {"jump", "dash", "shoot_down"}
ALPHA_MIN = 40

src = Path(sys.argv[1] if len(sys.argv) > 1 else "src/art/Jessica")
out = Path(sys.argv[2] if len(sys.argv) > 2 else "public/sprites/jessica")
out.mkdir(parents=True, exist_ok=True)

meta = json.loads((src / "metadata.json").read_text())
state = meta["states"][0]
w, h = state["character"]["size"]["width"], state["character"]["size"]["height"]


def bottom(img):
    box = img.getchannel("A").point(lambda a: 255 if a > ALPHA_MIN else 0).getbbox()
    return box[3] if box else h


manifest = {"frameWidth": w, "frameHeight": h, "feetY": FEET_Y, "animations": {}}
for name, dirs in sorted(state["frames"]["animations"].items()):
    frames = [Image.open(src / p).convert("RGBA") for p in dirs["east"]]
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
