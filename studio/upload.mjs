import JSON5 from 'json5';
export function parseUpload(source){
  // Never import an uploaded module. Only the literal data form is accepted.
  const data=JSON5.parse(source.replace(/^\s*export\s+default\s+/m,'').trim().replace(/;$/,''));
  if(!data||!Array.isArray(data.scenes)||data.scenes.length>500||!(data.duration>0&&data.duration<=600))throw Error('Provide a story object with scenes and a duration of up to 600 seconds.');
  JSON.stringify(data,(k,v)=>{
    if(['__proto__','prototype','constructor'].includes(k)||typeof v==='number'&&!Number.isFinite(v))throw Error('Invalid data field');
    return v;
  });
  return data;
}
