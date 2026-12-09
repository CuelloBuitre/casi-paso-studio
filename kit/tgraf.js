// node tgraf.js specs.json outdir [bg.png]  -> fotogramas al 55 % y al final + hoja.jpg
let PW;try{PW=require('playwright-core')}catch(e){PW=require('playwright')}const {chromium}=PW;const fs=require('fs'),path=require('path'),{execSync}=require('child_process');
(async()=>{const [spec,out,bg]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});const S=JSON.parse(fs.readFileSync(spec));
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--allow-file-access-from-files']});
const pg=await b.newPage({viewport:{width:1920,height:1080}});await pg.goto('file://'+path.resolve(__dirname,'graf.html'));
const bgu=bg?'data:image/png;base64,'+fs.readFileSync(bg).toString('base64'):null;let k=0;const files=[];
for(const j of S){const im=j.bg||(j.img&&process.env.IMGDIR?path.join(process.env.IMGDIR,j.img+'.png'):null);const u=im&&fs.existsSync(im)?'data:image/png;base64,'+fs.readFileSync(im).toString('base64'):bgu;
 const d=await pg.evaluate(([t,p,u])=>window.setJob(t,p,u),[j.type,j.p,u]);
 for(const f of (j.at||[.55,0.97])){await pg.evaluate(t=>window.frame(t),d*f);const fn=path.join(out,`${String(k).padStart(2,'0')}_${j.img||j.type}_${Math.round(f*100)}.png`);
  await (await pg.$('#c')).screenshot({path:fn});files.push(fn)}k++}
await b.close();execSync(`montage ${files.map(f=>`'${f}'`).join(' ')} -tile 4x -geometry 480x270+4+4 -background '#222' ${out}/hoja.jpg`);console.log('ok',files.length)})().catch(e=>{console.error(e);process.exit(1)});
