const $=s=>document.getElementById(s);
const mode=$('mode'),form=$('form'),statusLine=$('status');
mode.onchange=()=>{
  $('auto').hidden=mode.value!=='auto';
  $('sub').hidden=mode.value!=='srt';
  form.elements.srt.required=!$('sub').hidden;
  form.elements.voice.required=!$('auto').hidden;
};
$('example').onclick=async()=>{
  const transfer=new DataTransfer();
  transfer.items.add(new File([await (await fetch('/sample.js')).blob()],'postcard.js'));
  $('script').files=transfer.files;
  statusLine.textContent='Postcards loaded · 12 seconds';
};
$('library').onclick=async()=>{
  const data=await (await fetch('/catalog')).json();
  $('search').oninput=()=>{
    const q=$('search').value.toLowerCase();
    $('results').replaceChildren();
    for(const [title,list] of [['Roles',data.jobs],['Places',data.places],['Objects',data.names]]){
      const found=list.filter(n=>n.includes(q));
      const h=document.createElement('strong');
      h.textContent=title+' ('+found.length+')';
      const body=document.createElement('p');
      body.textContent=found.join(' · ');
      $('results').append(h,body);
    }
  };
  $('search').oninput();
  document.querySelector('dialog').showModal();
};
$('close').onclick=()=>document.querySelector('dialog').close();
form.onsubmit=async e=>{
  e.preventDefault();
  const body=new FormData(form);
  if(mode.value==='auto')body.set('auto','1');
  if(mode.value!=='srt')body.delete('srt');
  $('go').disabled=true;
  $('links').hidden=true;
  $('progress').hidden=false;
  $('progress').value=0;
  statusLine.textContent='Preparing your story…';
  try{
    let job=await (await fetch('/render',{method:'POST',body})).json();
    const url='/job/'+job.id;
    while(!job.done&&!job.error){
      statusLine.textContent=job.status;
      $('progress').value=job.progress;
      await new Promise(r=>setTimeout(r,950));
      job=await (await fetch(url)).json();
    }
    if(job.error)throw Error(job.error);
    $('video').controls=true;
    $('video').src=$('save').href=url+'/mp4';
    $('captions').hidden=!job.captions;
    $('captions').href=url+'/srt';
    $('cast').href=url+'/cast';
    $('links').hidden=false;
    statusLine.textContent='Ready · Cast '+job.seed+(job.missing.length?' · Label fallback for '+job.missing.join(', '):'');
  }catch(error){statusLine.textContent=error.message}
  finally{$('go').disabled=false;$('progress').hidden=true}
};