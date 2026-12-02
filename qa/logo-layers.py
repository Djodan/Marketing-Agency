"""Split the transparent Mavia logo into a static layer (ring + hands) and a gear layer (gear + check mark),
find the gear's rotation centre, and write an alternate "ink" colourway of both layers.
Run: .venv/Scripts/python.exe -I qa/logo-layers.py   (needs pillow, numpy, scipy in .venv)
Writes site/assets/logos/layers/{hands,gear,hands-alt,gear-alt}.png + gear.json, and asserts the layers
re-composite pixel-identically to the original."""
import json, pathlib
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = ROOT / 'site/assets/logos/Transparent No Words.png'
OUT = ROOT / 'site/assets/logos/layers'

a = np.array(Image.open(SRC).convert('RGBA'))
H, W = a.shape[:2]
alpha = a[..., 3]

# Components of the visible artwork (8-connected so antialiased diagonals stay attached).
lab, n = nd.label(alpha > 0, structure=np.ones((3, 3)))
cy0, cx0 = H * 0.4, W * 0.5  # the gear sits top-centre, inside the ring
best = None
for i, sl in enumerate(nd.find_objects(lab), 1):
    h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
    if not (0.2 * W < w < 0.5 * W and abs(h - w) <= 2):  # the gear: the only near-square mid-size blob
        continue
    my, mx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
    d = (my - cy0) ** 2 + (mx - cx0) ** 2
    if best is None or d < best[0]:
        best = (d, i, sl)
_, gid, gsl = best
gear_mask = lab == gid
# The gear must be separated from everything else by a clear gap, otherwise the split would cut pixels.
others = (alpha > 0) & ~gear_mask
assert not (nd.binary_dilation(gear_mask, iterations=2) & others).any(), 'gear touches other artwork'

# Rotation centre: alpha-weighted centroid of the gear with the check-mark hole filled, refined by
# minimising the difference between the gear and itself rotated by one tooth pitch.
filled = nd.binary_fill_holes(gear_mask)
wgt = np.where(filled, np.maximum(alpha, 255 * (filled & ~gear_mask)), 0).astype(float)
cy, cx = nd.center_of_mass(wgt)
solid = filled.astype(float)

def rot_err(cx, cy, deg):
    # rotate the filled gear about (cx, cy) by deg and compare
    t = np.deg2rad(deg)
    c, s = np.cos(t), np.sin(t)
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    xs = c * (xx - cx) - s * (yy - cy) + cx
    ys = s * (xx - cx) + c * (yy - cy) + cy
    r = nd.map_coordinates(solid, [ys, xs], order=1)
    return np.abs(r - solid).sum()

teeth = min(range(6, 13), key=lambda k: rot_err(cx, cy, 360 / k))
pitch = 360 / teeth
for step in (0.5, 0.25, 0.125):
    for _ in range(6):
        cands = [(cx + dx * step, cy + dy * step) for dx in (-1, 0, 1) for dy in (-1, 0, 1)]
        nx, ny = min(cands, key=lambda p: rot_err(p[0], p[1], pitch))
        if (nx, ny) == (cx, cy):
            break
        cx, cy = nx, ny
# Pixel centres are at i + 0.5 in CSS space, so the CSS origin is (cx + .5, cy + .5).
ox, oy = cx + 0.5, cy + 0.5
print(f'gear component {gid}, bbox {gsl}, teeth {teeth}, centre px ({ox:.3f}, {oy:.3f}), '
      f'residual {rot_err(cx, cy, pitch):.1f}')

gear = np.where(gear_mask[..., None], a, 0).astype(np.uint8)
hands = np.where(gear_mask[..., None], 0, a).astype(np.uint8)

# Pixel-identical at rest: the two layers have disjoint support, so "over" compositing gives back the original.
def over(top, bot):
    ta, ba = top[..., 3:] / 255.0, bot[..., 3:] / 255.0
    oa = ta + ba * (1 - ta)
    rgb = np.where(oa > 0, (top[..., :3] * ta + bot[..., :3] * ba * (1 - ta)) / np.maximum(oa, 1e-9), 0)
    return np.concatenate([np.rint(rgb), np.rint(oa * 255)], -1).astype(np.uint8)
comp = over(gear, hands)
vis = a[..., 3] > 0
assert np.array_equal(comp[..., 3], a[..., 3]) and np.array_equal(comp[vis], a[vis]), 'composite differs'

# Alternate "ink" colourway: same alpha, colour remapped from the gold's luminance to a warm espresso -> bronze ramp,
# so the gradient and the gear's shading survive. Gold highlights become warm bronze, gold shadows become near-black.
def ink(layer):
    rgb = layer[..., :3].astype(float)
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722])
    m = layer[..., 3] > 0
    lo, hi = np.percentile(lum[m], 2), np.percentile(lum[m], 98)
    t = np.clip((lum - lo) / max(hi - lo, 1), 0, 1)[..., None]
    dark, light = np.array([28, 22, 17], float), np.array([122, 86, 40], float)
    out = layer.copy()
    out[..., :3] = np.rint(dark + (light - dark) * t)
    out[~m] = 0
    return out

OUT.mkdir(parents=True, exist_ok=True)
for name, arr in (('hands', hands), ('gear', gear), ('hands-alt', ink(hands)), ('gear-alt', ink(gear))):
    Image.fromarray(arr, 'RGBA').save(OUT / f'{name}.png', optimize=True)
(OUT / 'gear.json').write_text(json.dumps({'size': [W, H], 'origin': [round(ox, 3), round(oy, 3)],
                                           'originPct': [round(ox / W * 100, 3), round(oy / H * 100, 3)],
                                           'teeth': teeth}, indent=1) + '\n')
print('ok: layers written, composite is pixel-identical')
