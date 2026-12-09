// node rgraf.js grafjobs.json clipsdir  -> clips/NNN.mp4 de cada gráfico + clipsdir/../sfx_graf.json
let PW;try{PW=require('playwright-core')}catch(e){PW=require('playwright')}const {chromium}=PW;const fs=require('fs'),path=require('path'),{spawn}=require('child_process');
(async()=>{const [jf,out]=process.argv.slice(2);const J=JSON.parse(fs.readFileSync(jf));const FPS=24;const sfx=[];
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--allow-file-access-from-files']});
const pg=await b.newPage({viewport:{width:1920,height:1080}});await pg.goto('file://'+path.resolve(__dirname,'graf.html'));const cv=await pg.$('#c');
for(const j of J){const fn=path.join(out,String(j.i).padStart(3,'0')+'.mp4');const bg=fs.existsSync(j.src)?'data:image/png;base64,'+fs.readFileSync(j.src).toString('base64'):null;
 const p=Object.assign({},j.p,{d:j.d});await pg.evaluate(([t,p,u])=>window.setJob(t,p,u),[j.type,p,bg]);
 for(const s of await pg.evaluate(()=>window.sfxOf()))if(s.t<j.d)sfx.push({t:+(j.t0+s.t).toFixed(3),s:s.s});
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p',fn]);
 const n=Math.round(j.d*FPS);for(let f=0;f<n;f++){await pg.evaluate(t=>window.frame(t),f/FPS);const buf=await cv.screenshot({type:'jpeg',quality:93});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r))}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('graf',j.i,j.type)}
fs.writeFileSync(path.join(out,'..','sfx_graf.json'),JSON.stringify(sfx));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
