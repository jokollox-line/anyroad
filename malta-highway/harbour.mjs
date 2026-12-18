// Coastal ribbons use the same projected mainland rings as the road map.
export function harbour(T,m,project,isLand,box){
 const water=new T.Group();m.group.add(water);
 const beaches=[[14.344,35.934],[14.352,35.97],[14.53,35.825]].map(project);
 const coast=[],sand=[],moorings=[],ships=[];
 const land=(x,z)=>isLand(m,x,z);
 function band(list,a,b,dx,dz,span,y){
   const [x,z]=a,[u,v]=b;
   list.push(x,y,z,u,y,v,x+dx*span,y,z+dz*span,u,y,v,u+dx*span,y,v+dz*span,x+dx*span,y,z+dz*span);
 }
 for(const [ring] of m.landRings)for(let i=1;i<ring.length;i++){
   const a=ring[i-1],b=ring[i],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,len=Math.hypot(a[0]-b[0],a[1]-b[1]);
   if(len<.1)continue;
   let dx=(b[1]-a[1])/len,dz=(a[0]-b[0])/len;
   if(land(x+dx*.7,z+dz*.7)){dx=-dx;dz=-dz}
   const beach=beaches.some(([u,v])=>Math.hypot(u-x,v-z)<95);
   band(coast,a,b,dx,dz,beach?3.5:1.55,-.105);
   if(beach)band(sand,a,b,-dx,-dz,7+2*Math.sin(i*.27),-.054);
   if(i%4)continue;
   const clear=(u,v,r)=>!land(u,v)&&[0,1,2,3,4,5,6,7].every(k=>!land(u+r*Math.sin(k*.785),v+r*Math.cos(k*.785)));
   const u=x+dx*32,v=z+dz*32;
   if(clear(u,v,6)&&moorings.every(p=>Math.hypot(p.x-u,p.z-v)>88))moorings.push({x:u,z:v,a:i});
   const sx=x+dx*205,sz=z+dz*205;
   if(clear(sx,sz,62)&&ships.every(p=>Math.hypot(p.x-sx,p.z-sz)>440))ships.push({x:sx,z:sz,a:i});
 }
 function ribbon(vertices,material){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   geo.computeVertexNormals();water.add(new T.Mesh(geo,material));
 }
 ribbon(sand,new T.MeshStandardMaterial({color:0xe9cc91,side:T.DoubleSide}));
 const clock={value:0},night={value:1},cinematic={value:0},wetness={value:0},sunDir={value:new T.Vector3(1,.5,0)};
 const vertexShader=`varying vec3 wp;uniform float clock;
 void main(){wp=(modelMatrix*vec4(position,1.)).xyz;
 #ifdef SWELL
 wp.y+=.047*sin(dot(wp.xz,vec2(.55,.29))+clock*1.6)+.029*cos(wp.x*.37-wp.z*.91+clock*2.);
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
 const fragmentShader=`varying vec3 wp;uniform float clock,night,cinematic,wetness;uniform vec3 sunDir;
 void main(){
 vec2 p=wp.xz;
 float l=sin(p.x*1.83+p.y*.74+clock*1.8+sin(p.y*.82-clock))*.5+.5;
 float w=cos(p.y*3.1-p.x*.93+clock*1.6+l*3.)*.5+.5;
 float fade=1.-smoothstep(130.,295.,distance(cameraPosition,wp));
 #ifdef SWELL
 vec3 col=mix(vec3(.016,.145,.213),vec3(.039,.32,.39),l*.55+w*.35);
 col+=vec3(.62,.85,.9)*pow(w*l,8.)*.7;
 vec3 n=normalize(vec3(.055*cos(p.x*.55+p.y*.29+clock*1.6),1.,.045*sin(p.x*.37-p.y*.91+clock*2.)));vec3 eye=normalize(cameraPosition-wp),refl=reflect(-eye,n);float fres=pow(1.-clamp(dot(n,eye),0.,1.),4.);float glint=pow(max(0.,dot(refl,normalize(sunDir))),42.)*smoothstep(0.,.16,sunDir.y);vec3 sky=mix(vec3(.12,.23,.34),vec3(.62,.72,.77),fres)*(1.-wetness*.4);col=mix(col,sky,fres*.48*cinematic)+vec3(1.0,.62,.27)*glint*cinematic*.9;
 gl_FragColor=vec4(col*night,fade);
 #else
 gl_FragColor=vec4(vec3(.85,.96,.96)*night,fade*(.22+.58*smoothstep(.35,.8,l*.55+w*.45)));
 #endif
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
 const shader=waves=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{clock,night,cinematic,wetness,sunDir},
   defines:waves?{SWELL:1}:{},side:T.DoubleSide,transparent:true,depthWrite:false});
 const patch=new T.Mesh(new T.PlaneGeometry(680,680,156,156),shader(true));
 patch.rotation.x=-Math.PI/2;patch.renderOrder=-5;water.add(patch);
 ribbon(coast,shader(false));
 const fleet=[];
 function vessel(big){
   const boat=new T.Group();water.add(boat);
   const length=big?43:5.4,width=big?9:1.75;
   for(let j=0;j<3;j++){
     const shape=new T.SphereGeometry(1,14,8,0,Math.PI*2,Math.PI/2,Math.PI/2);
     const hull=new T.Mesh(shape,new T.MeshStandardMaterial({side:T.DoubleSide,color:(big?[0x912f23,0x283c4a,0x354854]:[0x155190,0xe5af2e,0xb83f2b])[j]}));
     hull.scale.set(width*(.44+j*.03),big?2.5:.58,length*(.44+j*.03));
     hull.position.y=(big?.85:.22)*(j+1);boat.add(hull);
   }
   if(big){
     box(boat,0,2.52,0,7.8,.24,33,0x696b63);
     box(boat,0,5,-11,6.8,5.4,6,0xece9de);box(boat,0,7,-11,7.2,.9,6.3,0x537283);
     box(boat,0,9,-12,2,3,2,0xb33629);
     for(let i=0;i<4;i++)box(boat,0,4,i*5-4,6,3,4.7,[0x945139,0x215766,0xae8644,0x963b30][i]);
   }else{
     box(boat,0,.54,0,1.19,.12,3.8,0x488b9b);
     for(const z of [-1,0,1])box(boat,0,.68,z,1.42,.09,.26,0xc89046);
     for(const side of [-1,1]){
       box(boat,side*.54,.76,.1,.049,.05,3.65,0xe8c491);
       box(boat,side*.46,.58,2.2,.14,.12,.19,0xf5ebca);
       box(boat,side*.539,.58,2.2,.035,.075,.09,0x18272a);
     }
     box(boat,0,.76,2.48,.13,.68,.17,0xf9bd29);
   }
   fleet.push({boat,big});
 }
 for(let i=0;i<9;i++)vessel(i>=6);
 let lastX=Infinity,lastZ=Infinity;
 return (camera,time,day,enhanced=false,wet=0)=>{
   const {x,z}=camera.position;
   clock.value=time;cinematic.value=enhanced?1:0;wetness.value=wet;const a=(day-6)*Math.PI/12;sunDir.value.set(Math.cos(a),Math.sin(a)*.84,Math.sin(a)*.54).normalize();night.value=.12+.88*Math.max(0,Math.sin((day-6)*Math.PI/12));
   patch.position.set(Math.round(x/40)*40,-.19,Math.round(z/40)*40);
   if(Math.hypot(lastX-x,lastZ-z)>30){
     lastX=x;lastZ=z;
     const near=(list,r)=>list.filter(p=>Math.hypot(p.x-x,p.z-z)<r).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));
     const small=near(moorings,190),large=near(ships,485);
     for(const f of fleet){f.p=(f.big?large:small).shift();f.boat.visible=!!f.p}
   }
   for(const {boat,p,big} of fleet)if(p){
     const t=time+p.a,drift=big?28*Math.sin(t*.023):.55*Math.cos(t*.32);
     boat.position.set(p.x+drift*Math.sin(p.a),-.17+.072*Math.sin(t*1.6),p.z+drift*Math.cos(p.a));
     boat.rotation.set(.022*Math.sin(t*1.3),p.a,(big?.012:.073)*Math.cos(t*1.4),'YXZ');
   }
 };
}
