#!/bin/sh
# Trims and upscales the raw Gemini clips into public/clips. Usage: sh prepare_clips.sh <clips dir>
set -e
cd "$(dirname "$0")"; mkdir -p public/clips
cut() { ffmpeg -v error -y -ss "$2" -t "$3" -i "$C/$1.mp4" -an -vf "scale=1080:1920:flags=lanczos,unsharp=5:5:0.45" -c:v libx264 -preset veryfast -crf 14 -g 12 -pix_fmt yuv420p -r 24 "public/clips/$4.mp4"; }
C="$1"
cut dinner 1.25 4.7 dinner
cut bedroom 1.6 7.3 bedroom
cut kitchen 3.0 5.7 kitchen
cut terrace 3.0 1.9 terrace
cut arjuna 4.3 5.1 arjuna
cut reading 5.0 3.9 reading
cut morning 1.5 3.8 morningA
cut morning 7.6 2.0 morningB
python3 key_phone.py "$C/phone.mp4"
