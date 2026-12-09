#!/usr/bin/env python3
"""depth.py imgdir  -> imgdir/depth/<ID>.png (16 bits, claro = cerca)
Usa Depth-Anything-V2-Small (ONNX). Si no hay modelo, usa una profundidad aproximada (gradiente + bordes)."""
import sys, os, glob, numpy as np, cv2
M=os.path.join(os.path.dirname(os.path.abspath(__file__)),'models','da2s.onnx')
URL='https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model.onnx'
def heur(img):
    h,w=img.shape[:2];g=np.linspace(0,1,h)[:,None].repeat(w,1)
    e=cv2.GaussianBlur(cv2.Laplacian(cv2.cvtColor(img,cv2.COLOR_BGR2GRAY),cv2.CV_32F).__abs__(),(0,0),25)
    e=e/(e.max()+1e-6);return np.clip(.75*g+.25*e,0,1)
def main(d):
    out=os.path.join(d,'depth');os.makedirs(out,exist_ok=True);sess=None
    if not os.path.exists(M):
        os.makedirs(os.path.dirname(M),exist_ok=True);os.system(f"curl -sfL '{URL}' -o '{M}' || rm -f '{M}'")
    if os.path.exists(M):
        import onnxruntime as ort;sess=ort.InferenceSession(M,providers=['CPUExecutionProvider']);inp=sess.get_inputs()[0].name
    for f in sorted(glob.glob(os.path.join(d,'*.png'))):
        o=os.path.join(out,os.path.basename(f))
        if os.path.exists(o):continue
        img=cv2.imread(f)
        if sess:
            x=cv2.resize(cv2.cvtColor(img,cv2.COLOR_BGR2RGB),(518,518),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
            x=(x-[.485,.456,.406])/[.229,.224,.225];x=x.transpose(2,0,1)[None].astype(np.float32)
            dp=sess.run(None,{inp:x})[0].squeeze();dp=cv2.resize(dp,(img.shape[1],img.shape[0]))
            dp=(dp-dp.min())/(dp.max()-dp.min()+1e-6)
        else: dp=heur(img)
        dp=cv2.GaussianBlur(dp.astype(np.float32),(0,0),3)
        cv2.imwrite(o,(dp*65535).astype(np.uint16))
    print('profundidad', 'modelo' if sess else 'aproximada', len(glob.glob(out+'/*.png')))
if __name__=='__main__':main(sys.argv[1])
