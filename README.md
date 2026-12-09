# Casi Pasó · kit de montaje (v3)

Código para montar los largos del canal **Casi Pasó** (YouTube @casipasoesp): gráficos animados, cámara 2.5D sobre ilustraciones,
subtítulos, mezcla y control de calidad. Sin créditos: todo se hace en local / en el sandbox.

## Instalar
```bash
bash kit/setup.sh   # fuentes, mapas, dependencias de Python y modelo de profundidad
```

## Montar un vídeo
```bash
K=kit; D=out/l28
python3 $K/depth.py imgs/l28
python3 $K/transcribe.py voz.wav $D/words.json medium
python3 $K/plan.py guion.md $D/words.json imgs/l28 $D/plan.json --specs $K/specs/l28.json
python3 $K/render.py $D/plan.json $D -j 4
python3 $K/subs.py $D/words.json $D/subs
python3 $K/mix.py voz.wav musica.wav sfx $D/plan.json $D/sfx_graf.json $D/mix.wav
bash $K/final.sh $D
python3 $K/qa.py $D        # semáforo de calidad + hojas de cortes
```
Probar gráficos: `node kit/tgraf.js kit/specs/l28.json /tmp/prueba [fondo.png]`
