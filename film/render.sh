#!/bin/bash
# Rendu complet, reprenable. Variables : PY, FILM_CACHE , DEST (dossier de sortie)
cd "$(dirname "$0")"
for pas in 4 1; do for p in "A 84" "B 66" "C 112"; do set -- $p;
  "$PY" scene.py $1 1 $2 $pas 1600 14 "$DEST" 2>&1 | grep -E "Error|FRAME"; done; done
