import {spawnSync} from 'node:child_process';
export function parseSrt(text){
  const seconds=s=>s.replace(',','.').split(':').reduce((n,x)=>60*n+Number(x),0);
  return text.trim().split(/\r?\n\s*\r?\n/).map(block=>{
    const m=block.match(/(\d+:\d\d:\d\d[.,]\d+)\s+-->\s+(\d+:\d\d:\d\d[.,]\d+)[^\n]*\n([\s\S]+)/);
    if(!m||seconds(m[2])<=seconds(m[1]))throw Error('Expected timed SRT captions');
    return {start:seconds(m[1]),end:seconds(m[2]),text:m[3].trim()};
  });
}
export function srt(cues){
  const stamp=n=>new Date(Math.round(n*1000)).toISOString().slice(11,23).replace('.',',');
  return cues.map(({start,end,text},i)=>[i+1,stamp(start)+' --> '+stamp(end),text].join('\n')).join('\n\n');
}
export async function transcribe(file,exe='ffmpeg',language){
  console.log('Preparing local Whisper captions');
  const pcm=spawnSync(exe,['-v','error','-protocol_whitelist','file,pipe','-i',file,'-ac','1','-ar','16000','-f','f32le','pipe:1'],{maxBuffer:128e6});
  if(pcm.status!==0)throw Error('Caption audio decoding failed. Check FFmpeg and the recording.');
  const {pipeline,env}=await import('@huggingface/transformers');
  env.cacheDir='output/models';
  const load=()=>pipeline('automatic-speech-recognition','Xenova/whisper-base',{dtype:'q8',device:'cpu'});
  const infer=await load().catch(async err=>{
    if(!String(err).includes('Load model'))throw err;
    await new Promise(r=>setTimeout(r,1300));
    return load();
  });
  const data=new Float32Array(pcm.stdout.buffer,pcm.stdout.byteOffset,pcm.stdout.length/4);
  const result=await infer(data,{chunk_length_s:28,stride_length_s:4,return_timestamps:true,task:'transcribe',...(language?{language}:{})});
  await infer.dispose();
  const cues=[];
  for(const chunk of result.chunks){
    const [start,to]=chunk.timestamp,end=to??data.length/16000;
    const words=chunk.text.trim().split(/\s+/);
    const n=Math.ceil(words.length/6);
    for(let i=0;i<n;i++){
      const text=words.slice(Math.round(i*words.length/n),Math.round((i+1)*words.length/n)).join(' ');
      if(text&&end>start)cues.push({text,start:start+i*(end-start)/n,end:start+(i+1)*(end-start)/n});
    }
  }
  if(!cues.length)throw Error('No speech detected. Try an SRT file.');
  return cues;
}
