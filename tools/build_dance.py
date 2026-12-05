"""Builds Jessica's Brazilian-funk dance (a PixelLab character animation,
`node tools/gen-jessica.mjs animate dance_funk`, then `download`) into
public/sprites/jessica-cozy/dance_funk.png: each frame shrunk to the 72 px
cell, colours snapped back to her own palette, crisp alpha, feet at y=62 and
her body centred on the same line in every frame (so she doesn't slide while
dancing), like the rest of the cozy Jessica.

Usage: python3 tools/build_dance.py <dance frames folder> [<spin frames folder>]
       python3 tools/build_dance.py src/art/JessicaDance src/art/JessicaDance/spin
"""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/sprites/jessica-cozy/dance_funk.png'
CELL, FEET, CENTRE = 72, 62, 36
# One scale for every frame: her animations come on a 92 px canvas, her 8 views
# (the spin) on a 68 px one, with her at the same size in both. Scaling by the
# canvas made the spin bigger (her hair was cut off at the top).
SCALE = CELL / 92

def frames_in(folder):
    found = sorted(Path(folder).glob('frame_*.png'), key=lambda p: int(p.stem.split('_')[1]))
    assert found, f'no frames in {folder}'
    return found


# The loop: the dance twice, then a full turn on the spot (her 8 views from
# the PixelLab character, front -> left -> back -> right -> front), if given.
dance = frames_in(sys.argv[1])
spin = frames_in(sys.argv[2]) if len(sys.argv) > 2 else []
frames = dance + dance + spin
strip = Image.new('RGBA', (CELL * len(frames), CELL))
for i, path in enumerate(frames):
    img = Image.open(path).convert('RGBA')
    scale = SCALE
    small = img.resize((round(img.width * scale), round(img.height * scale)), Image.BOX)
    palette = img.convert('RGB').quantize(colors=48, method=Image.Quantize.MEDIANCUT)
    out = small.convert('RGB').quantize(palette=palette, dither=Image.Dither.NONE).convert('RGBA')
    out.putalpha(small.getchannel('A').point(lambda v: 255 if v >= 110 else 0))
    a = out.getchannel('A')
    bottom = a.getbbox()[3]
    # Centre on her feet (the bottom 8 rows), not her arms: the arms swing.
    feet = a.crop((0, bottom - 8, out.width, bottom)).getbbox()
    cx = (feet[0] + feet[2]) // 2 if feet else out.width // 2
    strip.alpha_composite(out, (i * CELL + CENTRE - cx, FEET - bottom))
strip.save(OUT)
print(f'dance_funk: {len(dance)} dance frames x2 + {len(spin)} spin frames = {len(frames)} -> {OUT.relative_to(ROOT)}')
