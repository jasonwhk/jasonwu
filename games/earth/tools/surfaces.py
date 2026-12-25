# Makes the small surface pictures in ../any-city/scans from the 1K scans of Poly Haven (all CC0).
# usage: surfaces.py <folder with one folder per scan, holding d.jpg (colour) and n.jpg (normal)> <output folder>
import sys
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
def load(a, k, s=512): return np.asarray(Image.open(f'{src}/{a}/{k}.jpg').convert('RGB').resize((s, s), Image.LANCZOS)).astype(np.float32)
def save(x, n, q=82): Image.fromarray(np.clip(x, 0, 255).astype(np.uint8)).save(f'{out}/{n}.jpg', quality=q)
def even(x, want, gain=1.0, chroma=1.0):
    """keep the pattern, move the average to `want` so that the game's own tints still work"""
    r = x / x.mean((0, 1)); g = r.mean(2, keepdims=True); r = g + (r - g) * chroma
    return (1 + (r - 1) * gain) * np.array(want, np.float32)
save(even(load('asphalt_04', 'd'), (0x47, 0x45, 0x4c), 1.5), 'asphalt')
save(even(load('concrete_pavement_02', 'd'), (0x8d, 0x84, 0x80), 1.2), 'paving')
save(even(load('leafy_grass', 'd'), (0x4c, 0x5a, 0x33), .9), 'grass')
save(even(load('clay_roof_tiles_03', 'd'), (208, 208, 208), .8, .35), 'roof')
save(even(load('brick_wall_006', 'd'), (128, 128, 128), .9, .8), 'brick')      # 128 = leaves the wall's colour as it is
save(even(load('painted_plaster_wall', 'd'), (128, 128, 128), 1.8), 'plaster')
for a, n in (('concrete_pavement_02', 'paving-n'), ('clay_roof_tiles_03', 'roof-n'), ('brick_wall_006', 'brick-n')): save(load(a, 'n'), n, 85)
