"""Turns PixelLab raw art (src/art/stage1/raw/) into game-ready files in
public/sprites/stage1/, at the exact sizes the game expects (docs/art-guide.md).

Usage: python3 tools/process-art.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / 'src/art/stage1/raw'
OUT = ROOT / 'public/sprites/stage1'
OUT.mkdir(parents=True, exist_ok=True)


def raw(key):
    return Image.open(RAW / f'{key}.png').convert('RGBA')


def save(img, key):
    img.save(OUT / f'{key}.png')
    print(f'{key}: {img.size[0]}x{img.size[1]}')


# Street panel (400 x 260, houses at the game's scale). Repeated, not mirrored:
# its edges match, and mirroring turned the roof and the pavement's diagonal
# lines into V shapes where two copies met. So:
#  - the sky becomes transparent (a separate cloudy sky layer sits behind);
#  - the roof band is rebuilt from a middle slice, so it runs on without the
#    sloped ends;
#  - the generated pavement (drawn in perspective) is replaced by a flat, wet
#    one: slabs, a kerb, puddle highlights;
#  - the whole facade is cooled a little for the rainy light;
#  - 60 px of wet road below, for the pits.
street = raw('bg_street_raw')
w, h = street.size
px = street.load()
SKY = px[2, 2][:3]
ROOF_END = next(y for y in range(h) if px[w // 2, y][:3] == (187, 120, 115)) if any(
    px[w // 2, y][:3] == (187, 120, 115) for y in range(60)) else 30
original = street.copy()
CHIMNEYS = [(128, 154), (263, 284)]          # x ranges in the raw image (found by scanning the sky rows)
roof = street.crop((60, 0, 100, ROOF_END))     # a clear stretch of roof, no chimney
for x in range(0, w, 40):
    street.paste(roof, (x, 0))
for x0, x1 in CHIMNEYS:                        # the two chimneys back where they were
    street.paste(original.crop((x0, 0, x1, ROOF_END)), (x0, 0))
for y in range(ROOF_END):
    for x in range(w):
        r, g, b, a = px[x, y]
        if abs(r - SKY[0]) + abs(g - SKY[1]) + abs(b - SKY[2]) < 30:
            px[x, y] = (0, 0, 0, 0)
# rainy light: blend the facade 14% toward a cool grey-blue
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        if a:
            px[x, y] = (round(r * 0.86 + 92 * 0.14), round(g * 0.86 + 106 * 0.14), round(b * 0.86 + 130 * 0.14), a)

# Two storeys, not three: the top floor (rows 32-90) is cut so the cloudy sky
# shows above the roofs; the roof sits straight on the middle floor. Doors keep
# their size, so the scale against Jessica doesn't change.
CUT_FROM, CUT_TO = 32, 91
street = Image.fromarray(__import__('numpy').concatenate([
    __import__('numpy').array(street)[:CUT_FROM], __import__('numpy').array(street)[CUT_TO:]]))
h = street.height
PAVE_TOP, BASE = 221 - (CUT_TO - CUT_FROM), 240 - (CUT_TO - CUT_FROM)
panel = Image.new('RGBA', (w, h + 220))  # wet road far below: pits show road, never the camera's blue
panel.paste(street.crop((0, 0, w, PAVE_TOP)), (0, 0))
d = ImageDraw.Draw(panel)
SLAB, SLAB_D, JOINT, KERB, ROAD, SHINE = (150, 156, 168, 255), (138, 144, 157, 255), (112, 118, 132, 255), (96, 101, 114, 255), (70, 76, 90, 255), (196, 206, 222, 255)
d.rectangle([0, PAVE_TOP, w - 1, BASE - 4], fill=SLAB)
d.line([(0, PAVE_TOP), (w - 1, PAVE_TOP)], fill=JOINT)                  # wall foot
d.line([(0, (PAVE_TOP + BASE) // 2), (w - 1, (PAVE_TOP + BASE) // 2)], fill=JOINT)
for x in range(0, w, 25):                                                # slab joints, straight up
    off = 12 if (x // 25) % 2 else 0
    d.line([(x + off, PAVE_TOP + 1), (x + off, (PAVE_TOP + BASE) // 2 - 1)], fill=JOINT)
    d.line([(x, (PAVE_TOP + BASE) // 2 + 1), (x, BASE - 5)], fill=JOINT)
for i, x in enumerate(range(10, w, 57)):                                 # wet sheen and puddles
    d.line([(x, PAVE_TOP + 3 + (i % 3) * 3), (x + 14, PAVE_TOP + 3 + (i % 3) * 3)], fill=SHINE)
    if i % 2 == 0:
        d.ellipse([x + 20, BASE - 10, x + 40, BASE - 6], fill=SLAB_D, outline=(170, 180, 198, 255))
d.rectangle([0, BASE - 3, w - 1, BASE], fill=KERB)                        # kerb on the running line
d.rectangle([0, BASE + 1, w - 1, h + 219], fill=ROAD)                      # wet road, also seen in pits

# The street is a parallax layer (0.6x), so it's farther away than Jessica:
# drawn at 72% it leaves the top of the screen to the cloudy sky (at 100% the
# houses filled the view). Shrunk like Jessica: box filter, colours snapped
# back to the panel's own palette, crisp alpha. Running line: BASE * 0.72.
STREET_SCALE = 0.72
small = panel.resize((round(w * STREET_SCALE), round(panel.height * STREET_SCALE)), Image.BOX)
pal = panel.convert('RGB').quantize(colors=128, method=Image.Quantize.MEDIANCUT)
shrunk = small.convert('RGB').quantize(palette=pal, dither=Image.Dither.NONE).convert('RGBA')
shrunk.putalpha(small.getchannel('A').point(lambda v: 255 if v >= 110 else 0))
print('street base line', round(BASE * STREET_SCALE))
save(shrunk, 'bg_street_panel')

# Sky: overcast, rain streaks, the city far off. Mirrored by the game (no lines to make Vs).
save(raw('bg_sky_raw'), 'bg_sky')

# Hall: 480x180. The generator stops at 400 wide, so the last 80 columns are the
# right wall mirrored, and the doorway (behind the separate door sprite) is
# cut in at x 416-468 like the stand-in.
hall_raw = raw('bg_hall_raw')
hall = Image.new('RGBA', (480, 180))
hall.paste(hall_raw, (0, 0))
hall.paste(hall_raw.crop((320, 0, 400, 180)).transpose(Image.FLIP_LEFT_RIGHT), (400, 0))
ImageDraw.Draw(hall).rectangle([480 - 64, 70, 480 - 12 - 1, 179], fill=(26, 18, 11, 255))
save(hall, 'bg_hall')

# Tileset strip 160x32: cobble, hall floor, water surface, deep water, bridge deck.
# The water is drawn here, not generated: the Liffey is a dark green-teal, with
# a pale ripple line on top and soft reflections (the generated tiles read as
# noise). The deck is the walkable top of the white iron footbridge.
def water_tile(surface):
    t = Image.new('RGBA', (32, 32), (31, 66, 74, 255))
    d = ImageDraw.Draw(t)
    for y in range(32):                                  # a gentle gradient, darker down
        k = y / 31
        d.line([(0, y), (31, y)], fill=(round(43 - 14 * k), round(86 - 24 * k), round(94 - 22 * k), 255))
    for i, (x, y, w) in enumerate([(3, 9, 7), (17, 14, 9), (8, 21, 6), (22, 26, 7), (1, 29, 5)]):
        d.line([(x, y), (x + w, y)], fill=(24, 54, 62, 255))          # ripple troughs
        d.line([(x + 1, y - 1), (x + w - 2, y - 1)], fill=(70, 122, 128, 255))  # their lit edge
    if surface:
        for x in range(32):                              # the surface: a pale wavy line
            y = 2 + round(math.sin(x / 32 * math.pi * 2) * 1.2)
            d.point((x, y), fill=(178, 214, 214, 255))
            d.point((x, y + 1), fill=(104, 160, 164, 255))
            for yy in range(0, y):
                d.point((x, yy), fill=(0, 0, 0, 0))      # sky shows above the waterline
        d.line([(5, 6), (11, 6)], fill=(150, 196, 198, 255))
        d.line([(20, 7), (24, 7)], fill=(150, 196, 198, 255))
    return t


def deck_tile():
    t = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(t)
    WHITE, SHADE, LINE, PLANK, PLANK_L = (240, 237, 228, 255), (196, 190, 178, 255), (58, 58, 70, 255), (150, 120, 90, 255), (182, 150, 112, 255)
    d.rectangle([0, 0, 31, 2], fill=PLANK)               # the walkway
    d.line([(0, 0), (31, 0)], fill=PLANK_L)
    d.rectangle([0, 3, 31, 10], fill=WHITE)              # the cast-iron girder
    d.line([(0, 3), (31, 3)], fill=LINE)
    d.line([(0, 10), (31, 10)], fill=LINE)
    for x in range(0, 32, 8):                            # its lattice
        d.line([(x, 4), (x + 4, 9)], fill=SHADE)
        d.line([(x + 4, 4), (x, 9)], fill=SHADE)
    return t


import math
tiles = Image.new('RGBA', (160, 32))
for i, key in enumerate(['tile_cobble', 'tile_parquet']):
    tiles.paste(raw(key).resize((32, 32), Image.NEAREST), (i * 32, 0))
tiles.paste(water_tile(True), (64, 0))
tiles.paste(water_tile(False), (96, 0))
tiles.paste(deck_tile(), (128, 0))
save(tiles, 'stage1_tiles')

# Flat strips, drawn here (the generator kept adding perspective).
OUTLINE = (43, 33, 30, 255)

awning = Image.new('RGBA', (32, 32))
d = ImageDraw.Draw(awning)
GREEN, GREEN_D, CREAM, CREAM_D = (86, 156, 98, 255), (62, 122, 76, 255), (244, 232, 204, 255), (214, 198, 166, 255)
for x in range(32):  # the walkable top: 8 px of striped fabric (body is the top 8 px)
    stripe = (x // 4) % 2 == 0
    d.line([(x, 1), (x, 7)], fill=GREEN if stripe else CREAM)
    d.point((x, 6), fill=GREEN_D if stripe else CREAM_D)
    d.point((x, 7), fill=GREEN_D if stripe else CREAM_D)
d.line([(0, 0), (31, 0)], fill=OUTLINE)
for i in range(4):  # scalloped hem hanging below
    cx = i * 8 + 4
    stripe = i % 2 == 0
    d.pieslice([cx - 4, 4, cx + 3, 12], 0, 180, fill=GREEN_D if stripe else CREAM_D, outline=OUTLINE)
save(awning, 'platform')

pontoon = Image.new('RGBA', (32, 32))
d = ImageDraw.Draw(pontoon)
PLANK, PLANK_L, PLANK_D = (150, 104, 66, 255), (184, 136, 90, 255), (112, 76, 48, 255)
d.rectangle([0, 0, 31, 9], fill=PLANK)
d.line([(0, 1), (31, 1)], fill=PLANK_L)
for x in (7, 15, 23):
    d.line([(x, 2), (x, 8)], fill=PLANK_D)
d.line([(0, 0), (31, 0)], fill=OUTLINE)
d.line([(0, 9), (31, 9)], fill=OUTLINE)
d.rectangle([12, 10, 19, 26], fill=PLANK_D, outline=OUTLINE)       # a post into the water
d.line([(13, 14), (18, 14)], fill=(214, 196, 150, 255))            # rope
d.line([(13, 16), (18, 16)], fill=(214, 196, 150, 255))
save(pontoon, 'pontoon')

mover = Image.new('RGBA', (32, 8))
d = ImageDraw.Draw(mover)
d.rectangle([0, 0, 31, 7], fill=PLANK, outline=OUTLINE)
d.line([(1, 1), (30, 1)], fill=PLANK_L)
d.line([(10, 2), (10, 6)], fill=PLANK_D)
d.line([(21, 2), (21, 6)], fill=PLANK_D)
save(mover, 'mover')

# Animated minions (tools/gen-minion-anims.mjs): a horizontal strip of frames
# at the sprite's size; the game loops it (stageArt.js ANIMATED). Frame 0 is the
# original sprite, so the loop starts from the still pose everyone already knows.
ANIMATED = ['child', 'supervisor', 'deadline', 'book']
for key in ANIMATED:
    frames = sorted((ROOT / 'src/art/stage1/anim' / key).glob('frame_*.png'), key=lambda p: int(p.stem.split('_')[1]))
    imgs = [Image.open(f).convert('RGBA') for f in frames]
    fw, fh = imgs[0].size
    strip = Image.new('RGBA', (fw * len(imgs), fh))
    for i, im in enumerate(imgs):
        strip.alpha_composite(im, (i * fw, 0))
    save(strip, key)

# Sprites at their game size; the pickups are drawn at 32 and shrunk to 24.
for key in ['exam', 'examiner_supervisor', 'examiner_external',
            'examiner_internal', 'lectern', 'hall_door', 'flag']:
    save(raw(key), key)
for key in ['kn', 'cheer']:  # pickups at 24 px (16 was too small); 'cheer' is the text from home
    img = raw(key).resize((24, 24), Image.BOX)
    # Snap alpha so the shrunk icon keeps a crisp edge.
    px = img.load()
    for y in range(24):
        for x in range(24):
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, 255 if a >= 128 else 0)
    save(img, key)


# --- Scenery (not playable, no collisions): the bus and the gulls -----------

def shrink_to(img, width):
    """Box-filter shrink, colours snapped back to the image's own palette, crisp alpha."""
    f = width / img.width
    small = img.resize((round(img.width * f), round(img.height * f)), Image.BOX)
    pal = img.convert('RGB').quantize(colors=64, method=Image.Quantize.MEDIANCUT)
    out = small.convert('RGB').quantize(palette=pal, dither=Image.Dither.NONE).convert('RGBA')
    out.putalpha(small.getchannel('A').point(lambda v: 255 if v >= 110 else 0))
    return out

# A double-decker, drawn on the far street (72%): ~150 px long, about 60% of the
# houses' height. Cropped to its own bounds.
bus = raw('bus_raw')
bus = bus.crop(bus.getchannel('A').getbbox())
save(shrink_to(bus, 150), 'bus')

# A Luas-style tram (three linked carriages, silver with a yellow front), on
# the same far street: ~250 px long, a little longer than the bus.
tram = raw('tram_raw')
tram = tram.crop(tram.getchannel('A').getbbox())
save(shrink_to(tram, 250), 'tram')

# A seagull flapping, 22 px frames (a bird in the distance).
gull_frames = sorted((ROOT / 'src/art/stage1/anim/gull_raw').glob('frame_*.png'), key=lambda p: int(p.stem.split('_')[1]))
GULL = 22
strip = Image.new('RGBA', (GULL * len(gull_frames), GULL))
for i, path in enumerate(gull_frames):
    g = shrink_to(Image.open(path).convert('RGBA'), GULL)
    strip.alpha_composite(g, (i * GULL, (GULL - g.height) // 2))
save(strip, 'gull')
