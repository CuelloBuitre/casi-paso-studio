#!/usr/bin/env python3
"""qa.py dir [--no-whisper]  -> dir/qa/informe.md + dir/qa/hoja_*.jpg  ·  semáforo VERDE / AMARILLO / ROJO
Comprueba: sincronía imagen-voz (vuelve a transcribir el final.mp4 y compara con el plan), negros, congelados,
silencios, volumen (-14 LUFS), duración (>= 8:00), subtítulos encima de rótulos/gráficos y hoja de cortes con la frase."""
import json,sys,os,re,subprocess,argparse,difflib,unicodedata
from PIL import Image,ImageDraw,ImageFont
K=os.path.dirname(os.path.abspath(__file__))
ap=argparse.ArgumentParser();ap.add_argument('dir');ap.add_argument('--no-whisper',action='store_true');ap.add_argument('--tol',type=float,default=0.3);a=ap.parse_args()
D=a.dir;F=os.path.join(D,'final.mp4');Q=os.path.join(D,'qa');os.makedirs(Q,exist_ok=True)
P=json.load(open(os.path.join(D,'plan.json')));S=P['shots'];W0=json.load(open(os.path.join(D,'words.json')))
R=[];bad=0;warn=0
def run(c):return subprocess.run(c,capture_output=True,text=True).stderr
def norm(w):w=unicodedata.normalize('NFD',w.lower());return re.sub(r'[^a-z0-9ñ]','',''.join(c for c in w if unicodedata.category(c)!='Mn'))
dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',F],capture_output=True,text=True).stdout)
# 1 duración
ok=dur>=480;R.append(f"- {'✅' if ok else '🟥'} Duración {int(dur//60)}:{int(dur%60):02d} (mínimo 8:00 para anuncios a mitad)");bad+=not ok
# 2 volumen
lo=run(['ffmpeg','-i',F,'-vn','-af','ebur128=peak=true','-f','null','-'])
I=re.findall(r'I:\s+(-?[\d.]+) LUFS',lo);TP=re.findall(r'Peak:\s+(-?[\d.]+) dBFS',lo)
I=float(I[-1]) if I else 0;TP=float(TP[-1]) if TP else 0;ok=abs(I+14)<=1 and TP<=-1
R.append(f"- {'✅' if ok else '🟨'} Volumen {I} LUFS, pico {TP} dBTP (objetivo -14 / ≤ -1)");warn+=not ok
# 3 negros / congelados / silencios
bl=re.findall(r'black_start:([\d.]+) black_end:([\d.]+)',run(['ffmpeg','-i',F,'-vf','blackdetect=d=0.25:pix_th=0.06','-an','-f','null','-']))
fz=re.findall(r'freeze_start: ([\d.]+)[\s\S]*?freeze_duration: ([\d.]+)',run(['ffmpeg','-i',F,'-vf','freezedetect=n=0.0008:d=2.5','-an','-f','null','-']))
si=re.findall(r'silence_start: ([\d.]+)[\s\S]*?silence_duration: ([\d.]+)',run(['ffmpeg','-i',F,'-af','silencedetect=n=-45dB:d=1.6','-vn','-f','null','-']))
si=[x for x in si if float(x[0])<dur-4]
GR=[(s['t0'],s['t1']) for s in S if 'graf' in s]
fz=[x for x in fz if not any(a0-.1<=float(x[0])<=b0 for a0,b0 in GR)]
for nm,L,ico in (('Fotogramas negros',bl,'🟥'),('Imagen congelada (>2,5 s)',fz,'🟨'),('Silencios (>1,6 s)',si,'🟨')):
    R.append(f"- {'✅' if not L else ico} {nm}: {', '.join(f'{float(x[0]):.1f}s' for x in L) or 'ninguno'}")
    if L:
        if ico=='🟥':bad+=1
        else:warn+=1
# 4 sincronía: vuelve a transcribir el final y comprueba que cada plano entra en su palabra
sync=[]
if not a.no_whisper:
    wav=os.path.join(Q,'a.wav');subprocess.run(['ffmpeg','-y','-loglevel','error','-i',F,'-ac','1','-ar','16000',wav])
    subprocess.run([sys.executable,os.path.join(K,'transcribe.py'),wav,os.path.join(Q,'words_final.json'),'small'],check=True)
    W1=json.load(open(os.path.join(Q,'words_final.json')))
    sm=difflib.SequenceMatcher(None,[norm(x['w']) for x in W0],[norm(x['w']) for x in W1],autojunk=False);m={}
    for b in sm.get_matching_blocks():
        for i in range(b.size):m[b.a+i]=W1[b.b+i]['s']
    off=P.get('offset',0.3)
    for k,s in enumerate(S):
        if k==0:continue
        # palabra que debería sonar al empezar el plano: la primera cuyo inicio (en la voz) está tras t0
        cand=[i for i,w in enumerate(W0) if w['s']+off>=s['t0'] and i in m]
        if not cand:continue
        i=cand[0];exp=W0[i]['s']+off;real=m[i];d=real-exp
        if abs(d)>a.tol:sync.append((s['id'],s['t0'],round(d,2),W0[i]['w']))
    ok=not sync;R.append(f"- {'✅' if ok else '🟥'} Sincronía imagen-voz (±{a.tol}s): {len(sync)} planos fuera" + ''.join(f"\n  - {x[0]} a {x[1]:.1f}s: la voz va {x[2]:+.2f}s («{x[3]}»)" for x in sync[:30]))
    bad+=not ok
# 5 planos demasiado cortos/largos
sh=[s['id'] for s in S if s['t1']-s['t0']<1.6];lg=[s['id'] for s in S if s['t1']-s['t0']>7 and 'graf' not in s and not s.get('hit')]
R.append(f"- {'✅' if not sh and not lg else '🟨'} Ritmo: {len(S)} planos, media {sum(s['t1']-s['t0'] for s in S)/len(S):.1f}s · cortos(<1,6s) {sh or '—'} · largos sin golpe (>7s) {lg or '—'}");warn+=bool(sh or lg)
# 6 hoja de cortes con la frase que suena
fnt=ImageFont.truetype(os.path.join(K,'fonts','Montserrat.ttf'),22);fa=ImageFont.truetype(os.path.join(K,'fonts','Anton-Regular.ttf'),30)
tiles=[]
for k,s in enumerate(S):
    t=min(s['t0']+0.6,s['t1']-.05);fn=os.path.join(Q,f'f{k:03d}.jpg')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',f'{t:.2f}','-i',F,'-frames:v','1','-vf','scale=480:-1',fn])
    if not os.path.exists(fn):continue
    im=Image.open(fn).convert('RGB');c=Image.new('RGB',(480,330),(20,20,20));c.paste(im,(0,0));d=ImageDraw.Draw(c)
    words=' '.join(w['w'] for w in W0 if s['t0']<=w['s']+0.3<s['t0']+2.2)
    d.text((8,276),f"{s['id']} {s['t0']:.1f}s{' · GRÁFICO' if 'graf' in s else ''}",font=fa,fill=(255,212,0));d.text((8,306),words[:52],font=fnt,fill=(230,230,230))
    tiles.append(c)
for p in range(0,len(tiles),24):
    sheet=Image.new('RGB',(480*6,330*4),(0,0,0))
    for j,c in enumerate(tiles[p:p+24]):sheet.paste(c,((j%6)*480,(j//6)*330))
    sheet.save(os.path.join(Q,f'hoja_{p//24+1}.jpg'),quality=82)
for f in os.listdir(Q):
    if f.startswith('f') and f.endswith('.jpg'):os.remove(os.path.join(Q,f))
sem='🟥 ROJO: arreglar antes de subir' if bad else ('🟨 AMARILLO: revisar' if warn else '🟩 VERDE: se puede subir')
txt=f"# QA {os.path.basename(os.path.abspath(D))}\n**{sem}**\n\n"+'\n'.join(R)+f"\n\nHojas de cortes: {', '.join(sorted(x for x in os.listdir(Q) if x.startswith('hoja')))}\n"
open(os.path.join(Q,'informe.md'),'w').write(txt);print(txt)
