#!/usr/bin/env python3
"""transcribe.py audio.wav words.json [modelo=medium] -> [{w,s,e}] con tiempos por palabra (faster-whisper, es)"""
import sys,json
from faster_whisper import WhisperModel
a,o=sys.argv[1],sys.argv[2];m=sys.argv[3] if len(sys.argv)>3 else 'medium'
M=WhisperModel(m,device='cpu',compute_type='int8');segs,_=M.transcribe(a,language='es',word_timestamps=True,vad_filter=False,beam_size=5)
W=[{'w':w.word.strip(),'s':round(w.start,3),'e':round(w.end,3)} for s in segs for w in s.words]
json.dump(W,open(o,'w'),ensure_ascii=False);print(len(W),'palabras',W[-1]['e'] if W else 0,'s')
