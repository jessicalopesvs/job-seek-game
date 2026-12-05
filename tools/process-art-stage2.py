"""Turns Stage 2's PixelLab raw art (src/art/stage2/raw/, made by
`node tools/gen-art.mjs stage2`) into game-ready files in public/sprites/stage2/.
The APPLY-button shot is drawn here, after assests_inspirations/stagetwo/applygunshot.png
(the generator can't spell).

Usage: python3 tools/process-art-stage2.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / 'src/art/stage2/raw'
OUT = ROOT / 'public/sprites/stage2'
OUT.mkdir(parents=True, exist_ok=True)


def raw(key):
    return Image.open(RAW / f'{key}.png').convert('RGBA')


def save(img, key):
    img.save(OUT / f'{key}.png')
    print(f'{key}: {img.size[0]}x{img.size[1]}')


def shrink(img, size):
    """Box-filter shrink, colours snapped back to the image's own palette, crisp alpha."""
    small = img.resize(size, Image.BOX)
    pal = img.convert('RGB').quantize(colors=32, method=Image.Quantize.MEDIANCUT)
    out = small.convert('RGB').quantize(palette=pal, dither=Image.Dither.NONE).convert('RGBA')
    out.putalpha(small.getchannel('A').point(lambda v: 255 if v >= 110 else 0))
    return out


# Minions at their game size.
# Sized against Jessica (48 px tall): the shield ~44 px, the spinner ~30 px.
save(raw('spamFilter'), 'spamFilter')   # 48 x 48
save(raw('spinner'), 'spinner')         # 32 x 32 (it was shrunk to 24: too small next to her)


def walk_strip(key, size, flip=False):
    """Animation frames (tools/gen-minion-anims.mjs, STAGE=stage2) as a strip,
    feet levelled on the bottom row of every frame, or the sprite bobs."""
    frames = sorted((ROOT / 'src/art/stage2/anim' / key).glob('frame_*.png'), key=lambda p: int(p.stem.split('_')[1]))
    imgs = [Image.open(f).convert('RGBA') for f in frames]
    strip = Image.new('RGBA', (size * len(imgs), size))
    for i, im in enumerate(imgs):
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        box = im.getchannel('A').getbbox()
        strip.alpha_composite(im, (i * size, size - 1 - (box[3] - 1)))
    return strip


# People are full body at adult height, a little taller than Jessica (48 px):
# 60 px frames, ~55 px figures, walking.
# The Ghosting recruiter, and the bedsheet ghost they turn into while ghosting.
# This generation came back facing left (she walked backwards): flipped.
save(walk_strip('ghost', 60, flip=True), 'ghost')
sheet = raw('ghost_sheet')
box = sheet.getchannel('A').getbbox()
ghost_sheet = Image.new('RGBA', (60, 60))
ghost_sheet.alpha_composite(sheet, (0, 59 - (box[3] - 1)))
save(ghost_sheet, 'ghost_sheet')
# The Job scammer: trench coat, fedora, sunglasses, a fan of cash. Faces
# right like all art (the game mirrors it); pass flip=True if a regeneration
# comes back facing left.
save(walk_strip('scam', 60), 'scam')
# The Auto-reply bot stomps about between shots (48 px frames, ~42 px tall).
save(walk_strip('autoReply', 48), 'autoReply')

# The ATS filter wall (boss fight): 64 x 128, slams down in front of the inbox.
# "ATS" stamped on its top beam (white 5 x 7 letters, dark outline) so it reads.
STAMP = {
    'A': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'T': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
    'S': ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
}
wall = raw('ats_wall')
d = ImageDraw.Draw(wall)
pts = [(21 + i * 8 + x, 6 + y) for i, ch in enumerate('ATS')
       for y, row in enumerate(STAMP[ch]) for x, c in enumerate(row) if c == '#']
for x, y in pts:
    for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        d.point((x + dx, y + dy), fill=(26, 26, 26, 255))
for x, y in pts:
    d.point((x, y), fill=(255, 216, 74, 255))
save(wall, 'ats_wall')

# apply_btn 43 x 13: a rounded blue "APPLY" pill with the open-in-new arrow,
# like the job board's button. 5 x 7 letters so it reads at speed.
BLUE, BLUE_L, BLUE_D, EDGE, WHITE = (10, 102, 194, 255), (64, 146, 226, 255), (8, 76, 150, 255), (6, 34, 74, 255), (255, 255, 255, 255)
btn = Image.new('RGBA', (43, 13))
d = ImageDraw.Draw(btn)
d.rounded_rectangle([0, 0, 42, 12], radius=6, fill=EDGE)
d.rounded_rectangle([1, 1, 41, 11], radius=5, fill=BLUE)
d.line([(5, 1), (37, 1)], fill=BLUE_L)   # highlight
d.line([(5, 11), (37, 11)], fill=BLUE_D)  # shade
FONT = {
    'A': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'P': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
    'L': ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    'Y': ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
}
for i, ch in enumerate('APPLY'):
    for y, row in enumerate(FONT[ch]):
        for x, c in enumerate(row):
            if c == '#':
                d.point((4 + i * 6 + x, 3 + y), fill=WHITE)
ARROW = ['.####', '...##', '..#.#', '.#..#', '#....']  # the ↗ "opens elsewhere" arrow
for y, row in enumerate(ARROW):
    for x, c in enumerate(row):
        if c == '#':
            d.point((35 + x, 4 + y), fill=WHITE)
save(btn, 'apply_btn')


# --- Background: the desktop ------------------------------------------------
# The wallpaper (generated) plus its mirror image, so the 800 px panel repeats
# with no seam; the app windows and desktop icons (generated one by one) are
# laid on it away from the edges. The running line (the top of the ground
# tiles) sits at LAPTOP_BASE_Y; below it, a dark band shows in the pits.
LAPTOP_BASE_Y = 200   # keep in step with src/config/stageArt.js
PANEL_W, PANEL_H = 800, 240


def trimmed(key):
    img = raw(key)
    return img.crop(img.getchannel('A').getbbox())


wall = raw('bg_wallpaper_raw')
panel = Image.new('RGBA', (PANEL_W, PANEL_H), (13, 20, 36, 255))
panel.paste(wall, (0, 0))
panel.paste(wall.transpose(Image.FLIP_LEFT_RIGHT), (400, 0))
# Dim the wallpaper a little so the windows and the play in front read first.
shade = Image.new('RGBA', (PANEL_W, PANEL_H), (10, 18, 40, 70))
panel.alpha_composite(shade)


def window(key, x, y, backing=None):
    w = trimmed(key)
    if backing:  # the generator left this window's inside see-through
        base = Image.new('RGBA', w.size)
        ImageDraw.Draw(base).rectangle([2, 2, w.width - 3, w.height - 3], fill=backing)
        base.alpha_composite(w)
        w = base
    shadow = Image.new('RGBA', w.size, (6, 10, 24, 110))
    shadow.putalpha(w.getchannel('A').point(lambda v: 110 if v else 0))
    panel.alpha_composite(shadow, (x + 4, y + 4))
    panel.alpha_composite(w, (x, y))


# The camera shows about 170 px above the running line, so everything sits in
# the band from y 40 to 190.
for key, x, y in [('icon_folder', 14, 52), ('icon_cloud', 14, 94), ('icon_trash', 14, 136)]:
    panel.alpha_composite(raw(key), (x, y))
window('win_jobs_raw', 64, 58)
panel.alpha_composite(raw('sticky_note').rotate(-8, resample=Image.NEAREST), (226, 62))
window('win_mail_raw', 282, 84)
window('win_folder_raw', 470, 64, backing=(250, 250, 252, 255))
for key, x, y in [('icon_folder', 640, 64), ('icon_folder', 676, 64), ('icon_cloud', 658, 106)]:
    panel.alpha_composite(raw(key), (x, y))
save(panel, 'bg_laptop_panel')


# --- Tiles: 160 x 32 strip (indices as in src/level/legend.js) --------------
#  0 the running line: the taskbar edge of a window frame, lit on top
#  1 the inbox floor (the boss arena)
#  2, 3 the data stream at the bottom of every hole (Stage 1's river, in a
#       laptop): 2 its glowing surface, 3 the deep stream under it
#  4 ground fill under the top row: the laptop's circuit board
NAVY, NAVY_L, NAVY_D, CYAN = (27, 37, 64, 255), (44, 58, 94, 255), (17, 24, 44, 255), (79, 209, 232, 255)
BOARD, TRACE, PAD = (16, 26, 46, 255), (30, 48, 80, 255), (52, 78, 120, 255)


def top_tile():
    t = Image.new('RGBA', (32, 32), NAVY)
    d = ImageDraw.Draw(t)
    d.line([(0, 0), (31, 0)], fill=CYAN)          # the lit running line
    d.line([(0, 1), (31, 1)], fill=(150, 226, 240, 255))
    d.rectangle([0, 2, 31, 4], fill=NAVY_L)
    d.line([(0, 12), (31, 12)], fill=NAVY_D)       # a groove, like a taskbar's edge
    d.line([(0, 13), (31, 13)], fill=NAVY_L)
    d.point((7, 7), fill=(98, 120, 168, 255))      # tray lights
    d.point((23, 7), fill=(98, 120, 168, 255))
    for y in range(14, 32):                        # fades into the board below
        k = (y - 14) / 18
        d.line([(0, y), (31, y)], fill=tuple(round(NAVY[i] * (1 - k) + BOARD[i] * k) for i in range(3)) + (255,))
    return t


def fill_tile():
    t = Image.new('RGBA', (32, 32), BOARD)
    d = ImageDraw.Draw(t)
    # Traces that meet the tile edges at the same places, so it tiles.
    d.line([(0, 8), (12, 8), (16, 12), (31, 12)], fill=TRACE)
    d.line([(6, 0), (6, 4)], fill=TRACE)
    d.line([(6, 31), (6, 22), (20, 22), (24, 26), (31, 26)], fill=TRACE)
    d.line([(26, 0), (26, 5)], fill=TRACE)
    d.line([(26, 31), (26, 29)], fill=TRACE)
    for x, y in [(12, 8), (20, 22), (26, 5)]:
        d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=PAD)
    d.rectangle([14, 15, 18, 18], fill=NAVY_D)     # a tiny chip
    d.point((14, 15), fill=PAD)
    return t


def inbox_tile():
    t = Image.new('RGBA', (32, 32), (36, 40, 56, 255))
    d = ImageDraw.Draw(t)
    d.line([(0, 0), (31, 0)], fill=(232, 236, 245, 255))   # the mail list's bottom edge, lit
    d.rectangle([0, 1, 31, 3], fill=(150, 160, 186, 255))
    for y in (10, 18, 26):
        d.line([(0, y), (31, y)], fill=(46, 52, 72, 255))
    return t


def stream_tile(surface):
    """Bits flowing in the dark: tiles sideways (every run of bits wraps at 32)."""
    t = Image.new('RGBA', (32, 32), (8, 14, 30, 255))
    d = ImageDraw.Draw(t)
    for y in range(32):                                  # darker the deeper
        k = y / 31
        d.line([(0, y), (31, y)], fill=(round(10 - 4 * k), round(30 - 14 * k), round(58 - 24 * k), 255))
    # Rows of bits: 1 = a 2 px dash, 0 = a 1 px dot, dimmer further down.
    rows = [(9, '10110100'), (15, '01101011'), (21, '11010010'), (27, '00101101')]
    for i, (y, bits) in enumerate(rows):
        a = 0.85 - i * 0.17
        col = (round(79 * a), round(209 * a), round(232 * a), 255)
        for j, b in enumerate(bits):
            x = (j * 4 + i * 2) % 32
            d.line([(x, y), (x + (1 if b == '1' else 0), y)], fill=col)
    if surface:                                          # the lit surface, a gentle wave
        import math
        for x in range(32):
            y = 2 + round(math.sin(x / 32 * math.pi * 2) * 1.2)
            d.point((x, y), fill=CYAN)
            d.point((x, y + 1), fill=(40, 120, 150, 255))
    else:
        d.line([(0, 3), (31, 3)], fill=(20, 52, 84, 255)) # a faint current line
    return t


tiles = Image.new('RGBA', (160, 32), (13, 20, 36, 255))
tiles.paste(top_tile(), (0, 0))
tiles.paste(inbox_tile(), (32, 0))
tiles.paste(stream_tile(True), (64, 0))
tiles.paste(stream_tile(False), (96, 0))
tiles.paste(fill_tile(), (128, 0))
save(tiles, 'stage2_tiles')


# --- Platforms ---------------------------------------------------------------
OUT_L = (10, 14, 28, 255)

# One-way platform (32 x 32, body = top 8 px): a window's title bar.
plat = Image.new('RGBA', (32, 32))
d = ImageDraw.Draw(plat)
d.rectangle([0, 0, 31, 8], fill=(44, 62, 110, 255))
d.line([(0, 0), (31, 0)], fill=OUT_L)
d.line([(0, 1), (31, 1)], fill=(120, 150, 210, 255))       # lit top
d.line([(0, 8), (31, 8)], fill=OUT_L)
d.rectangle([0, 9, 31, 12], fill=(226, 232, 244, 255))     # a sliver of the window under it
d.line([(0, 13), (31, 13)], fill=OUT_L)
for x in (4, 20):
    d.line([(x, 4), (x + 7, 4)], fill=(150, 172, 220, 255))  # title text, unreadable at this size
save(plat, 'platform2')

# Moving platform (32 x 8): an upload progress bar ("uploading... 87%").
mover = Image.new('RGBA', (32, 8))
d = ImageDraw.Draw(mover)
d.rectangle([0, 0, 31, 7], fill=(226, 232, 244, 255), outline=OUT_L)
d.rectangle([1, 1, 25, 6], fill=(46, 158, 91, 255))         # 80% full
d.line([(1, 1), (25, 1)], fill=(120, 214, 150, 255))
for x in range(4, 25, 5):
    d.line([(x, 2), (x + 1, 6)], fill=(60, 180, 110, 255))   # the stripes
save(mover, 'mover2')


# --- Company logos on the boss's job postings (made-up companies, one each,
# in the order of COMPANIES in src/entities/boss/swarmPatterns.js), 24 x 24.
for i in range(11):
    save(shrink(raw(f'logo_{i}'), (24, 24)), f'logo_{i}')
