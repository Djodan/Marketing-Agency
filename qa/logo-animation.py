"""Spinning-logo loop for brand/logo-animation/ (same motion as the /brag videos: gear 360deg per 14 s, linear,
clockwise, hands + ring static). Source: the 3287 px 'Black No Words.png' original (gold on pure black, keyed to
alpha by unmixing against black) so 1080 px output stays sharp; the gear is split off by connected components like
qa/logo-layers.py and turns on gear.json's originPct. Writes RGBA frames to qa/logo-anim-frames/ + the still PNG and
SVG; ffmpeg encodes the videos (qa/logo-animation.sh). Run: .venv/Scripts/python.exe -I qa/logo-animation.py"""
import base64, io, json, pathlib
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(r'C:/Users/Administrator/Documents/Mavia Solutions/Marketing Agency/Mavia Solutions LLC Logos/Black No Words.png')
OUT = ROOT / 'brand' / 'logo-animation'; FR = ROOT / 'qa' / 'logo-anim-frames'
OUT.mkdir(parents=True, exist_ok=True); FR.mkdir(exist_ok=True)
FPS, SEC, SIZE, WORK = 30, 14, 1080, 2160          # 14 s = one full turn at the video's speed
N = FPS * SEC
gj = json.loads((ROOT / 'site/assets/logos/layers/gear.json').read_text())

rgb = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float64)
m = rgb.max(axis=2)
alpha = np.clip(m / np.maximum(nd.grey_dilation(m, size=9), 1), 0, 1)   # edge pixel = a * nearby solid colour
alpha[alpha > .96] = 1; alpha[m == 0] = 0
fg = np.clip(rgb / np.maximum(alpha, 1e-6)[..., None], 0, 255)
H = m.shape[0]

# Registration check against the site's 500 px transparent original (same art, same framing?)
ref = np.asarray(Image.open(ROOT / 'site/assets/logos/Transparent No Words.png').convert('RGBA'))[..., 3] / 255
small = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).resize(ref.shape[::-1], Image.LANCZOS)) / 255
diff = np.abs(small - ref).mean(); print('alpha mean diff vs 500px original:', round(diff, 4))
assert diff < .03, 'hi-res original does not line up with the transparent logo'

lab, n = nd.label(alpha > .5, structure=np.ones((3, 3)))
ox, oy = gj['originPct'][0] / 100 * H, gj['originPct'][1] / 100 * H
gid = lab[int(oy), int(ox)] or lab[int(oy) - int(H * .06), int(ox)]   # the check-mark hole sits at the origin
assert gid, 'gear component not found'
gear_mask = nd.binary_dilation(lab == gid, iterations=4) & (alpha > 0)
assert not (nd.binary_dilation(lab == gid, iterations=4) & (lab > 0) & (lab != gid)).any(), 'gear touches the hands'

def layer(mask):
    a = np.where(mask, alpha, 0)
    im = Image.fromarray(np.dstack([fg, a * 255]).round().astype(np.uint8), 'RGBA')
    return im.convert('RGBa').resize((WORK, WORK), Image.LANCZOS)   # premultiplied: no dark fringes
hands, gear = layer(~gear_mask), layer(gear_mask)
cx, cy = gj['originPct'][0] / 100 * WORK, gj['originPct'][1] / 100 * WORK

def frame(i):
    g = gear.rotate(-360 * i / N, resample=Image.BICUBIC, center=(cx, cy))  # PIL turns counter-clockwise
    # composite premultiplied: out = g + hands * (1 - ga)
    G = np.asarray(g, dtype=np.float64); Hh = np.asarray(hands, dtype=np.float64)
    o = G + Hh * (1 - G[..., 3:4] / 255)
    return Image.fromarray(o.round().clip(0, 255).astype(np.uint8), 'RGBa').resize((SIZE, SIZE), Image.LANCZOS).convert('RGBA')

for i in range(N + 1):            # frame N only for the seamless check (== frame 0)
    frame(i).save(FR / f'f{i:04d}.png')
f0, fN, f1 = (np.asarray(Image.open(FR / f'f{i:04d}.png'), dtype=int) for i in (0, N, 1))
assert (f0 == fN).all(), 'loop is not seamless'
print('seamless: frame', N, '== frame 0; step diff frame0->1 mean', round(np.abs(f0 - f1).mean(), 3))
(FR / f'f{N:04d}.png').unlink()

still = Image.open(FR / 'f0000.png'); still.save(OUT / 'mavia-logo.png', optimize=True)
assert np.asarray(still)[0, 0, 3] == 0 and np.asarray(still)[SIZE // 2, SIZE // 2, 3] == 255

def b64(im):
    b = io.BytesIO(); im.convert('RGBA').resize((SIZE, SIZE), Image.LANCZOS).save(b, 'PNG', optimize=True)
    return base64.b64encode(b.getvalue()).decode()
pct = f"{gj['originPct'][0]}% {gj['originPct'][1]}%"
(OUT / 'mavia-logo-spin.svg').write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {SIZE} {SIZE}" width="{SIZE}" height="{SIZE}" role="img" aria-label="Mavia Solutions logo">
<style>#gear{{transform-box:view-box;transform-origin:{pct};animation:spin {SEC}s linear infinite}}@keyframes spin{{to{{transform:rotate(360deg)}}}}@media (prefers-reduced-motion:reduce){{#gear{{animation:none}}}}</style>
<image width="{SIZE}" height="{SIZE}" href="data:image/png;base64,{b64(hands)}"/>
<image id="gear" width="{SIZE}" height="{SIZE}" href="data:image/png;base64,{b64(gear)}"/>
</svg>
''')
print('frames', N, 'at', SIZE, 'px ->', FR)
