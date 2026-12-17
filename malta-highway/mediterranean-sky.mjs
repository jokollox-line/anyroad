// Original procedural Mediterranean sky; no downloaded texture or HDR dependency.
export function lightState(hour,wetness){const h=((hour%24)+24)%24,day=Math.max(0,Math.sin((h-6)*Math.PI/12)),warm=Math.max(0,1-Math.min(Math.abs(h-6.5),Math.abs(h-17.5))/2.2),rain=Math.max(0,Math.min(1,wetness));return{day,warm,rain,intensity:(.14+day*2.35)*(1-.55*rain)}}
export function createMediterraneanSky(T,scene){
 const u={zenith:{value:new T.Color()},horizon:{value:new T.Color()},cloud:{value:new T.Color()},day:{value:1},rain:{value:0},detail:{value:1},time:{value:0},sunDir:{value:new T.Vector3(-.5,.7,.25).normalize()}};
 const material=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,depthTest:false,fog:false,vertexShader:`varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w;}`,fragmentShader:`varying vec3 dir;uniform vec3 zenith,horizon,cloud,sunDir;uniform float day,rain,detail,time;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 float billow(vec2 p){
   mat2 rot=mat2(.8,.6,-.6,.8);
   float f=.54*n(p);
   p=rot*p*2.08+13.2; f+=.26*n(p);
   p=rot*p*2.03+7.5; f+=.13*n(p);
   if(detail>.5)f+=.07*n(rot*p*2.14);else f+=.035;
   return f;
 }
 void main(){
   vec3 d=normalize(dir);
   float y=max(0.,d.y);
   vec3 c=mix(horizon,zenith,pow(y,.53));
   float alignment=clamp(dot(d,sunDir),0.,1.);
   float lit=smoothstep(-.05,.08,sunDir.y)*(1.-rain*.9);
   vec3 light=mix(vec3(1.,.34,.10),vec3(1.,.91,.73),smoothstep(0.,.42,sunDir.y));
   float radius=length(d-sunDir);
   c+=light*lit*(.35*pow(alignment,24.)+1.6*exp(-radius*24.)+5.*(1.-smoothstep(.012,.016,radius)));
   if(d.y>.008){
     vec2 p=d.xz/(y+.18)*1.48+vec2(time*.007,time*.002);
     float density=billow(p)+rain*.19;
     float cloudCover=smoothstep(.475,.64,density)*smoothstep(.008,.11,y);
     float shade=smoothstep(.53,.82,density);
     if(detail>.5)shade=mix(shade,smoothstep(.46,.79,billow(p+sunDir.xz*.19)),.48);
     vec3 body=cloud*mix(vec3(1.34),vec3(.46,.54,.67),shade);
     body+=light*lit*(1.-shade)*(.18+1.12*pow(alignment,9.));
     c=mix(c,body,cloudCover);
   }
 gl_FragColor=vec4(c,1.0);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(new T.SphereGeometry(1,32,16),material);mesh.frustumCulled=false;mesh.renderOrder=-1000;scene.add(mesh);
 const nightZ=new T.Color(0x101d36),clearZ=new T.Color(0x2783d3),nightH=new T.Color(0x293d54),clearH=new T.Color(0xc9e6ef),sunset=new T.Color(0xf0b77e),stormZ=new T.Color(0x536e82),stormH=new T.Color(0x9daeb4),cloudDay=new T.Color(0xf8f5e9),cloudNight=new T.Color(0x30405a),sunColor=new T.Color(),warmSun=new T.Color(0xffc58a),rainSun=new T.Color(0xd4e1f0);
 function update(hour,wetness,quality,time){const v=lightState(hour,wetness);
 const a=(hour-6)*Math.PI/12;
 u.sunDir.value.set(Math.cos(a),Math.sin(a)*.84,Math.sin(a)*.54).normalize();
 u.zenith.value.copy(nightZ).lerp(clearZ,v.day).lerp(stormZ,v.rain*.7);u.horizon.value.copy(nightH).lerp(clearH,v.day).lerp(sunset,v.warm*(1-v.rain)*.75).lerp(stormH,v.rain*.78);u.cloud.value.copy(cloudNight).lerp(cloudDay,v.day).lerp(stormH,v.rain*.7);u.day.value=v.day;u.rain.value=v.rain;u.detail.value=quality>=2?1:0;u.time.value=time;sunColor.set(0xfff0d7).lerp(warmSun,v.warm*.65).lerp(rainSun,v.rain*.5);return{direction:u.sunDir.value,intensity:v.intensity,horizon:u.horizon.value,sun:sunColor}}
 function follow(camera){mesh.position.copy(camera.position);mesh.scale.setScalar(Math.max(10,camera.far*.85))}
 update(8,0,2,0);return{update,follow}
}
