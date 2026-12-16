#!/bin/bash
# Spustí Flétničku: místní server + otevře prohlížeč (mikrofon funguje jen na localhostu)
cd "$(dirname "$0")"
PORT=8765
( sleep 1; open "http://localhost:$PORT" ) &
echo "Flétnička běží na http://localhost:$PORT  (zavři toto okno pro ukončení)"
python3 -m http.server $PORT --bind 127.0.0.1
