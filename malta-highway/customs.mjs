import {alloy} from './vehicle-details.mjs';
export const finishes=[0xf6ce20,0xe7e7e7,0x35485d,0xc44129,0x276653,0x2483b6,0xc9a875,0x168b89,0x8f252b,0x20232b];
const paints=['Site yellow','Pearl','Slate','Brick','Pine','Azure','Sandstone','Lagoon','Crimson','Obsidian'];
const rims=['Split five','Graphite seven','Bronze ten','Twin six','Rally five','Classic steel','Machined six','Mesh nine','Utility eight','Polished twelve'];
const decals=['None','Tower crane','Brickwork','Hard hat','Crossed tools','Roofline','Paint roller','Excavator','Lightning','Pipework','Tile diamond'];
const artwork=[];
function badge(i){
 if(artwork[i])return artwork[i];
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=192;
 const c=canvas.getContext('2d');c.fillStyle='#132232';c.fillRect(0,0,640,192);
 c.fillStyle=c.strokeStyle=['','#ffcd37','#ff8056','#fee345','#84dfcb','#f2be86','#f994b1','#ffbc39','#c6ee5e','#6ddafa','#dbb8fa'][i];c.lineWidth=12;
 const line=(...p)=>{c.beginPath();c.moveTo(...p[0]);for(const a of p.slice(1))c.lineTo(...a);c.stroke()};
 if(i===1){line([63,165],[63,25],[160,63],[19,63]);line([143,66],[143,117],[127,117]);c.fillRect(32,151,64,12)}
 if(i===2)for(let y=0;y<3;y++)for(let x=0;x<3;x++)c.fillRect(16+x*48+(y%2)*14,40+y*40,43,33);
 if(i===3){c.beginPath();c.arc(94,117,64,Math.PI,2*Math.PI);c.fill();c.fillRect(16,123,156,15);c.fillRect(80,39,28,44)}
 if(i===4){line([35,153],[139,49]);line([106,26],[161,81]);line([44,47],[148,151]);line([55,24],[27,44],[44,70],[74,51])}
 if(i===5){line([18,92],[94,31],[169,92]);line([45,86],[45,146],[140,146],[140,86]);c.fillRect(82,103,23,47)}
 if(i===6){c.fillRect(25,34,115,41);line([141,54],[161,54],[161,94],[89,94],[89,153]);c.fillRect(77,117,24,46)}
 if(i===7){line([28,155],[111,155]);c.fillRect(33,101,70,37);line([40,101],[40,68],[74,68],[84,101],[121,32],[161,105]);line([163,100],[163,124],[129,124],[144,110])}
 if(i===8){c.beginPath();c.moveTo(98,22);for(const [x,y] of [[43,104],[88,104],[67,172],[154,73],[110,73],[137,22]])c.lineTo(x,y);c.closePath();c.fill()}
 if(i===9){c.lineWidth=25;line([21,50],[95,50],[95,140],[168,140]);c.fillRect(28,27,15,46);c.fillRect(145,117,15,46);c.fillRect(72,88,46,15)}
 if(i===10){c.save();c.translate(94,96);c.rotate(Math.PI/4);for(const x of [-53,4])for(const y of [-53,4])c.fillRect(x,y,49,49);c.restore()}
 c.fillRect(192,28,4,136);c.font='900 57px sans-serif';c.fillStyle='white';c.fillText('FINISHLINE',224,92,395);
 c.font='bold 34px sans-serif';c.fillText(['','HEAVY LIFT','MASONRY','SITE SAFETY','MAINTENANCE','ROOFING','DECORATING','EXCAVATION','ELECTRICAL','PLUMBING','TILING'][i],226,145,388);
 return artwork[i]=canvas;
}
export function livery(T,car,i){
 const u=car.userData;for(const c of car.children)if(c.userData.factorySide)c.visible=!i&&!u.glb;
 if(u.decalIndex===i)return;
 for(const mesh of u.badges||[]){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose()}
 u.decalIndex=i;u.badges=[];u.glb?.traverse(o=>{if(o.userData.sideLogo)o.visible=!i});
 if(!i)return;
 for(const side of [-1,1]){
  const map=new T.CanvasTexture(badge(i));map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(1.69,.51),new T.MeshStandardMaterial({map,roughness:.65}));
  mesh.userData.assetKeep=true;mesh.position.set(side*.963,1.12,-.94);mesh.rotation.y=side*Math.PI/2;
  car.add(mesh);u.badges.push(mesh)
 }
}
export function quote(a,b){return (a.paint!==b.paint?240:0)+(a.rim!==b.rim?180:0)+(a.decal!==b.decal&&b.decal?105:0)}
export function customise(T,menu,action,initial,cash,vehicle,buy,van,style){
 const draft={...initial};
 const rows=[['paint','Paint Job · from €240',paints],['rim','Rim Installation · from €180',rims],['decal','Sticker Application · from €105',decals]];
 menu('Custom shop','<canvas id="sample" width="820" height="310" style="display:block;width:100%;height:auto"></canvas><nav class="garagePager"><button id="garageBack" aria-label="Previous options">‹ Back</button><strong id="garageCategory"></strong><button id="garageNext" aria-label="Next options">Next ›</button></nav><input id="garageSearch" type="search" placeholder="Search paint, rims or stickers" aria-label="Search garage options"><div id="garageChoices"></div><p id="estimate"></p><button id="install">Apply changes</button>');
 function draw(){
  const c=document.getElementById('sample').getContext('2d');
  c.fillStyle='#101923';c.fillRect(0,0,820,310);
  let rendered=false;
  if(van&&style){
   try{
    const preview=showroom(T,van,()=>style(draft),()=>style(initial));
    c.drawImage(preview,86,0,648,270);rendered=true;
   }catch(error){console.warn('Using illustrated garage preview',error)}
  }
  if(!rendered){
  c.fillStyle='#344252';c.fillRect(0,244,820,2);
  const x=125-vehicle*23,y=67-vehicle*17;
  c.fillStyle='#'+finishes[draft.paint%finishes.length].toString(16).padStart(6,'0');
  c.beginPath();c.moveTo(x,202);c.lineTo(x,y);c.lineTo(522,y);c.lineTo(612,129);c.lineTo(691,146);c.lineTo(700,202);c.closePath();c.fill();
  c.fillStyle='#213441';c.beginPath();c.moveTo(449,y+10);c.lineTo(515,y+10);c.lineTo(586,129);c.lineTo(449,129);c.fill();
  c.fillRect(457,144,36,6);c.fillRect(x,192,702-x,13);
  if(draft.decal)c.drawImage(badge(draft.decal),x+27,y+19,216,65);
  for(const px of [x+101,593]){
   c.fillStyle='#090e15';c.beginPath();c.arc(px,200,46,0,Math.PI*2);c.fill();
   c.drawImage(alloy(T,draft.rim).image,px-31,169,62,62)
  }
  }
  c.fillStyle='#fff';c.font='bold 23px sans-serif';c.fillText(paints[draft.paint]+'   /   '+rims[draft.rim]+'   /   '+decals[draft.decal],46,287,727);
  for(const [k,,list] of rows)list.forEach((name,i)=>{const b=document.getElementById(k+i);if(b)b.setAttribute('aria-pressed',String(i===draft[k]))});
  const total=quote(initial,draft);
  document.getElementById('estimate').textContent='Total €'+total+'   ·   Available €'+cash.toFixed(2)+(cash<total?' · Insufficient cash':'');
  document.getElementById('install').disabled=cash<total||rows.every(([k])=>initial[k]===draft[k]);
 }
 let page=0,query='';function showOptions(){const [key,title,list]=rows[page];document.getElementById('garageCategory').textContent=title;const root=document.getElementById('garageChoices');root.innerHTML=list.map((name,i)=>({name,i})).filter(x=>x.name.toLowerCase().includes(query)).map(({name,i})=>'<button id="'+key+i+'" class="garageOption" aria-pressed="'+String(i===draft[key])+'"><span>'+name+'</span><span class="garageStars" aria-label="quality rating">'+('★'.repeat(1+i%3))+'</span></button>').join('')||'<p>No matching choices</p>';for(const {name,i} of list.map((name,i)=>({name,i})).filter(x=>x.name.toLowerCase().includes(query)))action(key+i,()=>{draft[key]=i;draw();showOptions()})}document.getElementById('garageBack').onclick=()=>{page=(page+rows.length-1)%rows.length;showOptions()};document.getElementById('garageNext').onclick=()=>{page=(page+1)%rows.length;showOptions()};document.getElementById('garageSearch').oninput=e=>{query=e.target.value.toLowerCase();showOptions()};showOptions();
 action('install',()=>buy(draft,quote(initial,draft)));draw()
}

let studio;
export function showroom(T,van,style,original){
 if(!studio){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,2.4,.1,40);
  scene.background=new T.Color(0x263645);
  const key=new T.DirectionalLight(0xfff6df,2.4);key.position.set(6,7,3);
  scene.add(key,new T.HemisphereLight(0xffffff,0xadaeba,2));
  const renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(864,360,false);
  studio={scene,camera,renderer};
 }
 const {scene,camera,renderer}=studio;

 const {parent,visible}=van,pos=van.position.clone(),rot=van.rotation.clone();
 try{
  scene.add(van);van.visible=true;van.position.set(0,0,0);van.rotation.set(0,0,0);
  style();camera.position.set(6.6,2.15,2.6).multiplyScalar(Math.max(van.scale.z,van.scale.y));
  camera.lookAt(0,van.scale.y,0);renderer.render(scene,camera);return renderer.domElement;
 }finally{
  parent.add(van);van.position.copy(pos);van.rotation.copy(rot);van.visible=visible;original();
 }
}
