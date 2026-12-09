#!/usr/bin/env python3
"""plan.py guion.md words.json imgdir out/plan.json [--specs specs/lNN.json]
Lee el guion (narración + {ID | prompt} + <<graf>> + <<sello>> + <<reloj>> + <<rótulo>>), lo alinea con las
palabras de la voz (words.json de transcribe.py: [{w,s,e}]) y escribe el plan de planos con tiempos.
Reglas: las imágenes que van tras un párrafo lo ilustran y se reparten su duración, con cortes ajustados a
inicios de frase; cada plano entra 0,15 s antes de su primera palabra; un <<graf>> ocupa el plano de la
imagen anterior (que pasa a ser su fondo); sello/reloj/rótulo van al plano anterior."""
import re, json, sys, difflib, unicodedata, argparse
ap=argparse.ArgumentParser();ap.add_argument('guion');ap.add_argument('words');ap.add_argument('imgdir');ap.add_argument('out')
ap.add_argument('--specs');ap.add_argument('--lead',type=float,default=0.15);ap.add_argument('--offset',type=float,default=0.3)
a=ap.parse_args()
def norm(w):
    w=unicodedata.normalize('NFD',w.lower());w=''.join(c for c in w if unicodedata.category(c)!='Mn');return re.sub(r'[^a-z0-9ñ]','',w)
txt=open(a.guion,encoding='utf-8').read().split('\n---',1)[-1]
# secuencia: ('t', palabras) o ('m', dict)
seq=[]
for ln in txt.split('\n'):
    ln=ln.strip()
    if not ln or ln.startswith('#'):continue
    m=re.match(r'^\{([A-Z]\d{3}) \| (.*)\}$',ln)
    if m: seq.append(('m',{'k':'img','id':m.group(1)}));continue
    m=re.match(r'^<<(graf|sello|reloj|rótulo|rotulo):\s*(.*)>>$',ln)
    if m: seq.append(('m',{'k':m.group(1).replace('ó','o'),'txt':m.group(2)}));continue
    clean=re.sub(r'\[[^\]]*\]','',ln)
    seq.append(('t',clean.split()))
# palabras del guion con índice
sw=[];groups=[]  # groups: (w0,w1,[media]) párrafo y lo que va detrás
cur_t=None;cur_m=[]
for kind,v in seq:
    if kind=='t':
        if cur_t is not None and cur_m: groups.append((cur_t[0],cur_t[1],cur_m));cur_m=[];cur_t=None
        w0=len(sw);sw+=v
        cur_t=(cur_t[0] if cur_t else w0,len(sw))
    else: cur_m.append(v)
if cur_t is not None: groups.append((cur_t[0],cur_t[1],cur_m))
# alineación con la transcripción
W=json.load(open(a.words))
A=[norm(x) for x in sw];B=[norm(x['w']) for x in W]
sm=difflib.SequenceMatcher(None,A,B,autojunk=False);tmap={}
for blk in sm.get_matching_blocks():
    for i in range(blk.size): tmap[blk.a+i]=(W[blk.b+i]['s'],W[blk.b+i]['e'])
def tw(i,end=False):
    for d in range(0,40):
        for j in (i+d,i-d):
            if j in tmap: return tmap[j][1 if end else 0]
    return None
sent_start=[i for i in range(len(sw)) if i==0 or re.search(r'[.?!…:]$',sw[i-1])]
specs={}
if a.specs:
    for j in json.load(open(a.specs)): specs[j['img']]=j
shots=[];end_audio=W[-1]['e'] if W else 0
for gi,(w0,w1,med) in enumerate(groups):
    t0=max(0,(tw(w0) or 0)-a.lead); t1=(tw(groups[gi+1][0]) - a.lead) if gi+1<len(groups) else end_audio+1.5
    imgs=[m for m in med if m['k']=='img'];n=len(imgs)
    if n==0: continue
    # peso: imagen 1, imagen con gráfico 1.5
    idx=[i for i,m in enumerate(med) if m['k']=='img']
    hasg=[any(mm['k']=='graf' for mm in med[i+1:(idx[j+1] if j+1<len(idx) else len(med))]) for j,i in enumerate(idx)]
    wts=[1.5 if g else 1 for g in hasg];tot=sum(wts)
    # cortes candidatos: inicios de frase dentro del párrafo
    cand=[tw(i)-a.lead for i in sent_start if w0<i<w1 and tw(i)]
    cuts=[t0];acc=0
    for k in range(n-1):
        acc+=wts[k];ideal=t0+(t1-t0)*acc/tot
        near=[c for c in cand if abs(c-ideal)<1.2 and c>cuts[-1]+1.6]
        cuts.append(min(near,key=lambda c:abs(c-ideal)) if near else ideal)
    cuts.append(t1)
    for k,(i,m) in enumerate(zip(idx,imgs)):
        nxt=idx[k+1] if k+1<len(idx) else len(med)
        sh={'id':m['id'],'src':f"{a.imgdir}/{m['id']}.png",'t0':round(cuts[k]+a.offset,3),'t1':round(cuts[k+1]+a.offset,3),'over':[]}
        extra=med[:i] if k==0 else []  # gráficos/rótulos antes de la primera imagen del párrafo -> a la primera imagen
        for mm in extra+med[i+1:nxt]:
            if mm['k']=='graf':
                sp=specs.get(m['id']);sh['graf']=sp or {'type':'?','p':{},'txt':mm['txt']}
            else: sh['over'].append({'k':mm['k'],'txt':mm['txt'].strip('«»" ')})
        shots.append(sh)
if shots: shots[0]['t0']=0.0
# cámara: alterna movimientos, nunca dos iguales seguidos
cams=['in','panR','out','crane','panL','in2']
for i,s in enumerate(shots):
    s['cam']=cams[i%len(cams)]; d=s['t1']-s['t0']
    if d>6.2 and 'graf' not in s: s['hit']=round(d*0.55,2)  # golpe de zoom en planos largos
json.dump({'offset':a.offset,'shots':shots,'audio_end':end_audio,'unaligned':len(sw)-len(tmap),'words':len(sw)},open(a.out,'w'),ensure_ascii=False,indent=1)
print(f"{len(shots)} planos · {sum(1 for s in shots if 'graf' in s)} gráficos · palabras sin alinear {len(sw)-len(tmap)}/{len(sw)} · duración {end_audio:.1f}s")
