#!/bin/bash
# Étalonne tous les plans (en parallèle), puis monte image + son.
# Variables : PY, FILM_CACHE, DEST (rendus), PNG (images), TITLE, WAV ; $1 = sortie.mp4
set -e; cd "$(dirname "$0")"
export NUMBA_NUM_THREADS=2
"$PY" post.py "$DEST" "$PNG" A & "$PY" post.py "$DEST" "$PNG" B & "$PY" post.py "$DEST" "$PNG" C & wait
L=$(mktemp); for f in "$PNG"/A_*.png "$PNG"/B_*.png "$PNG"/C_*.png "$TITLE"/T_*.png; do echo "file '$f'"; echo "duration 0.0416666667"; done > "$L"
echo "images : $(grep -c file "$L") (attendu 336)"
ffmpeg -y -loglevel error -r 24 -f concat -safe 0 -i "$L" -i "$WAV" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -r 24 \
  -c:v libx264 -preset slow -crf 17 -tune grain -maxrate 24M -bufsize 40M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -movflags +faststart -t 14 "$1"
