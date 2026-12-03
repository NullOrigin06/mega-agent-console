// Approved reference SVG artwork, ported without engineering geometry dependencies.
import {useId, useMemo} from 'react';
import {useTheme} from '../../theme/useTheme';
import '../../styles/app/module-art.css';
/** Decorative reference equipment. No job geometry or engineering dimensions. */
const EQUIPMENT_META = Object.freeze({
  hx: {name:'Heat Exchanger', description:'Shell-and-tube Â· channel bonnet Â· saddle mounted', tag:'HX', identifier:'HX', illustrationOnly:true},
  shop: {name:'Shop Tank', description:'Shop-fabricated vessel Â· dished heads Â· skirt supports', tag:'ST', identifier:'ST', illustrationOnly:true},
  site: {name:'Site Tank', description:'Field-erected storage Â· cone roof Â· shell courses', tag:'SI', identifier:'SI', illustrationOnly:true}
});

const path=(d:string,a='')=>`<path d="${d}" ${a}/>`;
const ellipse=(x:number,y:number,rx:number,ry:number,a='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${a}/>`;
const line=(x1:number,y1:number,x2:number,y2:number,a='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${a}/>`;
const bolts=(x:number,y:number,rx:number,ry:number,n=16)=>Array.from({length:n},(_,i)=>{const t=i*Math.PI*2/n;const bx=x+Math.cos(t)*rx,by=y+Math.sin(t)*ry;return `<g transform="translate(${bx.toFixed(2)} ${by.toFixed(2)})"><circle r="4.6" fill="#323b40"/><path d="M-3-1.7 0-3.5 3-1.7 3 1.7 0 3.5-3 1.7Z" fill="#b6bfc0" stroke="#f3eee1" stroke-width=".6"/><path d="M-2-1 1-2" stroke="white" stroke-width=".8"/></g>`;}).join('');
function nozzle(x:number,y:number,s:number,u:string){return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-13 0V-37H13V0" fill="url(#${u}-vertical)" stroke="#59666b"/>${ellipse(0,0,14,5,`fill="url(#${u}-copper)"`)}<path d="M-13 0V-37H13V0" fill="url(#${u}-vertical)"/>${ellipse(0,-37,25,8,`fill="url(#${u}-steel)" stroke="#48565d"`)}${ellipse(0,-40,25,8,`fill="url(#${u}-face)" stroke="#c1b49c"`)}${ellipse(0,-40,11,3.7,'fill="#28363c" stroke="#d6dfe0" stroke-width="2"')}${[-18,18].map(q=>`<path d="M${q-2}-43v5h4v-5" fill="#d1c5a7" stroke="#665b48"/>`).join('')}</g>`;}
function hx(u:string){const st=`fill="url(#${u}-steel)" stroke="#53636c" stroke-width="1.3"`;return `
 <g>${[310,530].map(x=>`<path d="M${x-23} 295v65l-24 14 54 8 35-13-20-70Z" fill="url(#${u}-vertical)" stroke="#59666c"/><path d="M${x-47} 374l54 8 35-13v7l-35 14-54-9Z" fill="url(#${u}-steel)"/>${ellipse(x+2,377,29,5,'fill="#080e16" opacity=".35"')}${line(x-12,338,x+15,343,'stroke="#e2e5dc" stroke-width="2"')}`).join('')}</g>
 ${ellipse(575,209,47,78,st)}
 ${path('M245 187 575 131C603 127 624 163 622 209S601 283 575 287L245 343Z',st)}
 ${path('M255 207 578 151M254 220 581 165',`stroke="#f9ffff" stroke-opacity=".65" stroke-width="3" fill="none"`)}
 ${path('M255 318 580 262',`stroke="var(--art-rim)" stroke-opacity=".65" stroke-width="2"`)}
 ${[337,498,572].map(x=>path(`M${x} ${187-(x-245)*.17}c38-4 61 121 9 153`,`fill="none" stroke="#40515a" stroke-width="2"`) + path(`M${x+3} ${187-(x-245)*.17}c38-4 61 121 9 153`,`fill="none" stroke="#e5e7dc" stroke-opacity=".65" stroke-width="1"`)).join('')}
 ${path('M245 187 575 131C603 127 624 163 622 209S601 283 575 287L245 343Z',`fill="url(#${u}-grain)" opacity=".12"`)}
 ${nozzle(379,176,.95,u)}${nozzle(551,148,.8,u)}
 ${[325,483].map(x=>`<path d="M${x} ${172-(x-325)*.17}v-19c0-18 23-20 23-3v18Z" fill="url(#${u}-vertical)" stroke="#75848b"/><ellipse cx="${x+11}" cy="${151-(x-325)*.17}" rx="5" ry="7" fill="#26343b"/>`).join('')}
 ${ellipse(248,264,53,84,`fill="url(#${u}-copper)" stroke="#dfc9a1"`)}
 ${ellipse(237,266,53,84,`fill="url(#${u}-face)" stroke="#5c686c" stroke-width="2"`)}
 ${ellipse(231,267,46,76,`fill="none" stroke="#ddc9aa" stroke-width="2"`)}${bolts(237,266,45,73,18)}
 ${path('M218 201C149 194 144 328 205 336L227 330C187 305 180 238 231 215Z',`fill="url(#${u}-steel)" stroke="#53636c"`)}
 ${ellipse(201,269,34,65,`fill="url(#${u}-face)" stroke="#d4ddd9"`)}
 ${ellipse(199,269,28,58,`fill="url(#${u}-vertical)" stroke="#667780"`)}
 ${path('M174 256 129 264v27l47-7Z',`fill="url(#${u}-steel)" stroke="#68777b"`)}
 ${ellipse(128,278,9,24,`fill="url(#${u}-copper)" stroke="#e1c5a0"`)}${ellipse(124,279,9,24,`fill="url(#${u}-face)"`)}${ellipse(123,279,5,14,'fill="#28363e" stroke="#d8dedc"')}
 <g transform="translate(432 230) rotate(-10)"><rect width="48" height="27" rx="2" fill="#35434b" stroke="#b8bcb1"/><path d="M7 7h33M7 12h25M7 17h30M7 21h17" stroke="#b8b5a0" stroke-width="1"/></g>
 `;}
function shop(u:string){return `
 ${[303,470].map(x=>path(`M${x-14} 335v56l-14 8 46 2 10-8-16-6v-55Z`,`fill="url(#${u}-vertical)" stroke="#64737b"`)).join('')}
 ${path('M280 165C279 86 498 75 510 148L510 332C510 409 289 425 280 347Z',`fill="url(#${u}-vertical)" stroke="#60717b" stroke-width="1.6"`)}
 ${path('M280 165C280 102 476 73 510 148 487 195 322 211 280 165Z',`fill="url(#${u}-dome)" stroke="#8e9d9e"`)}
 ${path('M280 165C308 209 476 195 510 148M280 341C322 387 478 369 510 326',`fill="none" stroke="#485c68" stroke-width="3"`)}
 ${path('M281 162C315 205 476 190 509 146M281 338C322 382 477 365 510 324',`fill="none" stroke="#e0e5df" stroke-width="1.2"`)}
 ${path('M290 190V336C327 373 478 358 499 324V180',`fill="url(#${u}-grain)" opacity=".12"`)}
 ${path('M310 191V337M323 194V341',`stroke="#f0f8f6" stroke-width="4" opacity=".5"`)}
 ${path('M497 182V325',`stroke="var(--art-rim)" stroke-width="2"`)}
 ${nozzle(397,119,.85,u)}${nozzle(463,139,.6,u)}
 ${[310,473].map((x,i)=>`<path d="M${x} ${i?127:143}v-21c0-13 18-17 20-1v14" fill="url(#${u}-steel)" stroke="#6a7c83"/><ellipse cx="${x+10}" cy="${i?111:123}" rx="4" ry="6" fill="#33434c"/>`).join('')}
 <g transform="translate(488 287) rotate(-7)"><path d="M0-13H49V13H0" fill="url(#${u}-steel)" stroke="#6d7c83"/>${ellipse(49,0,9,26,`fill="url(#${u}-copper)"`)}${ellipse(54,0,9,26,`fill="url(#${u}-face)" stroke="#cbd0c7"`)}${ellipse(55,0,4,14,'fill="#31444d"')}${bolts(54,0,6,21,8)}</g>
 <g transform="translate(353 237) rotate(-4)"><rect width="65" height="39" rx="2" fill="#3f4a4e" stroke="#c7b38b"/><rect x="5" y="5" width="55" height="29" fill="#a29270"/><path d="M10 12h43M10 17h30M10 22h39M10 28h20" stroke="#3c4546" stroke-width="1.3"/><circle cx="3" cy="3" r="1" fill="white"/><circle cx="62" cy="36" r="1" fill="white"/></g>
 ${path('M342 375v13h-30',`fill="none" stroke="#afbfc4" stroke-width="9"`)}
 `;}
function site(u:string){return `
 ${ellipse(405,380,238,63,'fill="#2d3a42" stroke="#7a878a" stroke-width="2"')}
 ${path('M170 206V369C170 451 630 451 630 369V206Z',`fill="url(#${u}-vertical)" stroke="#536975" stroke-width="1.5"`)}
 ${path('M170 206V369C170 451 630 451 630 369V206Z',`fill="url(#${u}-grain)" opacity=".12"`)}
 ${[249,291,332,369].map(y=>path(`M170 ${y}c0 80 460 80 460 0`,`fill="none" stroke="#455c67" stroke-width="1.6"`)+path(`M171 ${y-2}c0 80 458 80 458 0`,`fill="none" stroke="#d2d9d4" stroke-opacity=".65" stroke-width="1"`)).join('')}
 ${[205,274,365,461,552,612].map((x,i)=>line(x,238+[0,20,30,28,15,-2][i],x,399+[0,20,28,25,14,-3][i],'stroke="#526971" stroke-width=".7" opacity=".7"')).join('')}

 ${path('M170 206 397 105 630 206C630 290 170 292 170 206Z',`fill="url(#${u}-dome)" stroke="#70858d" stroke-width="1.3"`)}
 ${Array.from({length:15},(_,i)=>{const t=i*Math.PI/14;return path(`M397 105  ${400+230*Math.cos(t)} ${206+65*Math.sin(t)}`,`stroke="${i%2?'#e0e5df':'#536b78'}" stroke-opacity=".65" stroke-width="1.2"`);}).join('')}
 ${path('M170 206C170 292 630 290 630 206','fill="none" stroke="#d0d8d2" stroke-width="2"')}
 ${nozzle(398,104,.48,u)}${nozzle(510,179,.55,u)}
 ${path('M219 263V384M229 268V389',`stroke="#edf1e9" stroke-width="3" opacity=".42"`)}
 ${path('M624 221V369',`stroke="var(--art-rim)" stroke-width="2"`)}
 <g stroke-linejoin="round">${path('M537 397 642 264 616 255 511 387Z',`fill="#495963" stroke="#c5d0cc" stroke-width="1.5"`)}
 ${Array.from({length:17},(_,i)=>line(516+i*6,382-i*7.5,542+i*6,391-i*7.5,'stroke="#bcc9ca" stroke-width="2"')).join('')}
 ${path('M514 387V354L617 223 644 234V266M541 398V365L644 234M514 354 541 365',`fill="none" stroke="#c4d0cd" stroke-width="2.5"`)}
 ${[0,1,2,3,4].map(i=>line(541+i*25,398-i*32,541+i*25,365-i*32,'stroke="#a1b4b8" stroke-width="2"')).join('')}
 ${path('M617 223 592 218V192M592 192 620 201 646 210V235',`fill="none" stroke="#c8d2ce" stroke-width="2"`)}</g>
 <g transform="translate(278 357)">${ellipse(0,0,23,28,`fill="url(#${u}-copper)" stroke="#bdb49c"`)}${ellipse(-3,-1,20,26,`fill="url(#${u}-face)"`)}${ellipse(-3,-1,12,17,'fill="#374e5a" stroke="#d4dacf"')}${bolts(-3,-1,16,22,10)}</g>
 ${path('M183 326h-27v24h-20',`stroke="#a8b9bf" stroke-width="9" fill="none"`)}
 `;}
function renderEquipment(kind: keyof typeof EQUIPMENT_META, opts: {theme?:string;id?:string;overlay?:boolean} = {}) {
 if(!EQUIPMENT_META[kind]) throw new RangeError(`Unknown equipment kind: ${kind}`);
 const theme=opts.theme==='light'?'light':'dark';
 const u=`eq-${String(opts.id||kind).replace(/[^a-zA-Z0-9_-]/g,'')}`;
 const f=(id:string)=>`url(#${u}-${id})`;
 const body=({hx,shop,site})[kind](u);
 return `<svg xmlns="http://www.w3.org/2000/svg" class="equipment-art" data-art-theme="${theme}" data-overlay="${!!opts.overlay}" viewBox="0 0 800 500" aria-hidden="true" focusable="false" style="width:100%;height:100%;display:block;overflow:visible">

 <defs>
 <linearGradient id="${u}-steel" x1=".35" y1="0" x2=".6" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#5b727f"/><stop offset=".13" stop-color="#dce7e7"/><stop offset=".23" stop-color="#f5f6e9"/><stop offset=".31" stop-color="#8196a0"/><stop offset=".47" stop-color="#b7c8cd"/><stop offset=".59" stop-color="#728a97"/><stop offset=".78" stop-color="#344d5d"/><stop offset=".93" stop-color="#8e9d9c"/><stop offset="1" stop-color="#c1b799"/></linearGradient>
 <linearGradient id="${u}-vertical"><stop stop-color="#405968"/><stop offset=".12" stop-color="#91a7af"/><stop offset=".22" stop-color="#e4e9e4"/><stop offset=".3" stop-color="#b4c6cc"/><stop offset=".39" stop-color="#f1f4e8"/><stop offset=".48" stop-color="var(--art-steel)"/><stop offset=".7" stop-color="#607b8b"/><stop offset=".91" stop-color="#344e60"/><stop offset="1" stop-color="#9c9b89"/></linearGradient>
 <linearGradient id="${u}-face" x2=".8" y2="1"><stop stop-color="#e4e9dd"/><stop offset=".18" stop-color="#a8b9bc"/><stop offset=".43" stop-color="#e0e9e6"/><stop offset=".55" stop-color="#738b99"/><stop offset=".83" stop-color="#3d5665"/><stop offset="1" stop-color="#a0a996"/></linearGradient>
 <linearGradient id="${u}-dome" x1=".1" y1="0" x2=".8" y2="1"><stop stop-color="#526e7c"/><stop offset=".23" stop-color="#f0f3e6"/><stop offset=".41" stop-color="#c5d3d5"/><stop offset=".6" stop-color="#8ca3ae"/><stop offset=".86" stop-color="#405e70"/><stop offset="1" stop-color="#b5b8a3"/></linearGradient>
 <linearGradient id="${u}-copper" x2=".4" y2="1"><stop stop-color="#765844"/><stop offset=".2" stop-color="#cfb48d"/><stop offset=".36" stop-color="#e6d6b4"/><stop offset=".56" stop-color="#95765c"/><stop offset=".8" stop-color="#674c3d"/><stop offset="1" stop-color="#c5a87a"/></linearGradient>
 <pattern id="${u}-grain" width="37" height="5" patternUnits="userSpaceOnUse"><path d="M0 .5h27M9 2h28M0 4h16" stroke="#eff7f4" stroke-width=".35"/><path d="M3 1h20M17 3h20" stroke="#152d3b" stroke-width=".4"/></pattern>
 <radialGradient id="${u}-shadow"><stop stop-color="#070f17" stop-opacity="var(--art-shadow-opacity)"/><stop offset="1" stop-color="#070f17" stop-opacity="0"/></radialGradient>
 <radialGradient id="${u}-key"><stop stop-color="var(--art-key)" stop-opacity=".9"/><stop offset="1" stop-color="var(--art-key)" stop-opacity="0"/></radialGradient>
 <linearGradient id="${u}-flash"><stop stop-color="white" stop-opacity="0"/><stop offset=".5" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
 <clipPath id="${u}-silhouette">${kind==='hx'?path('M245 187 575 131C603 127 624 163 622 209S601 283 575 287L245 343C176 352 155 210 245 187Z'):kind==='shop'?path('M280 165C279 86 498 75 510 148V332C510 409 289 425 280 347Z'):path('M170 206 397 105 630 206V369C630 451 170 451 170 369Z')}</clipPath>
 <linearGradient id="${u}-reflect" x2="0" y2="1"><stop stop-color="white" stop-opacity=".65"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
 <mask id="${u}-reflection-mask"><rect x="80" y="410" width="650" height="66" fill="${f('reflect')}"/></mask>
 <g id="${u}-model">${body}</g>
 </defs>
 <ellipse cx="400" cy="411" rx="291" ry="48" fill="${f('shadow')}"/>
 <g mask="url(#${u}-reflection-mask)" opacity="var(--art-reflection)"><use href="#${u}-model" transform="translate(0 510) scale(1 -.24)"/></g>
 <use href="#${u}-model"/>
 <g clip-path="url(#${u}-silhouette)" pointer-events="none"><ellipse class="pointer-key" cx="307" cy="190" rx="200" ry="170" fill="${f('key')}"/><path class="sweep" d="M290 80h45l150 340h-45Z" fill="${f('flash')}"/></g>
 <g class="draft" fill="none" stroke="var(--art-line)" stroke-width=".85" pointer-events="none"><path d="M99 135V426M687 116V426M99 417H687M94 421l10-8M682 421l10-8M86 292H709"/><path d="M400 76V445M112 92h21m-10-10v20M679 92h21m-10-10v20" stroke-dasharray="9 5 2 5"/><path d="M146 150 181 115H270M635 320 687 298H728"/><circle cx="146" cy="150" r="3"/><circle cx="635" cy="320" r="3"/></g>
 </svg>`;
}

export function ReferenceArt({kind}:{kind:keyof typeof EQUIPMENT_META}) {
 const id=useId();const {theme}=useTheme();
 const markup=useMemo(()=>renderEquipment(kind,{id,theme}),[kind,id,theme]);
 return <figure className="app-reference-art"><div dangerouslySetInnerHTML={{__html:markup}}/><figcaption>Reference illustration</figcaption></figure>;
}
