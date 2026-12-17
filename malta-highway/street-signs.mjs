// Original canvas artwork. The sign face points along local +Z, towards oncoming traffic.
const red='#ca2033',blue='#104990',ink='#141c24',white='#fffcf3';
function polygon(c,pts,fill,stroke,width=1){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 c.fillStyle=fill;c.fill();
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function arrow(c,x,y,angle,size,colour){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
 polygon(c,[[0,-1],[.79,-.16],[.27,-.16],[.27,1],[-.27,1],[-.27,-.16],[-.79,-.16]],colour);
 c.restore();
}
function circle(c,r,fill){c.beginPath();c.arc(128,128,r,0,Math.PI*2);c.fillStyle=fill;c.fill()}
function rectangle(c,w,h,bg){
 c.fillStyle=bg;c.fillRect(0,0,w,h);c.lineWidth=6;c.strokeStyle=white;c.strokeRect(8,8,w-16,h-16);
}
export function artwork(c,r){
 const type=r.type;
 c.lineJoin='round';c.lineCap='round';c.textBaseline='middle';c.textAlign='center';
 if(type==='destination'){
   rectangle(c,512,256,blue);
   arrow(c,66,128,({straight:0,left:-1,right:1}[r.arrow]||0)*Math.PI/2,36,white);
   c.fillStyle=white;c.font='bold 53px "Segoe UI", Arial, sans-serif';
   const lines=r.caption.split(';');
   lines.forEach((v,i)=>c.fillText(v,302,128+(i-(lines.length-1)/2)*70,372));
 }else if(type==='plaque'){
   c.fillStyle='#faf3dc';c.fillRect(0,0,512,160);
   c.strokeStyle='#36332e';c.lineWidth=4;c.strokeRect(7,7,498,146);
   for(const x of [22,490])for(const y of [22,138]){
     c.save();c.translate(x,y);c.scale(x===22?1:-1,y===22?1:-1);
     c.beginPath();c.moveTo(0,29);c.bezierCurveTo(26,3,-14,-8,3,7);
     c.bezierCurveTo(9,17,17,-7,51,0);c.stroke();c.restore();
   }
   const words=r.caption.split(/\s+/),split=words.length>1&&/^(Triq|Pjazza|Pjazzetta|Misraħ|Xatt|Vjal|Sqaq)$/iu.test(words[0]);
   c.fillStyle='#272723';
   if(split){c.font='italic bold 40px Georgia, serif';c.fillText(words.shift(),256,41,330)}
   c.font='bold 49px Georgia, serif';c.fillText(words.join(' '),256,split?100:80,435);
 }else if(type==='one_way'){
   rectangle(c,256,256,blue);arrow(c,128,128,0,87,white);
 }else if(type==='no_entry'){
   circle(c,125,white);circle(c,120,red);c.fillStyle=white;c.fillRect(34,105,188,46);
 }else if(type.startsWith('sign_speed_')){
   circle(c,125,white);circle(c,120,red);circle(c,97,white);
   c.fillStyle=ink;c.font='bold 126px Arial, sans-serif';c.fillText(r.caption,128,135,174);
 }else if(type==='sign_give_way'){
   polygon(c,[[13,28],[243,28],[128,227]],white,red,23);
 }else if(type==='sign_roundabout'){
   polygon(c,[[128,19],[245,226],[11,226]],white,red,19);
   c.save();c.translate(128,154);c.strokeStyle=ink;c.lineWidth=11;
   for(let i=0;i<3;i++){
     c.rotate(2*Math.PI/3);c.beginPath();c.arc(0,0,39,-1.49,-.19);c.stroke();
     polygon(c,[[22,-9],[56,-9],[39,13]],ink);
   }
   c.restore();
 }
}
function face(T,parent,r,width,height,y,z,offset=0,rotation=0){
 const canvas=document.createElement('canvas');
 canvas.width=width>1?512:256;canvas.height=r.type==='plaque'?160:256;
 artwork(canvas.getContext('2d'),r);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 texture.anisotropy=4;
 const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture,alphaTest:.48,toneMapped:false}));
 mesh.userData.ownedSignTexture=texture;
 mesh.position.set(offset,y,z);mesh.rotation.y=rotation;parent.add(mesh);
 if(r.type==='plaque')return;
 // Reuse the silhouette, hiding the lettering from the wrong direction.
 const back=new T.Mesh(mesh.geometry,new T.MeshBasicMaterial({map:texture,side:T.BackSide,alphaTest:.48}));
 back.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n diffuseColor.rgb = vec3(.23,.25,.26);');
 };
 back.position.copy(mesh.position);parent.add(back);
}
export function post(T,o,r,box){
 const board=r.type==='destination';
 box(o,0,1.08,0,.076,2.16,.076,0x69757a);
 const side=r.type.startsWith('sign_')?.96:.86;
 face(T,o,r,board?2.36:side,board?1.18:side,board?2.51:2.1,.052);
}
export function plaque(T,o,r){
 if(!r.plaque)return;
 const width=Math.min(1.95,r.hz*1.03);
 face(T,o,{type:'plaque',caption:r.plaque},width,width*160/512,2.56,
   r.side*(r.hz-width/2-.16),-r.side*(r.hx+.085),-r.side*Math.PI/2);
}
