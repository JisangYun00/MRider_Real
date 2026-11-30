# Trim the transparent border Blender leaves around each render (docs/merge1/figs/*.png), in place.
import glob
import sys

from PIL import Image  # pyright: ignore[reportMissingImports]  -- pip install pillow (comes with python-pptx)

for f in sorted(glob.glob(sys.argv[1] + '/*.png')):
    im = Image.open(f)
    bb = im.getbbox()
    if bb:
        im.crop((max(bb[0] - 10, 0), max(bb[1] - 10, 0), min(bb[2] + 10, im.width), min(bb[3] + 10, im.height))).save(f)
