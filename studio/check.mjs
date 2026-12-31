import fs from 'node:fs';
import {openBrowser} from '../render.mjs';
const browser=await openBrowser('http://127.0.0.1:'+(process.env.PORT||4173));
const wait=()=>new Promise(r=>setTimeout(r,500));
try{
  await wait();
  await browser.evaluate("document.querySelector('#example').click()");
  await wait();
  console.log(await browser.evaluate("document.querySelector('#script').files[0].name"));
  fs.mkdirSync('output',{recursive:true});
  fs.writeFileSync('output/studio-page.jpg',Buffer.from(await browser.capture(),'base64'));
  await browser.evaluate("document.querySelector('select').value='preview';document.querySelector('#go').click()");
  for(let i=0;i<150;i++){
    await wait();
    if(await browser.evaluate("!document.querySelector('#go').disabled"))break;
  }
  console.log(await browser.evaluate("document.querySelector('#status').innerText"));
  if(!await browser.evaluate("document.querySelector('video').videoWidth===540||!document.querySelector('#links').hidden"))throw Error('No output link');
}finally{await browser.close()}
