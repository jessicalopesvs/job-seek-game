"""Turns Stage 3's PixelLab raw art (src/art/stage3/raw/, made by
`node tools/gen-art.mjs stage3` and `STAGE=stage3 node tools/gen-minion-anims.mjs`)
into game-ready files in public/sprites/stage3/, and draws what reads better
crisp: the code-editor background, the tiles and the platforms.

Usage: python3 tools/process-art-stage3.py
"""
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / 'src/art/stage3/raw'
ANIM = ROOT / 'src/art/stage3/anim'
OUT = ROOT / 'public/sprites/stage3'
OUT.mkdir(parents=True, exist_ok=True)


def raw(key):
    return Image.open(RAW / f'{key}.png').convert('RGBA')


def save(img, key):
    img.save(OUT / f'{key}.png')
    print(f'{key}: {img.size[0]}x{img.size[1]}')


def walk_strip(key, size, flip=False):
    """Animation frames as a strip, feet levelled on the bottom row of every frame."""
    frames = sorted((ANIM / key).glob('frame_*.png'), key=lambda p: int(p.stem.split('_')[1]))
    imgs = [Image.open(f).convert('RGBA') for f in frames]
    w, h = imgs[0].size
    strip = Image.new('RGBA', (size[0] * len(imgs), size[1]))
    for i, im in enumerate(imgs):
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        box = im.getchannel('A').getbbox()
        strip.alpha_composite(im, (i * size[0] + (size[0] - w) // 2, size[1] - 1 - (box[3] - 1)))
    return strip


# 5x7 capitals and 3x5 digits, for labels that must be crisp.
FONT = {
    'A': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'B': ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
    'E': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
    'I': ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
    'M': ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
    'N': ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
    'O': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    'R': ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
    'S': ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
    'T': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
    'U': ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    'W': ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
    'Y': ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
    '1': ['.#.', '##.', '.#.', '.#.', '.#.', '.#.', '###'],
    '.': ['.', '.', '.', '.', '.', '.', '#'],
    ' ': ['..', '..', '..', '..', '..', '..', '..'],
}
DIGITS = {
    '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'],
    '2': ['###', '..#', '###', '#..', '###'], '3': ['###', '..#', '.##', '..#', '###'],
    '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '###', '..#', '###'],
    '6': ['###', '#..', '###', '#.#', '###'], '7': ['###', '..#', '.#.', '.#.', '.#.'],
    '8': ['###', '#.#', '###', '#.#', '###'], '9': ['###', '#.#', '###', '..#', '###'],
}


def write(d, x, y, text, color, font=FONT):
    for ch in text:
        glyph = font[ch]
        for dy, row in enumerate(glyph):
            for dx, c in enumerate(row):
                if c == '#':
                    d.point((x + dx, y + dy), fill=color)
        x += len(glyph[0]) + 1
    return x


# --- Minions -------------------------------------------------------------------
# The packages (the Stage 3 minions are Python / ML / cloud packages).
save(walk_strip('pandas', (48, 32)), 'pandas')          # a panda cub with a DataFrame, waddling
save(raw('cloudTimeout'), 'cloudTimeout')               # a grumpy cloud that times out, 32 x 32
save(walk_strip('overfitBot', (48, 48)), 'overfitBot')  # the smug ML robot with its trophy, walking
save(walk_strip('numpy', (32, 32)), 'numpy')            # a floating cube of dots, pulsing

# --- The interview panel -----------------------------------------------------------
for role in ['recruiter', 'techLead', 'manager']:
    save(raw(f'interviewer_{role}'), f'interviewer_{role}')   # 48 x 64
# The desk (260 x 34): drawn, dark wood with a lit top edge, panels, and the
# three interviewers' laptops (backs to Jessica, a glowing logo each).
desk = Image.new('RGBA', (260, 34))
d = ImageDraw.Draw(desk)
WOOD, WOOD_L, WOOD_D, EDGE = (92, 60, 38, 255), (128, 88, 58, 255), (64, 41, 26, 255), (30, 20, 14, 255)
d.rectangle([0, 6, 259, 33], fill=WOOD, outline=EDGE)
d.rectangle([0, 6, 259, 9], fill=WOOD_L)
d.line([(0, 6), (259, 6)], fill=(170, 124, 86, 255))
for x in range(0, 260, 52):
    d.rectangle([x + 6, 14, x + 45, 29], outline=WOOD_D)
    d.line([(x + 7, 15), (x + 44, 15)], fill=WOOD_L)
for cx in (50, 130, 210):          # laptops, lids up, seen from behind
    d.rectangle([cx - 14, 0, cx + 14, 6], fill=(150, 156, 168, 255), outline=(60, 64, 74, 255))
    d.rectangle([cx - 2, 2, cx + 2, 4], fill=(230, 236, 245, 255))
save(desk, 'desk')

# --- The Interview Flight (the boss) ------------------------------------------------
save(raw('cv_plane'), 'cv_plane')                    # Jessica's CV, folded into a paper plane
# The aircraft, in the game's palette (teal/cream, navy/gold, cream/navy/brick),
# empty: the game puts the interviewers aboard. The drone's rotors and the
# jet's exhaust are animated (frames side by side; the game flips both to face her).
def frames_strip(key):
    frames = sorted((ANIM / key).glob('frame_*.png'), key=lambda p: int(p.stem.split('_')[1]))
    imgs = [Image.open(f).convert('RGBA') for f in frames]
    w, h = imgs[0].size
    strip = Image.new('RGBA', (w * len(imgs), h))
    for i, im in enumerate(imgs):
        strip.alpha_composite(im, (i * w, 0))
    return strip


save(raw('balloon_recruiter'), 'balloon_recruiter')  # round 1, 64 x 96
save(frames_strip('drone_techLead'), 'drone_techLead')  # round 2, 96 x 48 frames
save(frames_strip('jet_manager'), 'jet_manager')        # round 3, 112 x 56 frames
# The sky over the city (480 x 268): 400 generated + the last 80 mirrored.
sky_raw = raw('bg_flight_raw')
sky = Image.new('RGBA', (480, 268))
sky.paste(sky_raw, (0, 0))
sky.paste(sky_raw.crop((320, 0, 400, 268)).transpose(Image.FLIP_LEFT_RIGHT), (400, 0))
save(sky, 'bg_flight')

# The interview room (480 x 180): the generator stops at 400, so the last 80
# columns are the right wall mirrored.
office_raw = raw('bg_office_raw')
office = Image.new('RGBA', (480, 180))
office.paste(office_raw, (0, 0))
office.paste(office_raw.crop((320, 0, 400, 180)).transpose(Image.FLIP_LEFT_RIGHT), (400, 0))
save(office, 'bg_office')


# --- The IDE: background panel, 800 x 240 ---------------------------------------
# Inside the editor, as Stage 2 was inside the desktop: a calm dark backdrop
# and four IDE windows in one style, side by side: analysis.py, a dashboard,
# query.sql and Solution.java. Their content areas are left empty: the game
# types the code into them live and animates the dashboard
# (src/level/ideScreens.js). WINDOWS must match EDITOR_WINDOWS in
# src/config/stageArt.js. Repeats as it is. The running line (the top of the
# ground tiles) sits at EDITOR_BASE_Y; the camera shows ~170 px above it, so
# everything sits between y 36 and 192.
EDITOR_BASE_Y = 200
W, H = 800, 240


def trimmed(key):
    img = raw(key)
    return img.crop(img.getchannel('A').getbbox())

WINDOWS = [  # key, x, y, w, h, tab label, the tab's icon colour
    ('python', 12, 56, 184, 126, 'ANALYSIS.PY', (78, 154, 214, 255)),
    ('dashboard', 212, 66, 176, 118, 'DASHBOARD', (224, 177, 48, 255)),
    ('sql', 404, 52, 184, 126, 'QUERY.SQL', (206, 145, 120, 255)),
    ('java', 604, 60, 184, 126, 'SOLUTION.JAVA', (232, 96, 76, 255)),
]
TITLE_H = 12
FRAME, TITLE, CONTENT = (64, 70, 86, 255), (22, 24, 32, 255), (24, 26, 33, 255)
TINY = {  # 3 x 5 capitals for the tab labels
    'A': ['.#.', '#.#', '###', '#.#', '#.#'], 'B': ['##.', '#.#', '##.', '#.#', '##.'],
    'D': ['##.', '#.#', '#.#', '#.#', '##.'], 'E': ['###', '#..', '##.', '#..', '###'],
    'H': ['#.#', '#.#', '###', '#.#', '#.#'], 'I': ['###', '.#.', '.#.', '.#.', '###'],
    'J': ['..#', '..#', '..#', '#.#', '.#.'], 'L': ['#..', '#..', '#..', '#..', '###'],
    'N': ['#.#', '###', '###', '#.#', '#.#'], 'O': ['.#.', '#.#', '#.#', '#.#', '.#.'],
    'P': ['##.', '#.#', '##.', '#..', '#..'], 'Q': ['.#.', '#.#', '#.#', '##.', '.##'],
    'R': ['##.', '#.#', '##.', '#.#', '#.#'], 'S': ['.##', '#..', '.#.', '..#', '##.'],
    'T': ['###', '.#.', '.#.', '.#.', '.#.'], 'U': ['#.#', '#.#', '#.#', '#.#', '.#.'],
    'V': ['#.#', '#.#', '#.#', '.#.', '.#.'], 'Y': ['#.#', '#.#', '.#.', '.#.', '.#.'],
    'C': ['.##', '#..', '#..', '#..', '.##'], 'K': ['#.#', '#.#', '##.', '#.#', '#.#'],
    'F': ['###', '#..', '##.', '#..', '#..'], 'G': ['.##', '#..', '#.#', '#.#', '.##'],
    '0': ['.#.', '#.#', '#.#', '#.#', '.#.'], '1': ['.#', '##', '.#', '.#', '.#'],
    '.': ['.', '.', '.', '.', '#'], ' ': ['.', '.', '.', '.', '.'],
}
random.seed(7)
ed = Image.new('RGBA', (W, H))
d = ImageDraw.Draw(ed)
for y in range(H):                                   # the backdrop: deep navy, a touch lighter low down
    k = min(1, y / EDITOR_BASE_Y)
    d.line([(0, y), (W - 1, y)], fill=(round(14 + 8 * k), round(16 + 9 * k), round(26 + 10 * k), 255))
for x in range(8, W, 16):                            # a faint dot grid
    for y in range(10, EDITOR_BASE_Y - 4, 16):
        d.point((x, y), fill=(30, 34, 48, 255))

for key, x, y, w, h, label, icon in WINDOWS:
    x1, y1 = x + w - 1, y + h - 1
    d.rectangle([x + 3, y + 3, x1 + 3, y1 + 3], fill=(8, 9, 14, 255))          # shadow
    d.rectangle([x, y, x1, y1], fill=CONTENT, outline=FRAME)
    d.rectangle([x + 1, y + 1, x1 - 1, y + TITLE_H - 1], fill=TITLE)          # title bar
    d.line([(x + 1, y + TITLE_H), (x1 - 1, y + TITLE_H)], fill=(40, 44, 56, 255))
    for i, c in enumerate([(232, 96, 76, 255), (224, 177, 48, 255), (46, 158, 91, 255)]):
        d.rectangle([x + 4 + i * 6, y + 4, x + 7 + i * 6, y + 7], fill=c)       # the three dots
    tw = 4 * len(label) + 12                                                   # the open tab
    tx = x + 24
    d.rectangle([tx, y + 2, tx + tw, y + TITLE_H], fill=CONTENT)
    d.line([(tx, y + 2), (tx + tw, y + 2)], fill=icon)
    d.rectangle([tx + 3, y + 5, tx + 5, y + 7], fill=icon)                     # the file's icon
    write(d, tx + 8, y + 4, label, (200, 204, 214, 255), TINY)

# Props: the rubber duck (for debugging) perched on Solution.java, a mug on the floor.
duck, mug = trimmed('duck'), trimmed('mug')
ed.alpha_composite(duck, (752, 60 - duck.height))
ed.alpha_composite(mug, (560, 199 - mug.height))                 # under query.sql
save(ed, 'bg_editor_panel')


# --- Tiles: 160 x 32 (0 the editor's floor, 1 tarmac, 2-3 the data lake, 4 its body) --------
FLOOR, FLOOR_D = (30, 34, 46, 255), (20, 22, 31, 255)


def code_tile(top):
    """The ground is a dark editor panel: the top tile has a lit edge (the
    running line) over a status-bar band; below, a calm body with faint code
    dashes that don't line up from tile to tile (no stripes, no gutters)."""
    t = Image.new('RGBA', (32, 32), FLOOR_D)
    td = ImageDraw.Draw(t)
    if top:
        td.line([(0, 0), (31, 0)], fill=(156, 220, 254, 255))             # the running line
        td.line([(0, 1), (31, 1)], fill=(64, 128, 200, 255))
        td.rectangle([0, 2, 31, 9], fill=FLOOR)                             # the status bar
        td.line([(0, 10), (31, 10)], fill=(14, 15, 21, 255))
        rows = [(17, (38, 48, 64), 6, 8), (25, (40, 38, 56), 18, 6)]
    else:
        rows = [(5, (38, 48, 64), 14, 7), (15, (36, 46, 42), 3, 9), (25, (40, 38, 56), 20, 6)]
    for y, color, x, w in rows:
        td.line([(x, y), (x + w, y)], fill=color + (255,))
    return t


def carpet_tile():
    """The arena's floor: an airfield's tarmac (the boss is a flight)."""
    t = Image.new('RGBA', (32, 32), (58, 62, 72, 255))
    td = ImageDraw.Draw(t)
    td.line([(0, 0), (31, 0)], fill=(132, 140, 156, 255))
    td.line([(0, 1), (31, 1)], fill=(96, 102, 116, 255))
    for x, y in [(4, 8), (20, 6), (12, 16), (27, 19), (6, 25), (18, 28)]:
        td.point((x, y), fill=(48, 51, 60, 255))
        td.point((x + 1, y), fill=(70, 75, 86, 255))
    return t


# A failing test, staked at the edge of every hole: "X FAIL".
sign = Image.new('RGBA', (34, 22))
sd = ImageDraw.Draw(sign)
sd.rectangle([16, 12, 17, 21], fill=(110, 118, 129, 255))                  # the stake
sd.rectangle([0, 0, 33, 12], fill=(60, 16, 16, 255), outline=(244, 71, 71, 255))
for i in range(5):                                                         # an X
    sd.point((4 + i, 3 + i), fill=(244, 71, 71, 255))
    sd.point((8 - i, 3 + i), fill=(244, 71, 71, 255))
write(sd, 12, 3, 'FAI', (255, 220, 220, 255), {**FONT, 'F': ['###', '#..', '##.', '#..', '#..', '#..', '#..'], 'A': ['.#.', '#.#', '#.#', '###', '#.#', '#.#', '#.#'], 'I': ['#', '#', '#', '#', '#', '#', '#']})
sd.line([(22, 3), (22, 9)], fill=(255, 220, 220, 255))                    # L
sd.line([(22, 9), (24, 9)], fill=(255, 220, 220, 255))
save(sign, 'test_fail')


# --- The data lake: what fills Stage 3's holes (the pun on Stage 1's river) -------
# Tiles 2 (the surface) and 3 (the deep): they scroll sideways in the game, so
# everything wraps at 32 px. A slow teal lake full of bits and little tables.
LAKE_TOP, LAKE, LAKE_DEEP = (64, 196, 196, 255), (18, 92, 110, 255), (10, 46, 66, 255)


def lake_tile(surface):
    t = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    td = ImageDraw.Draw(t)
    if surface:
        for x in range(32):                                    # a gentle wave, period 16
            crest = 4 + round(1.2 * math.sin(x / 16 * 6.2832))
            for y in range(crest, 32):                         # lighter near the top
                k = min(1, (y - crest) / 26)
                c = tuple(round(LAKE[i] + (LAKE_DEEP[i] - LAKE[i]) * k) for i in range(3)) + (255,)
                t.putpixel((x, y), c)
            t.putpixel((x, crest), LAKE_TOP)
            t.putpixel((x, crest + 1), (110, 220, 210, 255) if x % 8 < 3 else (40, 150, 160, 255))
        write(td, 3, 12, '01', (90, 200, 200, 255), TINY)      # bits drifting in it
        write(td, 25, 22, '1', (70, 170, 180, 255), TINY)
        for x, y in [(15, 12), (7, 23)]:                        # a tiny table: a row of cells
            td.rectangle([x, y, x + 4, y + 3], outline=(90, 200, 200, 255))
            td.line([(x + 2, y), (x + 2, y + 3)], fill=(90, 200, 200, 255))
    else:
        for y in range(32):
            k = y / 31
            c = tuple(round(LAKE_DEEP[i] * (1 - 0.35 * k)) for i in range(3)) + (255,)
            td.line([(0, y), (31, y)], fill=c)
        write(td, 3, 5, '10', (30, 96, 112, 255), TINY)
        write(td, 19, 14, '0', (28, 88, 104, 255), TINY)
        write(td, 9, 23, '11', (24, 78, 96, 255), TINY)
        td.rectangle([24, 25, 28, 28], outline=(30, 96, 112, 255))
    return t


tiles = Image.new('RGBA', (160, 32), (17, 17, 17, 255))
tiles.paste(code_tile(True), (0, 0))
tiles.paste(carpet_tile(), (32, 0))
tiles.paste(lake_tile(True), (64, 0))
tiles.paste(lake_tile(False), (96, 0))
tiles.paste(code_tile(False), (128, 0))
save(tiles, 'stage3_tiles')

# The sign by the big hole: "DATA LAKE", a little wave under it.
sign = Image.new('RGBA', (44, 26))
sd = ImageDraw.Draw(sign)
sd.rectangle([20, 14, 22, 25], fill=(110, 118, 129, 255))                  # the stake
sd.rectangle([0, 0, 43, 15], fill=(14, 52, 64, 255), outline=(64, 196, 196, 255))
write(sd, 5, 3, 'DATA LAKE', (220, 250, 250, 255), TINY)
for x in range(4, 40):                                                     # ~~~
    sd.point((x, 11 + (1 if (x // 3) % 2 else 0)), fill=(64, 196, 196, 255))
save(sign, 'data_lake')

# What floats in it: files dumped there and never read again.
for label, color in [('CSV', (78, 201, 120, 255)), ('JSON', (224, 177, 48, 255)), ('SQL', (206, 145, 120, 255))]:
    w = 4 * len(label) + 5
    f = Image.new('RGBA', (w, 14))
    fd = ImageDraw.Draw(f)
    fd.polygon([(0, 0), (w - 4, 0), (w - 1, 3), (w - 1, 13), (0, 13)], fill=(232, 236, 242, 255), outline=(40, 44, 56, 255))
    fd.line([(w - 4, 0), (w - 4, 3), (w - 1, 3)], fill=(40, 44, 56, 255))   # the folded corner
    fd.rectangle([1, 7, w - 2, 12], fill=color)
    write(fd, 3, 7, label, (255, 255, 255, 255), {k: v for k, v in TINY.items()})
    save(f, f'lake_{label.lower()}')

# --- Platforms -------------------------------------------------------------------
OUTL = (10, 10, 12, 255)
plat = Image.new('RGBA', (32, 32))      # a comment line, "// TODO": body = top 8 px
d = ImageDraw.Draw(plat)
d.rectangle([0, 0, 31, 8], fill=(38, 43, 56, 255))
d.line([(0, 0), (31, 0)], fill=(126, 186, 108, 255))                      # lit top edge, comment green
d.line([(0, 1), (31, 1)], fill=(78, 120, 66, 255))
d.line([(0, 8), (31, 8)], fill=OUTL)
d.line([(0, 9), (31, 9)], fill=(0, 0, 0, 90))                             # a soft shadow under it
d.line([(4, 4), (5, 3)], fill=(126, 186, 108, 255))                       # //
d.line([(7, 4), (8, 3)], fill=(126, 186, 108, 255))
d.line([(12, 4), (24, 4)], fill=(88, 128, 76, 255))                       # the comment
d.line([(12, 5), (24, 5)], fill=(70, 104, 62, 255))
save(plat, 'platform3')
mover = Image.new('RGBA', (32, 8))      # a selected line moving: the blue selection highlight
d = ImageDraw.Draw(mover)
d.rectangle([0, 0, 31, 7], fill=(38, 79, 120, 255), outline=OUTL)
d.line([(1, 1), (30, 1)], fill=(120, 180, 240, 255))
d.line([(4, 4), (13, 4)], fill=(220, 220, 170, 255))
d.line([(16, 4), (27, 4)], fill=(156, 220, 254, 255))
save(mover, 'mover3')
