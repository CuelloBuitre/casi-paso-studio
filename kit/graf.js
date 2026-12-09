// Casi Pasó · motor de gráficos v3 (9/12/2026)
// API: await window.setJob(type, p, bgURL) -> duración (s) · window.frame(t) · window.sfxOf() -> [{t,s}]
(function(){
const C=document.getElementById('c'), X=C.getContext('2d');
const W=1920,H=1080, Y='#FFD400', R='#ff2a2a', WH='#f4eee2', MU='rgba(244,238,226,.62)', GR='rgba(244,238,226,.28)';
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const eo=x=>1-Math.pow(1-cl(x),3);
const eb=x=>{x=cl(x);const c1=1.9,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
const pr=(t,a,d=.6,e=eo)=>e((t-a)/d);
let job=null, BG=null;

function font(f,s,w){return f==='A'?`${s}px Anton`:`${w||800} ${s}px Mont`}
function txt(s,x,y,o={}){
  X.save(); X.globalAlpha*= (o.a??1); X.font=font(o.f||'M',o.s||36,o.w);
  X.textAlign=o.al||'center'; X.textBaseline=o.bl||'middle';
  if(o.sc&&o.sc!==1){X.translate(x,y);X.scale(o.sc,o.sc);x=0;y=0}
  X.shadowColor='rgba(0,0,0,.85)'; X.shadowBlur=o.sh??18;
  if(o.st){X.lineWidth=o.st;X.strokeStyle='rgba(0,0,0,.9)';X.lineJoin='round';X.strokeText(s,x,y)}
  X.fillStyle=o.c||WH; X.fillText(s,x,y); X.restore();
}
function wrap(s,maxW,f,size,w){X.save();X.font=font(f,size,w);const out=[];let line='';for(const wd of String(s).split(' ')){const tst=line?line+' '+wd:wd;if(X.measureText(tst).width>maxW&&line){out.push(line);line=wd}else line=tst}if(line)out.push(line);X.restore();return out}
function txtW(s,x,y,maxW,o={}){const ls=wrap(s,maxW,o.f||'M',o.s||34,o.w);const lh=(o.s||34)*1.18;const y0=y-(ls.length-1)*lh/2*(o.top?0:1);ls.forEach((l,i)=>txt(l,x,y0+i*lh,o));return ls.length*lh}
function circle(x,y,r,fill,stroke,lw){X.beginPath();X.arc(x,y,Math.max(0,r),0,Math.PI*2);if(fill){X.fillStyle=fill;X.fill()}if(stroke){X.lineWidth=lw||4;X.strokeStyle=stroke;X.stroke()}}
function line(pts,c,lw,dash,frac=1){if(pts.length<2)return;X.save();X.strokeStyle=c;X.lineWidth=lw;X.lineCap='round';X.lineJoin='round';if(dash)X.setLineDash(dash);
  let L=0;const seg=[];for(let i=1;i<pts.length;i++){const d=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);seg.push(d);L+=d}
  let rem=L*cl(frac);X.beginPath();X.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length&&rem>0;i++){const d=seg[i-1];const k=Math.min(1,rem/d);X.lineTo(pts[i-1][0]+(pts[i][0]-pts[i-1][0])*k,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*k);rem-=d}X.stroke();X.restore()}
function stamp(s,x,y,t,o={}){const k=pr(t,0,.22,eb);if(k<=0)return;X.save();X.translate(x,y);X.rotate((o.rot??-8)*Math.PI/180);const sc=1+(1-k)*1.4;X.scale(sc,sc);X.globalAlpha=cl(k*1.3);
  X.font=font('A',o.s||64);const w=X.measureText(s).width+44,h=(o.s||64)*1.25;X.lineWidth=7;X.strokeStyle=o.c||R;X.strokeRect(-w/2,-h/2,w,h);X.fillStyle=o.c||R;X.textAlign='center';X.textBaseline='middle';X.fillText(s,0,4);X.restore()}
// iconos
function icon(k,x,y,s,c){X.save();X.fillStyle=c;X.strokeStyle=c;X.translate(x,y);
  if(k==='person'){X.beginPath();X.arc(0,-s*.28,s*.17,0,7);X.fill();X.beginPath();X.moveTo(-s*.26,s*.42);X.quadraticCurveTo(-s*.26,-s*.06,0,-s*.06);X.quadraticCurveTo(s*.26,-s*.06,s*.26,s*.42);X.closePath();X.fill()}
  else if(k==='house'){X.fillRect(-s*.32,-s*.05,s*.64,s*.45);X.beginPath();X.moveTo(-s*.42,-s*.02);X.lineTo(0,-s*.42);X.lineTo(s*.42,-s*.02);X.closePath();X.fill()}
  else if(k==='slip'){X.fillRect(-s*.36,-s*.24,s*.72,s*.48)}
  else {X.beginPath();X.arc(0,0,s*.4,0,7);X.fill()}
  X.restore()}

// fondo
function drawBG(o={}){X.fillStyle='#07090c';X.fillRect(0,0,W,H);
  if(BG){const s=Math.max(W/BG.width,H/BG.height);const w=BG.width*s,h=BG.height*s;X.save();
    if(o.sharp){X.filter=`brightness(${o.br??.8})`}else{X.filter='blur(16px) brightness(.34) saturate(.8)'}
    const z=o.sharp?1:1.06;X.drawImage(BG,(W-w*z)/2,(H-h*z)/2,w*z,h*z);X.restore()}
  const g=X.createRadialGradient(W/2,H*.45,H*.3,W/2,H*.5,H*.95);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');X.fillStyle=g;X.fillRect(0,0,W,H)}
function head(p,t){if(p.title)txt(p.title,W/2,92,{f:'A',s:p.ts||70,c:Y,a:pr(t,0,.4),sc:1+(1-pr(t,0,.35))*.15});
  if(p.cap)txtW(p.cap,W/2,p.title?168:100,1500,{s:32,w:600,c:MU,a:pr(t,.25,.5)})}

// ================= TIPOS =================
const T={};
// --- golpe de cifra
T.golpe=p=>{const t0=p.from?1.3:0.15;return{d:p.d||4.2,sfx:[...(p.from?[{t:1.0,s:'papel'}]:[]),{t:t0,s:'impacto'}],draw(t){
  const k=pr(t,t0,.28,eb), sh=t>t0&&t<t0+.45?(1-(t-t0)/.45)*16:0; X.save();X.translate((Math.random()-.5)*sh,(Math.random()-.5)*sh);
  if(p.from){const a=1-pr(t,t0-.05,.3);txt(p.from,W/2,p.n2?360:430,{f:'A',s:150,c:WH,a:Math.max(a,t>t0?.45:1),sc:t>t0?.62:1});
    if(t>1.0){const f=pr(t,1.0,.3);const y0=t>t0?360:430, ww=t>t0?300:470;line([[W/2-ww,y0+10],[W/2-ww+2*ww*f,y0-10]],R,14)}}
  if(t>=t0)txt(p.n,W/2,p.from?560:470,{f:'A',s:p.s||250,c:p.c||Y,sc:k,st:10});
  X.restore();
  if(t>t0&&t<t0+.25){X.fillStyle=`rgba(255,250,230,${.45*(1-(t-t0)/.25)})`;X.fillRect(0,0,W,H)}
  if(p.sub)txtW(p.sub,W/2,p.from?750:690,1500,{s:54,w:800,a:pr(t,t0+.45,.5)});
  if(p.stamp)stamp(p.stamp,W/2+420,280,t-(t0+.9))}}};
// --- contador
T.contador=p=>({d:p.d||4.5,sfx:[{t:.2,s:'reloj'},{t:1.8,s:'impacto'}],draw(t){head(p,t);const k=pr(t,.2,1.6,x=>1-Math.pow(1-x,4));const v=(p.from||0)+(p.to-(p.from||0))*k;
  const s=(p.pre||'')+v.toLocaleString('es-ES',{maximumFractionDigits:p.dec||0,minimumFractionDigits:p.dec||0})+(p.suf||'');txt(s,W/2,470,{f:'A',s:p.s||220,c:Y,st:8});
  if(p.sub)txtW(p.sub,W/2,690,1500,{s:52,a:pr(t,1.8,.5)})}});
// --- lupa sobre la imagen nítida
T.lupa=p=>{const L=p.labels||[];const tf=p.final?1.0+L.length*.6+.4:99;return{d:p.d||Math.max(5,tf+1.6),sharp:true,full:true,
  sfx:[{t:.35,s:'riser'},...L.map((l,i)=>({t:1.0+i*.6,s:'pop'})),...(p.final?[{t:tf,s:'impacto'}]:[])],draw(t){
  const x=p.x??1150,y=p.y??440,r=(p.r??190)*pr(t,.3,.5,eb),z=p.z??2.6;X.fillStyle=`rgba(0,0,0,${.45*pr(t,.1,.5)})`;X.fillRect(0,0,W,H);
  if(r>2&&BG){X.save();X.beginPath();X.arc(x,y,r,0,7);X.clip();const s=Math.max(W/BG.width,H/BG.height)*z;const w=BG.width*s,h=BG.height*s;
    const s0=s/z,ox=(W-BG.width*s0)/2,oy=(H-BG.height*s0)/2;X.drawImage(BG,x-(x-ox)*z,y-(y-oy)*z,w,h);X.restore();circle(x,y,r,null,WH,8);
    X.save();X.strokeStyle=WH;X.lineWidth=18;X.lineCap='round';X.beginPath();X.moveTo(x+r*.72,y+r*.72);X.lineTo(x+r*1.15,y+r*1.15);X.stroke();X.restore()}
  head(p,t);
  L.forEach((l,i)=>{const a=pr(t,1.0+i*.6,.35);if(a<=0)return;const lx=l.x??x,ly=l.y??(y+r+70+i*64);
    if(l.px!=null){line([[l.px,l.py],[lx,ly]],l.c||Y,4,null,a)}txt(l.t,lx,ly,{f:'A',s:l.s||58,c:l.c||Y,a,st:6,al:l.al||'center'})});
  if(p.final){const a=pr(t,tf,.3,eb);if(a>0)txt(p.final,p.fx??x,p.fy??(y-r-80),{f:'A',s:120,c:R,sc:a,st:10})}}}};
// --- órbitas (sistema solar a escala)
T.orbitas=p=>{const B=p.bodies||[];const zs=p.zoom||[[0,40]];const sun=p.sun||[W/2,560];const px=p.px||760;
  const au=t=>{if(t<=zs[0][0])return zs[0][1];for(let i=1;i<zs.length;i++){if(t<=zs[i][0]){const k=eo((t-zs[i-1][0])/(zs[i][0]-zs[i-1][0]));return Math.exp(Math.log(zs[i-1][1])+(Math.log(zs[i][1])-Math.log(zs[i-1][1]))*k)}}return zs[zs.length-1][1]};
  return{d:p.d||6,sfx:[...(zs.length>1?[{t:zs[1][0]-.3,s:'riser'}]:[]),...B.map(b=>({t:b.at||0,s:b.dash?'pluma':'pop'}))],draw(t){
  const sc=px/au(t);const g=X.createRadialGradient(sun[0],sun[1],0,sun[0],sun[1],90);g.addColorStop(0,'rgba(255,230,140,1)');g.addColorStop(.25,'rgba(255,200,60,.8)');g.addColorStop(1,'rgba(255,170,0,0)');X.fillStyle=g;X.fillRect(sun[0]-90,sun[1]-90,180,180);circle(sun[0],sun[1],9,'#fff6d0');
  B.forEach(b=>{const f=pr(t,b.at||0,b.dur||1.1,x=>x);if(f<=0)return;const a=b.a*sc,e=b.e||0,bb=a*Math.sqrt(1-e*e),w=(b.w||0)*Math.PI/180,cx=sun[0]-Math.cos(w)*a*e,cy=sun[1]+Math.sin(w)*a*e*(p.tilt??.55);
    const pts=[];const N=180;for(let i=0;i<=N*f;i++){const th=Math.PI+(i/N)*Math.PI*2;const ex=a*Math.cos(th),ey=bb*Math.sin(th);pts.push([cx+ex*Math.cos(w)-ey*Math.sin(w), cy-(ex*Math.sin(w)+ey*Math.cos(w))*(p.tilt??.55)])}
    if(pts.length>1)line(pts,b.c||GR,b.lw||(b.hl?5:3),b.dash?[14,12]:null);
    const P=pts[pts.length-1];if(f>=1&&b.dot!==false){circle(P[0],P[1],b.r||9,b.c||WH)}
    const la=pr(t,(b.at||0)+(b.dur||1.1)*.8,.4);if(b.lab&&la>0){const Lp=b.lp||[P[0],P[1]-34];txt(b.lab,Lp[0],Lp[1],{f:b.hl?'A':'M',s:b.hl?56:34,w:700,c:b.c||WH,a:la,st:5})}});
  // regla
  const rv=p.ruler||null;if(rv){const L=rv*sc;if(L>40&&L<1500){line([[120,H-170],[120+L,H-170]],MU,4);txt(`${rv.toLocaleString('es-ES')} UA`,120+L/2,H-200,{s:26,c:MU})}}
  head(p,t);if(p.end)txt(p.end,W/2,H-150,{f:'A',s:86,c:R,a:pr(t,p.endAt||p.d-1.6,.4,eb),st:8})}}};
// --- línea de tiempo
T.linea=p=>{const E=p.ev||[];const n=E.length;const x0=170,x1=1750,y=520;const step=E.map((e,i)=>.5+i*((p.d||6)-1.6)/n);
  return{d:p.d||Math.max(5.5,1.2+n*.8),sfx:E.map((e,i)=>({t:step[i],s:e.hl?'sello':'pop'})),draw(t){head(p,t);
  line([[x0,y],[x1,y]],MU,6,null,pr(t,.1,step[n-1]+.3-.1,x=>x));
  E.forEach((e,i)=>{const x=n===1?W/2:x0+(x1-x0)*i/(n-1);const a=pr(t,step[i],.35,eb);if(a<=0)return;const up=i%2===0;const c=e.hl?R:Y;
    circle(x,y,15*a,c);line([[x,y],[x,y+(up?-60:60)]],c,3);
    txt(e.y,x,y+(up?-100:100),{f:'A',s:e.hl?70:60,c,a:cl(a),st:6});
    txtW(e.t,x,y+(up?-178:186),Math.min(300,(x1-x0)/(n-1)*1.8),{s:34,w:800,c:WH,a:cl(a)})})}}};
// --- gráfica que se dibuja
T.grafica=p=>{const P=p.pts||[];const lg=!!p.log;const ys=P.map(q=>q[1]);const ymin=p.ymin??(lg?Math.min(...ys)/2:0),ymax=p.ymax??(lg?Math.max(...ys)*2:Math.max(...ys)*1.15);
  const xs=p.cat?P.map((q,i)=>i):P.map(q=>q[0]);const xmin=Math.min(...xs),xmax=Math.max(...xs);const bx=[260,1700],by=[860,260];
  const fx=v=>bx[0]+(bx[1]-bx[0])*(v-xmin)/((xmax-xmin)||1), fy=v=>lg?by[0]+(by[1]-by[0])*(Math.log(v)-Math.log(ymin))/(Math.log(ymax)-Math.log(ymin)):by[0]+(by[1]-by[0])*(v-ymin)/(ymax-ymin);
  const D=p.d||6;return{d:D,sfx:P.map((q,i)=>({t:.6+i*(D-2.4)/P.length,s:'pop'})),draw(t){head(p,t);
  line([[bx[0],by[1]-20],[bx[0],by[0]],[bx[1]+20,by[0]]],MU,3);if(p.yl)txt(p.yl,bx[0]-20,by[1]-50,{s:26,c:MU,al:'left'});
  const k=pr(t,.6,D-2.2,x=>x);const pts=P.map((q,i)=>[fx(p.cat?i:q[0]),fy(q[1])]);line(pts,p.c||Y,8,null,k);
  P.forEach((q,i)=>{const ti=.6+i*(D-2.4)/P.length;const a=pr(t,ti,.3,eb);if(a<=0)return;const [x,y]=pts[i];circle(x,y,12*a,i===P.length-1?R:Y);
    txt(q[2]||String(q[1]),x+(i===0?40:0),y-44,{f:'A',s:44,c:i===P.length-1?R:WH,a:cl(a),st:5,al:i===0?'left':'center'});txt(String(q[0]),x,by[0]+44,{s:34,w:700,c:MU,a:cl(a)})});
  if(p.end)txt(p.end,W/2,by[0]+110,{f:'A',s:70,c:R,a:pr(t,D-1.4,.4,eb),st:8})}}};
// --- comparador de tamaños (bolas)
T.tamano=p=>{const I=p.items||[];const maxV=Math.max(...I.map(i=>i.v));const Hmax=p.h||560;const tot=I.reduce((s,i)=>s+i.v,0)*Hmax/maxV+(I.length-1)*60;const k0=tot>1700?1700/tot:1;const sc=Hmax*k0/maxV;
  let x=(W-(tot*k0))/2;const pos=I.map(i=>{const r=i.v*sc/2;const c=x+r;x+=2*r+60*k0;return{...i,r,c}});const base=p.base||800;
  return{d:p.d||5.5,sfx:pos.map((q,i)=>({t:.4+i*.7,s:'pop'})),draw(t){head(p,t);
  pos.forEach((q,i)=>{const a=pr(t,.4+i*.7,.45,eb);if(a<=0)return;const r=q.r*a;const g=X.createRadialGradient(q.c-r*.35,base-q.r-r*.35,r*.1,q.c,base-q.r,r);g.addColorStop(0,q.c1||'#e8e2d4');g.addColorStop(1,q.c2||'#4b4438');
    X.save();X.globalAlpha=q.dash?.55:1;circle(q.c,base-q.r,r,g);if(q.dash){X.setLineDash([12,10]);circle(q.c,base-q.r,r,null,Y,4)}X.restore();
    txt(q.n,q.c,base+44,{f:'A',s:46,c:q.hl?R:Y,a:cl(a),st:5});if(q.lab)txt(q.lab,q.c,base+92,{s:28,w:700,a:cl(a)})});
  if(p.ruler){const a=pr(t,.4+pos.length*.7,.5);const L=p.ruler.v*sc;const rx=p.ruler.x??(pos[pos.length-1].c-L/2);const ry=base+140;if(a>0){line([[rx,ry],[rx+L*a,ry]],R,10);txt(p.ruler.n,rx+L/2,ry+40,{s:30,w:800,c:R,a})}}}}};
// --- bifurcación
T.bifurcacion=p=>({d:p.d||5.5,sfx:[{t:.1,s:'pluma'},{t:1.0,s:'pluma'},{t:2.6,s:'sello'}],draw(t){head(p,t);
  const n=[640,540],A=[1180,330],Bp=[1180,760];txt(p.from||'',260,540,{f:'A',s:52,c:WH,a:pr(t,0,.4)});
  line([[420,540],n],WH,8,null,pr(t,.1,.7,x=>x));const lose=p.win==='a'?'b':'a';
  const br=(k,P,o)=>{const f=pr(t,1.0,.8,x=>x);line([n,[n[0]+120,P[1]],P],k===p.win?Y:GR,8,k===p.win?null:[16,14],f);const a=pr(t,1.6,.4);
    txt(o.t,P[0]+30,P[1]-(o.sub?22:0),{f:'A',s:66,c:k===p.win?Y:MU,a,al:'left',st:6});if(o.sub)txt(o.sub,P[0]+32,P[1]+40,{s:28,w:600,c:MU,a,al:'left'})};
  br('a',A,p.a||{});br('b',Bp,p.b||{});const LP=lose==='a'?A:Bp;stamp(p.stampT||'CASI',LP[0]+520,LP[1]-6,t-2.6,{s:58})}});
// --- proporción / cuántas (iconos o puntos)
T.proporcion=p=>{const n=p.n||100;const G=p.groups||[{k:p.k||1,c:p.hc||Y}];const ic=p.icon||(n>2000?'dot':'person');
  const cols=p.cols||(n>2000?Math.round(Math.sqrt(n*1.6)):n===100?10:Math.ceil(Math.sqrt(n*1.8)));const rows=Math.ceil(n/cols);
  const area=p.area||[n>2000?360:560,250,n>2000?1200:800,600];const cs=Math.min(area[2]/cols,area[3]/rows);const ox=area[0]+(area[2]-cs*cols)/2,oy=area[1]+(area[3]-cs*rows)/2;
  const tHL=p.hlAt??1.0;const tot=G.reduce((s,g)=>s+g.k,0);
  return{d:p.d||5.5,sfx:[{t:.2,s:'pop'},{t:tHL,s:n>2000?'impacto':'tick'},...(p.big?[{t:tHL+1.2,s:'impacto'}]:[])],draw(t){head(p,t);
  const a0=pr(t,.15,.6);const fillK=pr(t,tHL,p.fillDur||1.4,x=>x);
  if(ic==='dot'){X.save();X.globalAlpha=a0;X.fillStyle='rgba(244,238,226,.42)';const r=Math.max(1,cs*.42);for(let i=0;i<n;i++){const x=ox+(i%cols)*cs,y=oy+Math.floor(i/cols)*cs;X.fillRect(x,y,r,r)}X.restore()}
  const order=p.fromEnd?(i=>n-1-i):(i=>i);
  for(let i=0;i<n;i++){if(ic==='dot')break;const x=ox+(i%cols+.5)*cs,y=oy+(Math.floor(i/cols)+.5)*cs;icon(ic,x,y,cs*.9,`rgba(244,238,226,${.28*a0})`)}
  let idx=0;for(const g of G){for(let j=0;j<g.k;j++,idx++){const i=order(idx);const thr=tot>0?idx/tot:0;if(thr>fillK)continue;const x=ox+(i%cols+.5)*cs,y=oy+(Math.floor(i/cols)+.5)*cs;
    if(ic==='dot'){const pul=1+.35*Math.sin(t*6);circle(x,y,Math.max(5,cs*1.2),g.c);circle(x,y,40*pul*pr(t,tHL,.5,eb),null,g.c,5)}else icon(ic,x,y,cs*.9,g.c)}}
  if(p.big)txt(p.big,p.bx??(area[0]+area[2]+(W-area[0]-area[2])/2),p.by??(area[1]+area[3]/2-30),{f:'A',s:p.bs||130,c:p.bc||Y,sc:pr(t,tHL+1.2,.35,eb),st:8});
  G.forEach((g,i)=>{if(g.lab)txt(g.lab,p.lx??(area[0]+area[2]+(W-area[0]-area[2])/2),(p.ly??(area[1]+area[3]/2+70))+i*54,{s:34,w:800,c:g.c,a:pr(t,tHL+1.0+i*.3,.4)})});
  if(p.sub)txtW(p.sub,W/2,area[1]+area[3]+70,1500,{s:36,w:700,a:pr(t,tHL+1.5,.5)})}}};
T.cuantas=T.proporcion;
// --- reparto (barra de 100)
T.reparto=p=>{const P=p.parts||[];return{d:p.d||5,sfx:P.map((q,i)=>({t:.5+i*1.1,s:i?'papel':'moneda'})),draw(t){head(p,t);const x0=210,x1=1710,y=470,h=150;let acc=0;const tot=P.reduce((s,q)=>s+q.v,0);
  X.fillStyle='rgba(244,238,226,.12)';X.fillRect(x0,y,x1-x0,h);
  P.forEach((q,i)=>{const f=pr(t,.5+i*1.1,.9);const w=(x1-x0)*q.v/tot;const xs=x0+(x1-x0)*acc/tot;acc+=q.v;if(f<=0)return;X.fillStyle=q.c;X.fillRect(xs,y,w*f,h);
    txt(q.big||(q.v+'%'),xs+w/2,y+h/2,{f:'A',s:96,c:'#111',sh:0,a:pr(t,.9+i*1.1,.3)});txtW(q.lab,xs+w/2,y+h+70,Math.max(260,w-30),{s:32,w:800,c:q.c,a:pr(t,1.0+i*1.1,.4)})});
  if(p.top)txt(p.top,W/2,y-70,{f:'A',s:58,c:WH,a:pr(t,.2,.4)})}}};
T.deposito=T.reparto;
// --- mapa
let GEO=null;function geo(){if(GEO)return GEO;const w=window.WORLD50;GEO=topojson.feature(w,w.objects.countries).features;return GEO}
T.mapa=p=>{const pins=p.pins||[];let v=p.view;if(!v){const lo=pins.map(q=>q.lon),la=pins.map(q=>q.lat);const pad=p.pad||4;v=[Math.min(...lo)-pad,Math.min(...la)-pad,Math.max(...lo)+pad,Math.max(...la)+pad]}
  const my=la=>Math.log(Math.tan(Math.PI/4+la*Math.PI/360));const k=Math.min(1640/(v[2]-v[0]),860/((my(v[3])-my(v[1]))*180/Math.PI));const cxl=(v[0]+v[2])/2,cyl=(my(v[1])+my(v[3]))/2;
  const PJ=(lo,la)=>[W/2+(lo-cxl)*k,560-(my(la)-cyl)*180/Math.PI*k];
  return{d:p.d||5.5,sfx:[{t:.2,s:'riser'},...pins.map((q,i)=>({t:q.at??(1.0+i*.7),s:'pop'}))],draw(t){
  X.fillStyle='rgba(6,18,30,.55)';X.fillRect(0,0,W,H);const F=geo();X.save();X.lineJoin='round';
  for(const f of F){const nm=f.properties&&f.properties.name;const hl=(p.hl||[]).includes(nm);const dim=(p.dim||[]).includes(nm);const polys=f.geometry?(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates):[];
    X.beginPath();for(const poly of polys)for(const ring of poly){let ok=false;for(const c of ring){if(c[0]>v[0]-25&&c[0]<v[2]+25&&c[1]>v[1]-20&&c[1]<v[3]+20){ok=true;break}}if(!ok)continue;
      let prev=null;ring.forEach((c,j)=>{const q=PJ(c[0],c[1]);if(j&&prev!=null&&Math.abs(c[0]-prev)<180)X.lineTo(q[0],q[1]);else X.moveTo(q[0],q[1]);prev=c[0]});X.closePath()}
    X.fillStyle=hl?'rgba(255,212,0,.30)':dim?'rgba(30,26,22,.9)':'rgba(70,63,51,.95)';X.fill('evenodd');X.strokeStyle=hl?Y:'rgba(154,143,118,.9)';X.lineWidth=hl?3:1.4;X.stroke()}
  X.restore();
  if(p.route){const pts=p.route.map(q=>PJ(q[0],q[1]));line(pts,Y,6,[2,14],pr(t,1.0,1.6,x=>x))}
  pins.forEach((q,i)=>{const ti=q.at??(1.0+i*.7);const a=pr(t,ti,.35,eb);if(a<=0)return;const [x,y]=PJ(q.lon,q.lat);const c=q.c||R;const pul=(t-ti)%1.4/1.4;
    circle(x,y,18+60*pul,null,`rgba(255,42,42,${.7*(1-pul)})`,4);circle(x,y,14*a,c,'#fff',3);
    const lx=x+(q.dx??30),ly=y+(q.dy??-40);txt(q.n,lx,ly,{f:'A',s:q.s||52,c:WH,a:cl(a),al:q.al||'left',st:6});if(q.lab)txt(q.lab,lx,ly+50,{s:30,w:800,c:Y,a:cl(a),al:q.al||'left',st:5})});
  head(p,t);if(p.end)txt(p.end,p.endX??W/2,p.endY??(H-170),{f:'A',s:72,c:Y,a:pr(t,p.endAt||(p.d||5.5)-1.5,.4,eb),st:8})}}};
// --- barras horizontales (y carrera «tope»)
T.barras=p=>{const I=p.items||[];const max=p.max||Math.max(...I.map(i=>i.v2||i.v));const n=I.length;const rowH=Math.min(110,620/n);const y0=250+(620-rowH*n)/2;const x0=p.x0||560,x1=1700;
  return{d:p.d||Math.max(5,1.5+n*.6),sfx:I.map((q,i)=>({t:.5+i*.45,s:'pop'})),draw(t){head(p,t);
  I.forEach((q,i)=>{const y=y0+i*rowH+rowH/2;const f=pr(t,.5+i*.45,.9);const c=q.c||(q.hl?R:Y);txt(q.n,x0-24,y,{s:Math.min(38,rowH*.42),w:800,al:'right',a:pr(t,.3+i*.45,.4)});
    const w=(x1-x0)*q.v/max*f;X.fillStyle=c;X.globalAlpha=q.cand?.55:1;X.fillRect(x0,y-rowH*.3,Math.max(2,w),rowH*.6);X.globalAlpha=1;
    if(q.v2){const w2=(x1-x0)*q.v2/max*f;X.save();X.globalAlpha=.45;line([[x0+w+6,y],[x0+w2,y]],c,rowH*.6,[6,14]);X.restore()}
    txt(q.lab||q.v.toLocaleString('es-ES'),x0+((q.v2||q.v)/max)*(x1-x0)*f+18,y,{f:'A',s:Math.min(48,rowH*.5),c:WH,al:'left',a:pr(t,.9+i*.45,.3),st:5})});
  if(p.note)txt(p.note,W/2,y0+n*rowH+50,{s:28,w:600,c:MU,a:pr(t,1.5,.5)})}}};
T.carrera=T.barras;
// --- pantalla partida
T.partida=p=>({d:p.d||5,sfx:[{t:.2,s:'papel'},{t:1.2,s:'impacto'}],draw(t){const a=p.a||{},b=p.b||{};
  X.fillStyle=`rgba(120,70,20,${.28*pr(t,.1,.4)})`;X.fillRect(0,0,W/2,H);X.fillStyle=`rgba(10,40,90,${.32*pr(t,.1,.4)})`;X.fillRect(W/2,0,W/2,H);
  line([[W/2,120],[W/2,940]],WH,5,null,pr(t,0,.5));
  txt(a.h||'',W/4,330,{f:'A',s:110,c:a.c||Y,a:pr(t,.2,.4),sc:1+(1-pr(t,.2,.4))*.3});txtW(a.t||'',W/4,560,740,{s:46,w:800,a:pr(t,.5,.5)});
  txt(b.h||'',W*.75,330,{f:'A',s:110,c:b.c||R,a:pr(t,1.2,.4),sc:1+(1-pr(t,1.2,.4))*.3});txtW(b.t||'',W*.75,560,740,{s:46,w:800,a:pr(t,1.5,.5)});head(p,t)}});
// --- lista de casis
T.lista=p=>{const I=p.items||[];const upF=p.upto??I.length;const n=I.length;const rowH=Math.min(92,640/n);const y0=220+(660-rowH*n)/2;
  return{d:p.d||4,sfx:p.seq?I.map((s,i)=>({t:.35+i*.5,s:'tick'})):[{t:.6,s:'tick'}],draw(t){txt(p.title||'CASIS',W/2,120,{f:'A',s:72,c:Y,a:pr(t,0,.3)});
  const up=p.seq?Math.min(upF,Math.floor(Math.max(0,t-.3)/.5)+1):upF;const cur=up-1;
  I.forEach((s,i)=>{const y=y0+i*rowH+rowH/2;const on=i<up;const isCur=i===cur;const tc=p.seq?.3+cur*.5:.4;const a=isCur?pr(t,tc,.4):1;const x=380;
    X.save();X.globalAlpha=on?1:.32;X.strokeStyle=on?Y:WH;X.lineWidth=4;X.strokeRect(x-22,y-22,44,44);X.restore();
    if(on){const k=isCur?pr(t,tc+.15,.3):1;line([[x-14,y],[x-3,y+12],[x+18,y-14]].slice(0,k>0?3:0),R,8,null,k)}
    txt(s,x+50,y,{s:Math.min(40,rowH*.44),w:800,al:'left',c:isCur?Y:WH,a:on?(isCur?.4+.6*a:.9):.32})})}}};

// ============ API ============
window.TYPES=Object.keys(T);
window.setJob=async function(type,p,bg){p=p||{};const f=T[type];if(!f)throw new Error('tipo desconocido: '+type);job=f(p);job.p=p;
  BG=null;if(bg){BG=await new Promise(r=>{const im=new Image();im.onload=()=>r(im);im.onerror=()=>r(null);im.src=bg})}
  await document.fonts.load('80px Anton');await document.fonts.load('800 40px Mont');if(p.d)job.d=p.d;return job.d};
window.frame=function(t){X.setTransform(1,0,0,1,0,0);X.clearRect(0,0,W,H);drawBG({sharp:job.sharp});
  if(!job.full)X.setTransform(.9,0,0,.9,96,0); // 90 % y pegado arriba: deja libre la franja de subtítulos
  job.draw(t);X.setTransform(1,0,0,1,0,0)};
window.sfxOf=()=>job.sfx||[];
})();
