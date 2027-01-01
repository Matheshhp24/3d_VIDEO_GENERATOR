import http from 'node:http';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {parseUpload} from './upload.mjs';
import {names,artwork} from './art.mjs';
import {locations,jobs} from '../engine/illustrated/catalog.js';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const port=Number(process.env.PORT||4173), host='127.0.0.1:'+port;
const tasks=new Map();
let busy=false;
const sample='stories/postcard.js';
const out='output/studio';
fs.mkdirSync(out,{recursive:true});
const catalog={jobs:Object.keys(jobs),places:Object.keys(locations),names};
async function startRender(req){
  const len=Number(req.headers['content-length']);
  if(!len||len>100*1024*1024)throw Error('Select files totalling under 100 MB.');
  const form=await new Request('http://'+host,{method:'POST',headers:req.headers,body:req,duplex:'half'}).formData();
  const script=form.get('story'),voice=form.get('voice'),sub=form.get('srt');
  if(script?.size>2e6||sub?.size>1e6)throw Error('Maximum script 2 MB and subtitles 1 MB.');
  if(!script?.size&&!form.has('sample'))throw Error('Select a story file.');
  const story=parseUpload(script?.size?await script.text():fs.readFileSync(sample,'utf8'));
  const quality=form.get('quality')||'standard', cast=form.get('cast')||'random',lang=form.get('lang')||'en';
  if(!['preview','standard','ultra'].includes(quality)||!/^[a-z0-9_]{1,40}$/i.test(cast)||!/^[a-z]{2}$/.test(lang))throw Error('Check quality, cast or language.');
  if(form.has('auto')&&!voice?.size&&!sub?.size)throw Error('Upload narration to transcribe it.');
  const custom=Object.create(null);
  for(const image of form.getAll('art')){
    if(!image.size)continue;
    const key=path.parse(image.name).name.toLowerCase().replace(/[^a-z0-9]/g,'');
    if(!key||image.size>5e6||custom[key])throw Error('Use unique PNG prop names, up to 5 MB each.');
    const data=Buffer.from(await image.arrayBuffer());
    if(data.length<33||data.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||Math.max(data.readUInt32BE(16),data.readUInt32BE(20))>4096)throw Error('Use PNG files up to 4096 pixels per side.');
    custom[key]='data:image/png;base64,'+data.toString('base64');
  }
  const art=artwork(story,custom);
  const used=new Set(story.scenes.flatMap(scene=>(scene.props||[]).map(p=>p.prop)));
  const missing=[...new Set((story.props||[]).filter(p=>used.has(p.id)&&!art[p.type]&&p.type!=='table').map(p=>p.type))];
  if(missing.length&&!form.has('allowLabels'))throw Error('Missing artwork. Attach '+missing.map(x=>x+'.png').join(', ')+' or enable text labels.');
  const id=randomUUID(),dir=path.join(out,id),dest=path.join(dir,'film.mp4');
  fs.mkdirSync(dir);
  const file=path.join(dir,'story.js');
  fs.writeFileSync(file,'export default '+JSON.stringify(story));
  const args=['render.mjs','--style','2d','--quality',quality,'--cast',cast,'--script',file,'--output',dest];
  if(voice?.size){
    const ext=path.extname(voice.name).toLowerCase();
    if(!['.wav','.mp3','.m4a'].includes(ext))throw Error('Use WAV, MP3 or M4A narration.');
    const audio=path.join(dir,'voice'+ext);
    fs.writeFileSync(audio,Buffer.from(await voice.arrayBuffer()));
    args.push('--voice',audio);
  }
  if(sub?.size){
    const cap=path.join(dir,'captions.srt');
    fs.writeFileSync(cap,await sub.text());
    args.push('--captions',cap);
  }else if(form.has('auto'))args.push('--captions','auto','--language',lang);
  const artFile=path.resolve(dir,'art.json');
  fs.writeFileSync(artFile,JSON.stringify(custom));
  const job={id,status:'Preparing scenes',progress:2,missing};
  tasks.set(id,job);
  const child=spawn(process.execPath,args,{windowsHide:true,env:{...process.env,FLIPBOOK_ART:artFile}});
  let error='';
  child.stdout.on('data',chunk=>{
    const text=String(chunk),m=text.match(/frame (\d+)\/(\d+)/);
    if(text.includes('Whisper'))job.status='Transcribing locally. The first run downloads Whisper.';
    if(text.includes('assets loaded'))job.status='Drawing animation';
    if(m){job.progress=8+Math.round(88*m[1]/m[2]);job.status='Rendering frame '+m[1]+' of '+m[2]}
  });
  child.stderr.on('data',chunk=>error=(error+chunk).slice(-1800));
  child.on('error',e=>error=e.message);
  child.on('close',code=>{
    busy=false;
    if(code!==0){job.error=error||'Render failed';return}
    job.done=true;job.status='Ready to play';job.progress=100;
    job.captions=fs.existsSync(dest+'.srt');
    job.seed=JSON.parse(fs.readFileSync(dest+'.cast.json')).seed;
  });
  return job;
}
http.createServer(async(req,res)=>{
  function json(code,obj){res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))}
  if(req.headers.host!==host)return json(403,{error:'Use http://'+host});
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'");
  if(req.method==='POST'&&req.url==='/render'){
    if(req.headers.origin!=='http://'+host)return json(403,{error:'Open Studio locally'});
    if(busy)return json(409,{error:'A render is already running. Try again when it finishes.'});
    busy=true;
    try{return json(202,await startRender(req))}catch(e){busy=false;return json(400,{error:e.message})}
  }
  if(req.url==='/VIDEO_PROMPT.md')res.setHeader('Content-Disposition','attachment; filename="VIDEO_PROMPT.md"');
  const files=new Map([
    ['/VIDEO_PROMPT.md',['VIDEO_PROMPT.md','text/markdown; charset=utf-8']],
    ['/',['studio/index.html','text/html; charset=utf-8']],['/app.js',['studio/app.js','text/javascript']],['/sample.js',[sample,'text/plain']],['/poster.jpg',['studio/poster.jpg','image/jpeg']]]);
  if(req.url==='/catalog')return json(200,catalog);
  let item=files.get(req.url);
  const [,id,ext]=req.url.match(/^\/job\/([a-f0-9-]+)(?:\/(mp4|srt|cast))?$/)||[];
  if(tasks.has(id)){
    if(!ext)return json(200,tasks.get(id));
    if(tasks.get(id).done)item=[path.join(out,id,'film.mp4'+({mp4:'',srt:'.srt',cast:'.cast.json'})[ext]),ext==='mp4'?'video/mp4':'text/plain'];
  }
  if(!item||!fs.existsSync(item[0]))return json(404,{error:'Missing file'});
  const [file,mime]=item, size=fs.statSync(file).size;
  const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  const start=Number(range?.[1]||0),end=Math.min(size-1,Number(range?.[2]||size-1));
  if(start>end){res.writeHead(416);return res.end()}
  if(range)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
  res.writeHead(range?206:200,{'Content-Type':mime,'Content-Length':end-start+1,'Accept-Ranges':'bytes'});
  fs.createReadStream(file,{start,end}).pipe(res);
}).listen(port,'127.0.0.1',()=>console.log('Studio running at http://'+host));
