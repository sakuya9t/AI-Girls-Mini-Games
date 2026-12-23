#!/usr/bin/env bash
# 宣传片：FILM=main（60 秒主片）、sun、cat、ten（三条短片）。先装 playwright、ffmpeg、numpy，把 BGM 无损版放成 music.wav（48 kHz，正片从 0.5 秒起）。
# 改了 scenes.cjs 里的某一段，就重录那一段再合成：
#   node shoot.cjs                     列出所有段
#   node shoot.cjs 3mike stills 4.8    只截第 4.8 秒，存到 stills/
#   ./join.sh 3mike 8polar             重录这两段并合成；不带参数只合成；all 全部重录
# PLAYWRIGHT、CHROME、PYTHON 可以指定各自的位置。
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p clips stills
export FILM="${FILM:-main}"; shots=$(node shoot.cjs | sed '1s/^[0-9.]* //'); names=$(awk '{print $1}' <<< "$shots"); frames=$(awk '{n+=$3}END{print n}' <<< "$shots")
out=../release/xiaoke-$FILM.mp4; work=clips/$FILM; mkdir -p "$work"
if [ "${1:-}" = all ]; then set -- $names; fi
if [ $# -gt 0 ]; then printf '%s\n' "$@" | xargs -P 8 -I{} node shoot.cjs {} film; fi
awk '{print "file ../"$1".mp4"}' <<< "$names" > "$work/list.txt"
node audio.cjs; "${PYTHON:-python3}" mix.py .6 "$frames"
# 响度拉到 -14 LUFS
gain=$(ffmpeg -hide_banner -f f32le -ar 48000 -ac 2 -i "$work/mix.f32" -af ebur128 -f null - 2>&1 | grep -E "^ +I:" | tail -1 | awk '{print -14-$2}')
ffmpeg -y -v error -f concat -safe 0 -i "$work/list.txt" -f f32le -ar 48000 -ac 2 -i "$work/mix.f32" -map 0:v -map 1:a -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -af "volume=${gain}dB,alimiter=limit=0.84:attack=2:release=60:level=false,aresample=48000" \
  -c:a aac -b:a 256k -movflags +faststart "$out"
ls -lh "$out"
