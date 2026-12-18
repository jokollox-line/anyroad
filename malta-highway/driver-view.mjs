export function freeLook(allowed){
 const state={yaw:0,pitch:0};
 let active=false,x=0,y=0;
 const stop=()=>{active=false;state.yaw=state.pitch=0};
 const overUI=e=>e.target.closest?.('button,input,select,textarea,details,#panel,#hud,#gps,#radio,a');
 window.addEventListener('contextmenu',e=>{if(active||allowed()&&!overUI(e))e.preventDefault()});
 window.addEventListener('pointerdown',e=>{
  if(e.button!==2||!allowed()||overUI(e))return;
  active=true;x=e.clientX;y=e.clientY;e.preventDefault();
  e.target.setPointerCapture?.(e.pointerId)
 });
 window.addEventListener('pointermove',e=>{
  if(!active)return;
  if(!(e.buttons&2)||!allowed())return stop();
  state.yaw=Math.max(-Math.PI,Math.min(Math.PI,(x-e.clientX)*.007));
  state.pitch=Math.max(-.55,Math.min(.6,(y-e.clientY)*.004))
 });
 window.addEventListener('pointerup',e=>{if(e.button===2)stop()});
 for(const type of ['pointercancel','blur','lostpointercapture'])window.addEventListener(type,stop);
 return state
}
export function rearView(T,renderer,canvas){
 const rear=new T.PerspectiveCamera(33,3.8,.12,560),ctx=canvas.getContext('2d');
 let last=-Infinity;
 return (scene,van,enabled,now)=>{
  canvas.hidden=!enabled;
  if(!enabled||now-last<50)return;
  last=now;
  const [,,l]=van.userData.assetSpec;
  rear.position.set(0,1.52,-l/2-.08).multiply(van.scale).applyQuaternion(van.quaternion).add(van.position);
  rear.quaternion.copy(van.quaternion);rear.rotateX(-.11);
  const el=renderer.domElement,ratio=renderer.getPixelRatio()||1;
  const w=Math.min(canvas.width,el.width,Math.floor(el.height*3.8)),h=Math.round(w/3.8);
  const auto=renderer.shadowMap.autoUpdate;
  try{
   renderer.shadowMap.autoUpdate=false;
   renderer.setViewport(0,0,w/ratio,h/ratio);renderer.setScissor(0,0,w/ratio,h/ratio);renderer.setScissorTest(true);
   renderer.render(scene,rear);
   ctx.setTransform(-1,0,0,1,canvas.width,0);
   ctx.drawImage(el,0,el.height-h,w,h,0,0,canvas.width,canvas.height)
  }finally{
   renderer.setScissorTest(false);renderer.setViewport(0,0,el.width/ratio,el.height/ratio);
   renderer.shadowMap.autoUpdate=auto
  }
 }
}
export function carPin(c){
 c.save();c.lineWidth=1.6;c.strokeStyle='#fff';c.fillStyle='#ed293a';
 c.beginPath();c.moveTo(-5,8);c.lineTo(-5,-5);c.quadraticCurveTo(0,-10,5,-5);c.lineTo(5,8);c.closePath();c.fill();c.stroke();
 c.fillStyle='#381c2a';c.fillRect(-3,-3,6,3);c.fillRect(-3,4,6,2);
 c.fillStyle='#fff';c.fillRect(-4,-6,2,1.5);c.fillRect(2,-6,2,1.5);c.restore()
}
