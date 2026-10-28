"""Overlay two map_saver maps and count where their walls disagree.

Usage: python3 labs/lab5/map_diff.py good.pgm other.pgm out.png
Black: wall in both.  Blue: wall only in the first.  Red: wall only in the second.

The second map is slid up to +-4 cells (20 cm) in x and y and compared where its
walls overlap the first best. The .yaml origins are not used: they differ by a
cell or two between runs even when the walls line up, so aligning on them made
two good runs look worse than aligning on the walls themselves.
"""
import sys

import numpy as np
from PIL import Image

UNKNOWN, WALL = 205, 0                   # map_saver trinary: 0 occupied, 254 free
SEARCH = 4                               # cells each way


def shifted(g, dx, dy):
    out = np.full_like(g, UNKNOWN)
    h, w = g.shape
    out[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = \
        g[max(-dy, 0):h - max(dy, 0), max(-dx, 0):w - max(dx, 0)]
    return out


def main():
    a = np.array(Image.open(sys.argv[1]))
    b = np.array(Image.open(sys.argv[2]))
    h, w = min(a.shape[0], b.shape[0]), min(a.shape[1], b.shape[1])
    a, b = a[:h, :w], b[:h, :w]
    wall_a = a == WALL
    dx, dy = max(((x, y) for x in range(-SEARCH, SEARCH + 1) for y in range(-SEARCH, SEARCH + 1)),
                 key=lambda s: (wall_a & (shifted(b, *s) == WALL)).sum())
    b = shifted(b, dx, dy)
    wall_b = b == WALL

    rgb = np.full((h, w, 3), 255, np.uint8)
    rgb[(a == UNKNOWN) & (b == UNKNOWN)] = (205, 205, 205)
    rgb[wall_a & wall_b] = (0, 0, 0)
    rgb[wall_a & ~wall_b] = (40, 90, 255)
    rgb[wall_b & ~wall_a] = (230, 30, 30)

    known = np.argwhere((a != UNKNOWN) | (b != UNKNOWN))
    (y0, x0), (y1, x1) = known.min(0), known.max(0) + 1
    img = Image.fromarray(rgb[y0:y1, x0:x1])
    img.resize((img.width * 3, img.height * 3), 0).save(sys.argv[3])  # 0 = NEAREST

    both = (wall_a & wall_b).sum()
    print(f'shift ({dx:+d},{dy:+d}) cells; wall cells: first {wall_a.sum()}, '
          f'second {wall_b.sum()} ({(wall_b.sum() - wall_a.sum()) / wall_a.sum():+.1%}); '
          f'in both {both}, only first {(wall_a & ~wall_b).sum()}, '
          f'only second {(wall_b & ~wall_a).sum()}; overlap {both / wall_a.sum():.1%} of first')


if __name__ == '__main__':
    main()
