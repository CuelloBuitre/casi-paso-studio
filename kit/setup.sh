#!/bin/bash
# setup.sh — prepara el kit en el sandbox de Higgsfield (dependencias, fuentes, mapas, modelo de profundidad)
set -e;K=$(cd $(dirname $0);pwd);cd $K;mkdir -p fonts lib models
[ -f fonts/Anton-Regular.ttf ] || curl -sfL https://raw.githubusercontent.com/google/fonts/main/ofl/anton/Anton-Regular.ttf -o fonts/Anton-Regular.ttf
[ -f fonts/Montserrat.ttf ] || curl -sfL "https://raw.githubusercontent.com/google/fonts/main/ofl/montserrat/Montserrat%5Bwght%5D.ttf" -o fonts/Montserrat.ttf
[ -d node_modules/topojson-client ] || npm i --silent topojson-client world-atlas >/dev/null 2>&1
cp node_modules/topojson-client/dist/topojson-client.min.js lib/
[ -f lib/world50.js ] || node -e "require('fs').writeFileSync('lib/world50.js','window.WORLD50='+JSON.stringify(require('./node_modules/world-atlas/countries-50m.json'))+';')"
python3 -c "import cv2,onnxruntime" 2>/dev/null || pip install -q --break-system-packages opencv-python-headless onnxruntime >/dev/null 2>&1 || pip install -q opencv-python-headless onnxruntime
[ -f models/da2s.onnx ] || curl -sfL https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model.onnx -o models/da2s.onnx || true
echo "kit listo: $(ls $K | tr '\n' ' ')"
