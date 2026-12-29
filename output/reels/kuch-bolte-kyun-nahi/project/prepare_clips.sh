#!/bin/sh
# Trims and upscales the raw Gemini clips into public/clips. Usage: sh prepare_clips.sh <clips dir>
set -e
cd "$(dirname "$0")"; mkdir -p public/clips
cut() { ffmpeg -v error -y -ss "$2" -t "$3" -i "$C/$1.mp4" -an -vf "scale=1080:1920:flags=lanczos,unsharp=5:5:0.45" -c:v libx264 -preset veryfast -crf 14 -g 12 -pix_fmt yuv420p -r 24 "public/clips/$4.mp4"; }
C="$1"
cut dinner 1.25 4.7 dinner
cut bedroom 1.6 7.3 bedroom
cut kitchen 3.0 5.7 kitchen
cut thoughts 0.0 1.75 thoughtsA
cut thoughts 3.3 2.2 thoughtsB
cut thoughts 7.6 2.1 thoughtsC
cut reading 5.0 3.9 reading
cut morning2 0.85 3.1 morningA
cut morning2 5.3 2.3 morningB
face() { ffmpeg -v error -y -ss "$2" -i "$C/$1.mp4" -frames:v 1 -vf "crop=$3,scale=160:160:flags=lanczos" "public/clips/$4.jpg"; }
face dinner 2.5 200:200:0:545 maa
face bedroom 5 150:150:95:450 meera
cp ../../../../mobile/assets/icon.png public/clips/mihira-icon.png
python3 key_phone.py "$C/hover.mp4" callMaa 0.7:2.5
python3 key_phone.py "$C/hover.mp4" callMeera 3.3:5.1
python3 key_phone.py "$C/tap.mp4" openMihira 0.25:1.2 1.2:2.35:2.2 2.35:4.0
python3 smooth_app.py "$C/app.mp4"
