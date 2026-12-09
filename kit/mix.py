#!/usr/bin/env python3
"""mix.py voz.wav musica.wav sfxdir plan.json sfx_graf.json out.wav [--offset 0.3]
Voz -16 LUFS (+offset), música en bucle a -31 LUFS con sidechain bajo la voz, efectos sutiles (sin whoosh),
final -14 LUFS / -1,5 dBTP."""
import json,sys,os,subprocess,argparse
ap=argparse.ArgumentParser();[ap.add_argument(x) for x in ('voz','mus','sfxdir','plan','sfxgraf','out')];ap.add_argument('--offset',type=float,default=0.3);a=ap.parse_args()
P=json.load(open(a.plan));S=json.load(open(a.sfxgraf)) if os.path.exists(a.sfxgraf) else []
for s in P['shots']:
    for o in s.get('over',[]):
        S.append({'t':s['t0']+.35,'s':{'sello':'sello','reloj':'impacto','rotulo':'pop'}.get(o['k'],'pop')})
S=sorted([x for x in S if os.path.exists(os.path.join(a.sfxdir,x['s']+'.wav'))],key=lambda x:x['t'])
# máximo 1 efecto cada ~1,2 s
F=[];last=-9
for x in S:
    if x['t']-last>=1.2:F.append(x);last=x['t']
dur=P['audio_end']+a.offset+2.5
inp=['-i',a.voz,'-stream_loop','-1','-i',a.mus]+sum([['-i',os.path.join(a.sfxdir,x['s']+'.wav')] for x in F],[])
fc=[f"[0:a]aresample=48000,loudnorm=I=-16:TP=-2:LRA=11,adelay={int(a.offset*1000)}|{int(a.offset*1000)},apad=whole_dur={dur}[v]",
    "[v]asplit=2[v1][vk]",
    f"[1:a]aresample=48000,atrim=0:{dur},loudnorm=I=-31:TP=-9,afade=t=in:d=1.5,afade=t=out:st={dur-3}:d=3[m]",
    "[m][vk]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=500[md]"]
lab=[]
for i,x in enumerate(F):
    fc.append(f"[{i+2}:a]aresample=48000,volume=-15dB,adelay={int((x['t']+a.offset)*1000)}|{int((x['t']+a.offset)*1000)}[s{i}]");lab.append(f"[s{i}]")
fc.append(f"[v1][md]{''.join(lab)}amix=inputs={2+len(F)}:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[o]")
subprocess.run(['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(fc),'-map','[o]','-t',str(dur),'-ar','48000',a.out],check=True)
print('mezcla',len(F),'efectos',round(dur,1),'s')
