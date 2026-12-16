#!/bin/bash
# Nastaví novou verzi (datum-čas) do index.html, aby prohlížeče po vydání hned stáhly nové soubory.
# Spusť před každým commitem, který mění css/ nebo js/.
cd "$(git rev-parse --show-toplevel)" || exit 1
V=$(date +%Y%m%d-%H%M)
sed -i '' -E "s/\?v=[0-9]{8}-[0-9]{4}/?v=$V/g; s/APP_VERSION = \"[^\"]*\"/APP_VERSION = \"$V\"/" index.html
echo "Verze aplikace: $V"
