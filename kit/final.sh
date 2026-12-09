#!/bin/bash
# final.sh dir  -> dir/final.mp4 (vídeo + mezcla + subtítulos quemados)
set -e;D=$1;K=$(cd $(dirname $0);pwd)
ffmpeg -y -loglevel error -i $D/video.mp4 -i $D/mix.wav -vf "subtitles=$D/subs.ass:fontsdir=$K/fonts" -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart $D/final.mp4
echo "final.mp4 $(ffprobe -v error -show_entries format=duration -of csv=p=0 $D/final.mp4)s"
