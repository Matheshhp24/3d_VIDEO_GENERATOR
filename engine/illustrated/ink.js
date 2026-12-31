export const ink='#282038', cream='#fff5da', sun='#ffc64f', green='#127972';
export const {sin,cos,PI}=Math;
export const palette=['#187975','#ef6545','#8364bc','#f5a92f','#3755a2','#ba4264','#4999ac','#cc6842'];
export const rnd=i=>Math.abs(sin(i*457.42+81)*2356)%1;
export function pen(g){
  function paint(c,w,b){
    if(c){g.fillStyle=c;g.fill()}
    if(w){g.lineWidth=w;g.strokeStyle=b||ink;g.stroke()}
  }
  function box(x,y,w,h,r,c,l,b){g.beginPath();g.roundRect(x,y,w,h,r);paint(c,l,b)}
  function oval(x,y,w,h,c,l,b,a=0){g.beginPath();g.ellipse(x,y,w,h,a,0,2*PI);paint(c,l,b)}
  function path(d,c,l,b){const p=new Path2D(d);if(c){g.fillStyle=c;g.fill(p)}if(l){g.lineWidth=l;g.strokeStyle=b||ink;g.stroke(p)}}
  function line(c,w,...p){g.beginPath();g.moveTo(...p.slice(0,2));for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);paint(null,w,c)}
  function text(s,x,y,size,c=ink,max=500){g.textAlign='center';g.textBaseline='middle';g.font='900 '+size+'px "Segoe UI", Arial';g.fillStyle=c;g.fillText(s,x,y,max)}
  function at(x,y,k,rot,fn){g.save();g.translate(x,y);g.scale(k,k);g.rotate(rot);fn();g.restore()}
  function fade(y,h,a,b){const f=g.createLinearGradient(0,y,0,y+h);f.addColorStop(0,a);f.addColorStop(1,b);return f}
  return {g,box,oval,path,line,text,at,fade};
}
