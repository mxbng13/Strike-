#!/bin/bash
# Montage de l'épisode 1. Variables : PY, FILM_CACHE, DEST (rendus ép. 1), PNG1 (images ép. 1), PNG (images du film court : plans A, B, C), TITLE, WAV ; $1 = sortie.mp4
set -e; cd "$(dirname "$0")"; export NUMBA_NUM_THREADS=2
printf '%s\n' P D E F G H | xargs -P 3 -I{} "$PY" post.py "$DEST" "$PNG1" {}
"$PY" - <<'P'
import os, cv2                       # fondu d'ouverture, sortie du plan « tempête » vers la nuit
d = os.environ['PNG1']
for i in range(1, 15): p = f'{d}/P_{i:04d}.png'; cv2.imwrite(p.replace('P_', 'p_'), (cv2.imread(p) * (i / 15)**1.4).astype('u1'))
for i in range(1, 21):               # la nuit émerge du blanc de l'onde de choc
    p = f'{d}/H_{i:04d}.png'; a = (1 - i / 21)**1.8; x = cv2.imread(p).astype('f4'); cv2.imwrite(p.replace('H_', 'h_'), (x * (1 - a) + a * 238).clip(0, 255).astype('u1'))
P
L=$(mktemp); add(){ for f in "$@"; do b=$(basename "$f"); a="$(dirname "$f")/$(echo "${b:0:1}" | tr PH ph)${b:1}"; [ -f "$a" ] && f=$a; echo "file '$f'"; echo "duration 0.0416666667"; done >> "$L"; }
add "$PNG1"/P_*.png "$PNG1"/D_*.png
i=0; for f in "$PNG"/A_*.png; do echo "file '$f'"; echo "duration 0.0416666667"; done >> "$L"
add "$PNG1"/E_*.png "$PNG1"/F_*.png "$PNG"/B_*.png "$PNG1"/G_*.png "$PNG"/C_*.png "$PNG1"/H_*.png "$TITLE"/T_*.png
echo "images : $(grep -c file "$L") (attendu 1440)"
ffmpeg -y -loglevel error -r 24 -f concat -safe 0 -i "$L" -i "$WAV" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -r 24 \
  -c:v libx264 -preset medium -crf 19 -tune grain -maxrate 11M -bufsize 20M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -movflags +faststart -t 60 "$1"
