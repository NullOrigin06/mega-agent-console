import {readFile,writeFile,mkdir,unlink} from 'node:fs/promises';
import {launch} from './cdp.mjs';
const raw=new URL('./.qa/lock/',import.meta.url),out=new URL('../../../../docs/lock-match/',import.meta.url);
const approved='C:/Users/PARTH/source/repos/mega-auth-prototype/mockups/';
await mkdir(out,{recursive:true});const captures=JSON.parse(await readFile(new URL('captures.json',raw)));const b=await launch({name:'lock-metrics'}),rows=[];
try{for(const c of captures){
 const size=`${c.width}x${c.height}`,ref=approved+(c.width===1440?'desktop-1440x900':size)+'/'+c.state+'.png';
 const images=await Promise.all([ref,new URL(c.file,raw)].map(async p=>'data:image/png;base64,'+(await readFile(p)).toString('base64')));
 const result=await b.evaluate(`(${async function(images,w,h,plate){
  const decoded=await Promise.all(images.map(src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=src;})));
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const pix=decoded.map(i=>{ctx.drawImage(i,0,0);return ctx.getImageData(0,0,w,h).data;});let error=0,n=0,ssim=0,blocks=0;const tiles=[];
  const regions={plate:{error:0,n:0},outsidePlate:{error:0,n:0}};
  for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){let a=[],b=[],e=0;
   for(let yy=y;yy<Math.min(h,y+8);yy++)for(let xx=x;xx<Math.min(w,x+8);xx++){
    const j=(yy*w+xx)*4;const r=plate&&xx>=plate.x&&xx<plate.x+plate.width&&yy>=plate.y&&yy<plate.y+plate.height?regions.plate:regions.outsidePlate;
    for(let k=0;k<3;k++){const d=Math.abs(pix[0][j+k]-pix[1][j+k]);error+=d;e+=d;n++;r.error+=d;r.n++;}
    a.push(.2126*pix[0][j]+.7152*pix[0][j+1]+.0722*pix[0][j+2]);b.push(.2126*pix[1][j]+.7152*pix[1][j+1]+.0722*pix[1][j+2]);
   }
   const len=a.length,ma=a.reduce((s,v)=>s+v,0)/len,mb=b.reduce((s,v)=>s+v,0)/len;let va=0,vb=0,cov=0;
   for(let j=0;j<len;j++){va+=(a[j]-ma)**2;vb+=(b[j]-mb)**2;cov+=(a[j]-ma)*(b[j]-mb);}va/=len;vb/=len;cov/=len;
   ssim+=((2*ma*mb+6.5025)*(2*cov+58.5225))/((ma*ma+mb*mb+6.5025)*(va+vb+58.5225));blocks++;
   if(e/len/3>5)tiles.push({x,y,width:Math.min(8,w-x),height:Math.min(8,h-y),mae:e/len/3});
  }
  const mae=error/n;let png=null;
  const scale=Math.min(1,640/w,700/h);canvas.width=Math.round(w*scale)*2;canvas.height=Math.round(h*scale)+28;
  ctx.fillStyle='#05070b';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#efe6d2';ctx.font='14px sans-serif';ctx.fillText('APPROVED MOCKUP',12,19);ctx.fillText('CONSOLE',canvas.width/2+12,19);
  ctx.drawImage(decoded[0],0,28,canvas.width/2,canvas.height-28);ctx.drawImage(decoded[1],canvas.width/2,28,canvas.width/2,canvas.height-28);
  png=canvas.toDataURL('image/png').split(',')[1];
  return {mae,ssim:ssim/blocks,regions:Object.fromEntries(Object.entries(regions).map(([k,v])=>[k,{mae:v.n?v.error/v.n:0,pixels:v.n/3}])),worstTiles:tiles.sort((a,b)=>b.mae-a.mae).slice(0,12),png};
 }.toString()})(${JSON.stringify(images)},${c.width},${c.height},${JSON.stringify(c.plate)})`);
 const {png,...metrics}=result;const pair=c.state==='signin'||metrics.mae>1?c.file:null;if(pair)await writeFile(new URL(pair,out),Buffer.from(png,'base64'));else await unlink(new URL(c.file,out)).catch(e=>{if(e.code!=='ENOENT')throw e;});
 rows.push({state:c.state,size,...metrics,excludedRegions:[],renderer:c.renderer,sideBySide:pair});console.log(c.state,size,metrics.mae.toFixed(4),metrics.ssim.toFixed(6));
}
await writeFile(new URL('metrics.json',out),JSON.stringify({method:'Whole frame RGB mean absolute difference (0–255); mean 8×8 luminance SSIM (population variance, C1=6.5025 C2=58.5225). No pixel masks, crops, alignment or exclusions. Metrics use original full-resolution PNGs. Side-by-sides alone resized and palette compressed.',excludedRegions:[],rows},null,2));
}finally{b.close();}
