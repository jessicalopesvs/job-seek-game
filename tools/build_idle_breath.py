"""Builds Jessica's idle as a clean breath from ONE frame: the generated
breathing frames differ in 200-360 pixels each (hair, face) and flickered, so
this takes the first and makes a second where everything above her waist sits
1 px lower (shoulders and head settle as she breathes out), the legs still.
The same pixels, just moved: no flicker.

Reads the generated strip, kept as public/sprites/jessica-cozy/idle_generated.png
(made on the first run from idle.png), and writes idle.png: [up, up, down, down].

Usage: python3 tools/build_idle_breath.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DIR = ROOT / 'public/sprites/jessica-cozy'
SRC = DIR / 'idle_generated.png'
OUT = DIR / 'idle.png'
CELL = 72
WAIST = 42  # rows above this (head, shoulders, jacket) breathe; below (legs) stay

if not SRC.exists():
    Image.open(OUT).save(SRC)  # keep the generated frames once, as they came

up = Image.open(SRC).convert('RGBA').crop((0, 0, CELL, CELL))
down = up.copy()
top = up.crop((0, 0, CELL, WAIST))
down.paste((0, 0, 0, 0), (0, 0, CELL, WAIST))
down.alpha_composite(top, (0, 1))  # 1 px lower; the waist row is covered by the jacket hem

strip = Image.new('RGBA', (CELL * 4, CELL))
for i, frame in enumerate([up, up, down, down]):
    strip.alpha_composite(frame, (i * CELL, 0))
strip.save(OUT)
print('idle: a breath from one frame (4 frames) ->', OUT.relative_to(ROOT))
