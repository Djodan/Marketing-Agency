#!/bin/sh
# Encode qa/logo-anim-frames (from qa/logo-animation.py) into brand/logo-animation/. Run from the repo root.
set -e
FF=~/bin/ffmpeg; IN=qa/logo-anim-frames/f%04d.png; O=brand/logo-animation/mavia-logo-spin; R=30
$FF -v error -y -framerate $R -i $IN -c:v libvpx-vp9 -pix_fmt yuva420p -crf 28 -b:v 0 -auto-alt-ref 0 -row-mt 1 -deadline good $O.webm
$FF -v error -y -framerate $R -i $IN -c:v prores_ks -profile:v 4444 -pix_fmt yuva444p10le -alpha_bits 16 -vendor apl0 -qscale:v 9 $O.mov
$FF -v error -y -framerate $R -i $IN -vf "fps=15,split[a][b];[a]palettegen=reserve_transparent=1:stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a:alpha_threshold=128:diff_mode=rectangle" -loop 0 $O.gif
for bg in white:ffffff dark:0a0a0a; do
  $FF -v error -y -f lavfi -i color=c=0x${bg#*:}:s=1080x1080:r=$R -framerate $R -i $IN -filter_complex "[0][1]overlay=shortest=1,format=yuv420p" -c:v libx264 -crf 17 -preset slow -movflags +faststart $O-${bg%%:*}.mp4
done
