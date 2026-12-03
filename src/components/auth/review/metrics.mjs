import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {launch} from './cdp.mjs';
const b=await launch({name:'metrics'});const dir=new URL('./.qa/',import.meta.url);const out=new URL('../../../../docs/auth-scene-match/',import.meta.url);await mkdir(out,{recursive:true});
const rows=[];
try{for(const [w,h] of [[1440,900],[1920,1080],[1366,768],[768,1024],[375,812]]){
 const size=`${w}x${h}`;
 const images=await Promise.all(['prototype-scene','console-scene','prototype','console'].map(async k=>'data:image/png;base64,'+(await readFile(new URL(`${k}-${size}.png`,dir))).toString('base64')));
 const plate=JSON.parse(await readFile(new URL(`prototype-${size}.json`,dir)));
 const result=await b.evaluate(`(${async function(images,w,h,p){
  const decoded=await Promise.all(images.map(src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=src;})));
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});
  const pixels=decoded.slice(0,2).map(i=>{ctx.clearRect(0,0,w,h);ctx.drawImage(i,0,0);return ctx.getImageData(0,0,w,h).data;});
  let error=0,n=0,ssim=0,blocks=0;
  for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){
   if(x+8>p.x-10&&x<p.x+p.width+10&&y+8>p.y-10&&y<p.y+p.height+10)continue;
   let a=[],b=[];
   for(let yy=y;yy<Math.min(h,y+8);yy++)for(let xx=x;xx<Math.min(w,x+8);xx++){
    const j=(yy*w+xx)*4;for(let k=0;k<3;k++){error+=Math.abs(pixels[0][j+k]-pixels[1][j+k]);n++;}
    a.push(.2126*pixels[0][j]+.7152*pixels[0][j+1]+.0722*pixels[0][j+2]);b.push(.2126*pixels[1][j]+.7152*pixels[1][j+1]+.0722*pixels[1][j+2]);
   }
   const len=a.length,ma=a.reduce((s,v)=>s+v,0)/len,mb=b.reduce((s,v)=>s+v,0)/len;
   let va=0,vb=0,cov=0;for(let j=0;j<len;j++){va+=(a[j]-ma)**2;vb+=(b[j]-mb)**2;cov+=(a[j]-ma)*(b[j]-mb);}
   va/=len;vb/=len;cov/=len;ssim+=((2*ma*mb+6.5025)*(2*cov+58.5225))/((ma*ma+mb*mb+6.5025)*(va+vb+58.5225));blocks++;
  }
  // Review contact sheets: source left, console right; preserve aspect and label.
  const scale=Math.min(1,640/w,700/h);c.width=Math.round(w*scale)*2;c.height=Math.round(h*scale)+28;
  ctx.fillStyle='#05070b';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#efe6d2';ctx.font='14px sans-serif';ctx.fillText('APPROVED PROTOTYPE',12,19);ctx.fillText('CONSOLE',c.width/2+12,19);
  ctx.drawImage(decoded[2],0,28,c.width/2,c.height-28);ctx.drawImage(decoded[3],c.width/2,28,c.width/2,c.height-28);
  // Quantize the review sheet only. Metrics always use full-resolution RGB.
  const d=ctx.getImageData(0,0,c.width,c.height);for(let i=0;i<d.data.length;i+=4)for(let k=0;k<3;k++)d.data[i+k]=Math.round(d.data[i+k]/8)*8;ctx.putImageData(d,0,0);
  return {mae:error/n,ssim:ssim/blocks,png:c.toDataURL('image/png').split(',')[1]};
 }.toString()})(${JSON.stringify(images)},${w},${h},${JSON.stringify(plate.plate)})`);
 await writeFile(new URL(`${size}.png`,out),Buffer.from(result.png,'base64'));
 rows.push({size,mae:result.mae,ssim:result.ssim,bytes:(await stat(new URL(`${size}.png`,out))).size});console.log(rows.at(-1));
}
await writeFile(new URL('metrics.json',out),JSON.stringify({method:'Full-resolution raw WebGL scene RGB MAE (0–255) and mean 8x8 luminance SSIM; prototype plate bounds +10px excluded. Contact sheets downsampled to max 640px / 700px high per side and 5-bit RGB for size only.',renderer:'ANGLE Intel Iris Xe D3D11, headless Chrome, deviceScaleFactor=1',rows},null,2));
}finally{b.close();}
