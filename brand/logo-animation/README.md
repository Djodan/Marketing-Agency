# Mavia Solutions: spinning logo

The same motion as the launch videos: the gear turns clockwise at a steady speed, one full turn every 14 s,
while the hands and ring stay still. Gold colours come from the original logo artwork (the 3287 px master,
cut out to a transparent background). Every file loops seamlessly (14 s = one full turn).
All files are 1080 x 1080 px (square), 30 fps.

| File | What it is | Use it for |
|---|---|---|
| `mavia-logo.png` | Still logo, transparent background | Documents, slides, profile pictures, anywhere a static logo goes |
| `mavia-logo-spin.webm` | VP9 video **with transparency** (2.7 MB) | Websites (`<video autoplay loop muted playsinline>`), Chrome/Edge/Firefox, OBS overlays |
| `mavia-logo-spin.mov` | ProRes 4444 **with transparency** (216 MB) | Video editors: Premiere, Final Cut, DaVinci Resolve, After Effects, CapCut desktop; also Safari |
| `mavia-logo-spin.gif` | Animated GIF, transparent (15 fps, 22 MB) | Email signatures (scale it down), chat apps, places that take no video. GIF edges are hard (1-bit transparency) |
| `mavia-logo-spin-white.mp4` | H.264 on white | Social posts, presentations, anywhere without transparency on a light page |
| `mavia-logo-spin-dark.mp4` | H.264 on near-black (#0a0a0a) | The same on dark designs, reels/stories intros |
| `mavia-logo-spin.svg` | Animated SVG (the two logo layers inside + a CSS spin) | Web pages as `<img src>`; stops spinning for visitors who ask for reduced motion |

Notes
- The SVG holds the logo as two embedded images, not traced vector paths (the logo's gold gradient shading
  would be lost in a trace). It is sharp up to about 1080 px.
- The `.mov` is not committed to git (larger than GitHub's 100 MB file limit); it lives in this folder on disk
  and in `Documents\Mavia Solutions\Brand\logo-animation\`. Re-make it with `qa/logo-animation.sh`.
- Remake everything: `.venv/Scripts/python.exe -I qa/logo-animation.py` (frames, still, SVG) then
  `sh qa/logo-animation.sh` (videos). The website does the same spin in CSS (`gear-spin`, 14 s).
