#!/bin/zsh
# Real-robot clips of the TACT project page, cut from the phone videos of 2026-11-30 and 2026-12-01.
#
#   zsh tools/make_videos.sh <folder with the source videos> <SDR 4K copy of the HDR pouring take> [clip name ...]
#
# The HDR take (HLG) is first converted with Apple's converter, since this ffmpeg build cannot tone-map:
#   avconvert --preset Preset3840x2160 --source 20261130_倒钢珠_1_HDR_9c8e8258.mp4 --output pour1_sdr4k.mov
#
# Speed. Every clip is sped up at a constant rate per segment (the rate is printed on the page) and nothing is cut
# out of the motion it shows. Frames are averaged over about half an output frame interval (tmix), so the fast
# playback stays smooth instead of stuttering.
#
# End. A clip stops once the task is done: the pouring clip when the emptied cup has swung back, a Blind Cup clip
# when the hand has let go of the cup on the plate and lifted a little. The way back to the rest pose is left out,
# and the last frame is held for a moment before the clip starts again.
#
# Colour. The four takes differ (the pouring take is HDR tone-mapped: warm chest, bluish backdrop). Each take gets
# the linear map per channel that the paper's Fig. 4 uses: black backdrop to neutral 22, the robot's white chest to
# neutral 217, then saturation 90 %. The measured backdrop and chest colours of each take are listed below.
set -e
SRC=${1:?source folder}; POUR=${2:?SDR copy of the pouring take}; shift 2
ONLY=("$@")
OUT=${0:A:h:h}/assets
X264=(-c:v libx264 -preset slow -pix_fmt yuv420p -profile:v high -movflags +faststart -an -r 30 -g 30
      -x264-params aq-mode=3 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv)

lut() {    # backdrop R G B, chest R G B (0-255) -> lutrgb filter
  python3 - "$@" <<'EOF'
import sys
v = [float(x) for x in sys.argv[1:]]
out = []
for c, d, w in zip("rgb", v[:3], v[3:]):
    a = (217 - 22) / (w - d)
    out.append(f"{c}='clip(val*{a:.5f}+({22 - a * d:.4f}),0,255)'")
print("lutrgb=" + ":".join(out))
EOF
}
G_POUR=$(lut 30.1 32.2 38.0 209.4 199.9 183.1)
G_EMPTY=$(lut 20.6 20.5 20.2 230.3 228.3 221.2)
G_ONE=$(lut 22.5 22.4 22.5 238.1 239.0 238.7)
G_TWO=$(lut 21.8 21.8 21.8 239.2 239.5 239.4)
# scale, grade in RGB, back to BT.709 limited-range YUV
tail_chain() {  # scale grade
  echo "scale=${1}:flags=lanczos:in_color_matrix=bt709:in_range=tv,format=gbrp,${2},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,hue=s=0.9"
}
want() { (( ${#ONLY} == 0 )) || (( ${ONLY[(Ie)$1]} )) }

# Steel Ball Pouring: 14.0-53.0 s at 6x, 53.0-63.0 s (the pour) at 2x, 63.0-82.6 s at 6x, where the emptied cup
# has swung back from the cup that was filled. The last frame is then held for 1 s. 15.8 s in all.
pour() {   # name crop scale crf
  want ${1} || return 0
  ffmpeg -hide_banner -loglevel error -y -ss 14 -t 68.6 -i "$POUR" -filter_complex "
    [0:v]crop=${2},split=3[a][b][c];
    [a]trim=0:39,setpts=PTS-STARTPTS,tmix=frames=3,setpts=PTS/6[a1];
    [b]trim=39:49,setpts=PTS-STARTPTS,setpts=PTS/2[b1];
    [c]trim=49:68.6,setpts=PTS-STARTPTS,tmix=frames=3,setpts=PTS/6[c1];
    [a1][b1][c1]concat=n=3:v=1:a=0,fps=30,tpad=stop_mode=clone:stop_duration=1,$(tail_chain ${3} "$G_POUR")[v]" \
    -map "[v]" $X264 -crf ${4} "$OUT/video/${1}.mp4"
  echo "${1} done"
}
# Blind Cup: from 3.4 s before the grasp, at 3x, until the hand has let go of the cup on the plate and lifted a
# little. That moment comes after a different time in each take (the fourth argument, in seconds of the take).
# The last frame is then held until 8 s, so the three loads have one length, start together and restart together.
cup() {    # name file grasp_time length crop scale crf grade
  want ${1} || return 0
  ffmpeg -hide_banner -loglevel error -y -ss $(( ${3} - 3.4 )) -t ${4} -i "$SRC/${2}" -vf "
    crop=${5},tmix=frames=2,setpts=PTS/3,fps=30,tpad=stop_mode=clone:stop_duration=3,trim=0:8,$(tail_chain ${6} "${8}")" \
    $X264 -crf ${7} "$OUT/video/${1}.mp4"
  echo "${1} done"
}
poster() { # name time
  want ${1} || return 0
  ffmpeg -hide_banner -loglevel error -y -ss ${2} -i "$OUT/video/${1}.mp4" -frames:v 1 -q:v 3 "$OUT/poster/${1}.jpg"
}

E=20261201_杯子放盘_1_空杯_af41f77e.mp4; O=20261201_杯子放盘_2_一个砝码_b1459f9d.mp4; T=20261201_杯子放盘_3_两个砝码_9c81d442.mp4

# Whole-robot takes: the whole 16:9 frame of the camera. hero_pour is the large tile of the first screen,
# hero_cup the Blind Cup clip of the real-robot section. The crops only drop what stands at the frame edge (a
# clamp at the top right of both takes, a lamp stand at the right of the cup take). The robot comes out the same
# size in both; its centre is at 51.4 % of the width in the pouring clip and at 48.6 % in the cup clip. The _s
# files are for phones.
pour hero_pour    3740:2104:0:0  1920:1080 24
pour hero_pour_s  3740:2104:0:0  960:540   25
cup  hero_cup     $T 21.99 20.55 3490:1963:0:70 1920:1080 22 "$G_TWO"
cup  hero_cup_s   $T 21.99 20.55 3490:1963:0:70 960:540   25 "$G_TWO"

# Real-robot section: close on the hands.
pour pour_hands 2000:1332:920:720 1500:1000 23
cup cup_empty_hands $E 29.23 20.55 2220:1480:660:680 1200:800 24 "$G_EMPTY"
cup cup_one_hands   $O 18.95 22.05 2220:1480:540:680 1200:800 24 "$G_ONE"
cup cup_two_hands   $T 21.99 20.55 2220:1480:540:680 1200:800 24 "$G_TWO"
for n in hero_pour hero_cup; do poster $n 0.0; done
poster pour_hands 9.0
for n in cup_empty_hands cup_one_hands cup_two_hands; do poster $n 3.6; done
ls -la "$OUT/video" "$OUT/poster"
