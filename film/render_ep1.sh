#!/bin/bash
# Rendu des nouveaux plans de l'épisode 1 (une image sur deux ; post.py interpole l'autre). Reprenable.
cd "$(dirname "$0")"
for pas in 8 2; do for p in "H 240" "F 168" "D 192" "G 156" "E 144" "P 144"; do set -- $p
  "$PY" scene_ep1.py $1 1 $2 $pas 1280 10 "$DEST" 2>&1 | grep --line-buffered -E "Error:|FRAME"; done; done
