// Fictional starting districts. Narrative and relationship data can be added later.
export const districts=[1,8,2];
const designs=[
 ['Bed',2,3,'🛏️'],['Reading lamp',1,1,'💡'],['Tool chest',2,1,'🧰'],['Armchair',1,1,'🪑'],['Plant',1,1,'🪴']
];
const layouts=[
 [[0,0],[2,0],[4,4],[4,2],[6,0]],
 [[5,0],[4,0],[0,4],[1,1],[3,3]],
 [[0,2],[0,1],[4,0],[4,3],[6,4]]
];
export function newRoom(owner){
 return layouts[owner%layouts.length].map(([x,y],id)=>({x,y,id,turn:0,active:false}));
}
function bounds(o){
 const [,a,b]=designs[o.id],swap=o.turn%2;
 return [o.x,o.y,o.x+(swap?b:a),o.y+(swap?a:b)];
}
export function fits(room,item){
 const [x,y,r,b]=bounds(item);
 return x>=0&&y>=0&&r<=7&&b<=5&&room.every(other=>{
   const [u,v,w,h]=bounds(other);
   return other.id===item.id||x>=w||y>=h||r<=u||b<=v;
 });
}
export function roomEditor(owner,name,menu,rest,store=null){
 const key='mh-room-v1-'+owner;
 let room=newRoom(owner),index=0;
 try{
   const saved=store?store.load():JSON.parse(localStorage.getItem(key));
   if(Array.isArray(saved)&&saved.length===designs.length&&saved.every((o,i)=>o.id===i&&
     [o.x,o.y,o.turn].every(Number.isInteger)&&o.turn>=0&&o.turn<4&&fits(saved,o)))room=saved;
 }catch{}
 menu(name+' · Home',`<p>Select furniture, then click a floor tile to move it.</p>
 <div id="floor" style="position:relative;width:min(100%,400px);aspect-ratio:7/5;background-size:14.2857% 20%;border:4px solid #79583e;background-image:linear-gradient(90deg,#65482e55 1px,transparent 1px),linear-gradient(#65482e55 1px,transparent 1px)"></div>
 <p id="itemName"></p><button id="rotateItem">Rotate 90°</button> <button id="useItem"></button>
 <p id="roomNote" aria-live="polite"></p>`);
 const $=id=>document.getElementById(id),floor=$('floor'),note=$('roomNote');
 function render(){
   floor.replaceChildren();
   floor.style.backgroundColor=room[1].active?'#ffe1a3':['#c8af94','#b4cabb','#b2c3d6'][owner%3];
   for(const o of room){
     const [x,y,r,b]=bounds(o),btn=document.createElement('button');
     btn.title=designs[o.id][0];btn.setAttribute('aria-label',btn.title);
     btn.style.cssText='position:absolute;margin:0;padding:0;min-width:0;min-height:0;font-size:23px;left:'+x/7*100+'%;top:'+y*20+'%;width:'+(r-x)/7*100+'%;height:'+(b-y)*20+'%;background:'+(o.id===index?'#ffcd42':'#fbf2df')+';color:#273040;border:2px solid #806448';
     btn.innerHTML='<span style="display:inline-block;transform:rotate('+90*o.turn+'deg)">'+designs[o.id][3]+'↑</span>';
     btn.onclick=e=>{e.stopPropagation();index=o.id;note.textContent='';render()};
     floor.append(btn);
   }
   $('itemName').textContent=designs[index][0]+' · '+room[index].turn*90+'°';
   $('useItem').textContent=['Sleep 8 hours',room[1].active?'Switch off':'Switch on',room[2].active?'Close chest':'Open chest','Rest 1 hour','Water plant'][index];
 }
 function change(o,message='Layout saved'){
   if(!fits(room,o)){note.textContent='Not enough space. Choose a clear tile.';return}
   room[index]=o;render();note.textContent=message;
   try{store?store.save(room):localStorage.setItem(key,JSON.stringify(room))}catch{note.textContent='Storage unavailable. Changes are temporary.'}
 }
 floor.onclick=e=>{const box=floor.getBoundingClientRect();change({...room[index],x:Math.floor(7*(e.clientX-box.left)/box.width),y:Math.floor(5*(e.clientY-box.top)/box.height)})};
 $('rotateItem').onclick=()=>change({...room[index],turn:(room[index].turn+1)%4});
 $('useItem').onclick=()=>{
   const o=room[index],active=!o.active;
   if(index===0||index===3){rest(index===0?8:1);note.textContent='Rested. Your game clock has advanced.';return}
   change({...o,active:index===4||active},index===4?'Plant watered.':index===2?(active?'Inside: measuring tape, spanner and drill.':'Chest closed.'):(active?'Light on.':'Light off.'));
 };
 render();
}
