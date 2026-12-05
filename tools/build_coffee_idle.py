"""Builds the title screen's coffee idle (a PixelLab animation the user made,
src/art/JessicaCoffee/frame_N.png, 92 px) into public/sprites/jessica-cozy/
title_coffee.png: shrunk to the 72 px cell with feet at y=62, like the rest of
the cozy Jessica (tools/build_sprite_strips.py --cell 72 --feet 62).

Usage: python3 tools/build_coffee_idle.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'src/art/JessicaCoffee'
OUT = ROOT / 'public/sprites/jessica-cozy/title_coffee.png'
CELL, FEET = 72, 62

frames = sorted(SRC.glob('frame_*.png'), key=lambda p: int(p.stem.split('_')[1]))
strip = Image.new('RGBA', (CELL * len(frames), CELL))
for i, path in enumerate(frames):
    img = Image.open(path).convert('RGBA')
    scale = CELL / img.width
    small = img.resize((round(img.width * scale), round(img.height * scale)), Image.BOX)
    palette = img.convert('RGB').quantize(colors=48, method=Image.Quantize.MEDIANCUT)
    out = small.convert('RGB').quantize(palette=palette, dither=Image.Dither.NONE).convert('RGBA')
    out.putalpha(small.getchannel('A').point(lambda v: 255 if v >= 110 else 0))
    bottom = out.getchannel('A').getbbox()[3]
    strip.alpha_composite(out, (i * CELL, FEET - bottom))
strip.save(OUT)
print(f'title_coffee: {len(frames)} frames -> {OUT.relative_to(ROOT)}')
