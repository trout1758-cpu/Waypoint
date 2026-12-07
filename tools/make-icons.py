# Makes Waypoint's icons: app/icon.png and app/icon.ico (desktop app), and the Android launcher icons and
# splash screens under android/app/src/main/res/. Run once after changing the design: python3 tools/make-icons.py
# (needs Pillow). The design: a dotted flight path through three waypoints on a deep blue tile.
import math, os, glob
from PIL import Image, ImageDraw

BG_TOP, BG_BOTTOM = (16, 28, 60), (36, 58, 110)
P = [(0.24, 0.74), (0.30, 0.30), (0.70, 0.80), (0.78, 0.30)]

def gradient(S):
    bg = Image.new('RGBA', (S, S)); g = ImageDraw.Draw(bg)
    for y in range(S):
        t = y / S; g.line([(0, y), (S, y)], fill=tuple(int(a + (b - a) * t) for a, b in zip(BG_TOP, BG_BOTTOM)) + (255,))
    return bg

def path(im, box):
    """Draw the flight path into box = (x, y, size) of image im."""
    d = ImageDraw.Draw(im); x0, y0, S = box
    def bez(t):
        a = [(1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3]
        return (x0 + sum(a[i] * P[i][0] for i in range(4)) * S, y0 + sum(a[i] * P[i][1] for i in range(4)) * S)
    pts = [bez(i / 2000) for i in range(2001)]
    L = [0]
    for i in range(1, len(pts)): L.append(L[-1] + math.dist(pts[i], pts[i - 1]))
    step, k, rr = S * 0.062, 1, S * 0.017
    for i, (x, y) in enumerate(pts):
        if L[i] >= k * step:
            k += 1
            if L[-1] - L[i] > S * 0.12 and L[i] > S * 0.08: d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(150, 190, 255, 235))
    def dot(t, rad, fill, ring=None):
        x, y = bez(t)
        if ring: d.ellipse([x - ring, y - ring, x + ring, y + ring], outline=(255, 255, 255, 255), width=int(S * 0.022))
        d.ellipse([x - rad, y - rad, x + rad, y + rad], fill=fill)
    dot(0.0, S * 0.055, (255, 255, 255, 255)); dot(0.5, S * 0.045, (255, 255, 255, 255)); dot(1.0, S * 0.07, (79, 140, 255, 255), ring=S * 0.115)

def tile(S, rounded=True, round_full=False):
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    mask = Image.new('L', (S, S), 0); md = ImageDraw.Draw(mask)
    if round_full: md.ellipse([0, 0, S - 1, S - 1], fill=255)
    elif rounded: m = int(S * 0.06); md.rounded_rectangle([m, m, S - m, S - m], int(S * 0.2), fill=255)
    else: md.rectangle([0, 0, S, S], fill=255)
    im.paste(gradient(S), (0, 0), mask)
    path(im, (0, 0, S))
    return im

def down(im, n): return im.resize((n, n), Image.LANCZOS)

root = os.path.join(os.path.dirname(__file__), '..')
big = tile(2048)
down(big, 1024).save(os.path.join(root, 'app/icon.png'))
down(big, 1024).save(os.path.join(root, 'app/icon.ico'), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])

res = os.path.join(root, 'android/app/src/main/res')
if os.path.isdir(res):
    sq, rnd = tile(2048, rounded=False), tile(2048, round_full=True)
    # Adaptive foreground: 108dp canvas, artwork inside the central 66dp safe zone.
    fg = Image.new('RGBA', (2048, 2048), (0, 0, 0, 0)); inner = int(2048 * 66 / 108)
    path(fg, ((2048 - inner) // 2, (2048 - inner) // 2, inner))
    for name, dp in [('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)]:
        d = os.path.join(res, 'mipmap-' + name)
        down(sq, int(48 * dp)).save(os.path.join(d, 'ic_launcher.png'))
        down(rnd, int(48 * dp)).save(os.path.join(d, 'ic_launcher_round.png'))
        down(fg, int(108 * dp)).save(os.path.join(d, 'ic_launcher_foreground.png'))
    with open(os.path.join(res, 'values/ic_launcher_background.xml'), 'w') as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#1A2B55</color>\n</resources>\n')
    # Splash screens: the blue gradient with the icon in the middle, same sizes as Capacitor's.
    for p in glob.glob(os.path.join(res, 'drawable*/splash.png')):
        w, h = Image.open(p).size
        bg = gradient(max(w, h)).crop((0, 0, w, h)).convert('RGB')
        n = int(min(w, h) * 0.32); ic = down(tile(2048, rounded=False), n)
        mask = Image.new('L', (n, n), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, n - 1, n - 1], int(n * 0.22), fill=255)
        bg.paste(ic.convert('RGB'), ((w - n) // 2, (h - n) // 2), mask)
        bg.save(p)
