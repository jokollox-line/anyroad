// One generated alloy face per design, attached to the rotating wheel assembly.
const faces=new Map();
export function alloy(T,style){
 if(faces.has(style))return faces.get(style);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
 const c=canvas.getContext('2d');c.translate(96,96);
 const ring=(r,fill)=>{c.fillStyle=fill;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill()};
 const metal=['#e3eaee','#88949e','#ccad78','#e1e4dc','#c2c8ce','#7e8d9d','#d5d4cb','#aab0b5','#697a84','#ece5d7'][style%10];
 ring(95,'#747980');ring(91,metal);ring(85,'#202732');ring(69,'#53575a');ring(61,'#444a4d');
 const count=[5,7,10,6,5,8,6,9,8,12][style%10];
 for(let i=0;i<count;i++){
   c.rotate(Math.PI*2/count);
   c.fillStyle='#24282b';c.fillRect(51,-3,8,6);
   c.fillStyle=metal;c.fillRect(12,-5,75,10);
   if([0,3,4,6,7,9].includes(style%10)){
     c.save();c.translate(41,0);c.rotate(.24);c.fillRect(0,-3,48,6);c.restore();
   }
 }
 ring(26,metal);ring(13,'#363e48');ring(8,'#bdc4ca');
 for(let i=0;i<5;i++){c.rotate(Math.PI*2/5);c.fillStyle='#2e3031';c.fillRect(17,-3,6,6)}
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;faces.set(style,t);return t;
}
export function equipment(T,car,style,v){
 const u=car.userData;
 if(!u.exhaust){
   const [w,,l]=u.assetSpec;
   const rear=new T.Group();rear.userData.assetKeep=true;car.add(rear);u.exhaust=rear;
   const pipe=new T.Mesh(new T.CylinderGeometry(.065,.065,.28,14,1,true),
     new T.MeshStandardMaterial({color:0x9ea5ad,roughness:.31,metalness:.55,side:T.DoubleSide}));
   pipe.rotation.x=Math.PI/2;pipe.position.set(w*.32,.265,-l/2+.065);rear.add(pipe);
   const bore=new T.Mesh(new T.CircleGeometry(.058,16),new T.MeshBasicMaterial({color:0x141619}));
   bore.rotation.y=Math.PI;bore.position.set(w*.32,.265,-l/2-.069);rear.add(bore);
   const white=new T.MeshStandardMaterial({color:0xc2c5bd,emissive:0xfff7db});u.reverseLens=white;
   for(const side of [-1,1]){
     const lamp=new T.Mesh(new T.BoxGeometry(.145,.065,.055),white);
     lamp.position.set(side*w*.35,.56,-l/2-.035);rear.add(lamp);
   }
 }
 u.reverseLens.emissiveIntensity=v<-.04?2.8:.02;
 const loaded=u.assetWheels?.length;
 for(const pivot of (loaded?u.assetWheels:u.wheels)||[]){
   const spin=pivot.userData.spin||pivot.children[0];
   if(!spin)continue;
   if(!pivot.userData.alloy){
     const tyre=spin.children[0].geometry;
     if(!tyre.boundingBox)tyre.computeBoundingBox();
     const side=Math.sign(pivot.position.x)||1,r=pivot.userData.radius;
     const disc=new T.Mesh(new T.CircleGeometry(r*.677,32),new T.MeshStandardMaterial({roughness:.4,metalness:.22}));
     disc.rotation.y=side*Math.PI/2;
     disc.position.x=loaded?(side>0?tyre.boundingBox.max.x:tyre.boundingBox.min.x)+side*.004:
       side*(tyre.parameters.height*.5+.013);
     if(!loaded)for(const part of spin.children.slice(1))part.visible=false;
     spin.add(disc);pivot.userData.alloy=disc;
   }
   const disc=pivot.userData.alloy;
   if(disc.userData.variant!==style){
     disc.material.map=alloy(T,style);disc.material.needsUpdate=true;disc.userData.variant=style;
   }
 }
}
