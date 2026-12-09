#!/usr/bin/env python3
"""subs.py words.json out_base [--offset 0.3] -> out_base.ass + out_base.srt (frases de <=7 palabras)"""
import json,sys,re,argparse
ap=argparse.ArgumentParser();ap.add_argument('words');ap.add_argument('out');ap.add_argument('--offset',type=float,default=0.3);a=ap.parse_args()
W=json.load(open(a.words));L=[];cur=[]
for i,w in enumerate(W):
    cur.append(w);nxt=W[i+1] if i+1<len(W) else None
    brk=len(cur)>=7 or re.search(r'[.?!…:;]$',w['w']) or (nxt and nxt['s']-w['e']>0.35) or (re.search(r',$',w['w']) and len(cur)>=4) or not nxt
    if brk:L.append(cur);cur=[]
def ts(t,ass=True):
    h=int(t//3600);m=int(t%3600//60);s=t%60
    return f"{h}:{m:02d}:{s:05.2f}" if ass else f"{h:02d}:{m:02d}:{int(s):02d},{int((s-int(s))*1000):03d}"
hdr="""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: S,Montserrat ExtraBold,68,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,5,2,2,120,120,58,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
ev=[];srt=[]
for k,l in enumerate(L):
    s=l[0]['s']+a.offset;e=max(l[-1]['e']+a.offset+0.12,s+0.6)
    if k+1<len(L):e=min(e,L[k+1][0]['s']+a.offset-0.02)
    t=' '.join(x['w'] for x in l).strip()
    ev.append(f"Dialogue: 0,{ts(s)},{ts(e)},S,,0,0,0,,{t}");srt.append(f"{k+1}\n{ts(s,False)} --> {ts(e,False)}\n{t}\n")
open(a.out+'.ass','w').write(hdr+'\n'.join(ev)+'\n');open(a.out+'.srt','w').write('\n'.join(srt));print(len(L),'líneas de subtítulo')
