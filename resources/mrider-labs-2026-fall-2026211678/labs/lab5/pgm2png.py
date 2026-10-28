"""Convert a map_saver .pgm to .png, cropped to the explored area and scaled up 3x."""
import sys

from PIL import Image, ImageOps

src, dst = sys.argv[1], sys.argv[2]
img = Image.open(src)
# map_saver writes unknown as 205 grey; crop to everything that is not unknown.
known = img.point(lambda p: 255 if p != 205 else 0)
box = known.getbbox()
if box:
    pad = 10
    box = (max(box[0] - pad, 0), max(box[1] - pad, 0),
           min(box[2] + pad, img.width), min(box[3] + pad, img.height))
    img = img.crop(box)
# 0 is NEAREST: the name moved between Pillow versions; the system one is old.
img = img.resize((img.width * 3, img.height * 3), 0)
ImageOps.expand(img.convert('RGB'), border=2, fill='black').save(dst)
print(f'{dst}: {img.width}x{img.height}')
