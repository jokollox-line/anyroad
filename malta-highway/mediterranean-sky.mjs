// Original procedural Mediterranean sky; no downloaded texture or HDR dependency.
export function lightState(hour,wetness){const h=((hour%24)+24)%24,day=Math.max(0,Math.sin((h-6)*Math.PI/12)),warm=Math.max(0,1-Math.min(Math.abs(h-6.5),Math.abs(h-17.5))/2.2),rain=Math.max(0,Math.min(1,wetness));return{day,warm,rain,intensity:(.14+day*2.35)*(1-.55*rain)}}
export function createMediterraneanSky(T,scene){
 const u={zenith:{value:new T.Color()},horizon:{value:new T.Color()},cloud:{value:new T.Color()},day:{value:1},rain:{value:0},detail:{value:1},time:{value:0},sunDir:{value:new T.Vector3(-.5,.7,.25).normalize()}};
 const material=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,depthTest:false,fog:false,vertexShader:`varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w;}`,fragmentShader:`varying vec3 dir;uniform vec3 zenith,horizon,cloud,sunDir;uniform float day,rain,detail,time;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 d=normalize(dir);float y=max(0.0,d.y);vec3 c=mix(horizon,zenith,pow(y,0.65));float sun=max(0.0,dot(d,normalize(sunDir)));c+=vec3(1.0,0.65,0.29)*pow(sun,60.0)*day*(1.0-rain)*0.14;
 if(detail>0.5&&d.y>0.03){vec2 p=d.xz/(d.y+0.33)*3.2+vec2(time*.004,time*.002);float f=n(p)*.58+n(p*2.1)*.28+n(p*4.3)*.14;float mask=smoothstep(.57-rain*.22,.77-rain*.15,f)*smoothstep(.03,.19,y)*(0.4+day*.45);c=mix(c,cloud,mask);}
 gl_FragColor=vec4(c,1.0);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(new T.SphereGeometry(1,32,16),material);mesh.frustumCulled=false;mesh.renderOrder=-1000;scene.add(mesh);
 const nightZ=new T.Color(0x101d36),clearZ=new T.Color(0x4aa8e4),nightH=new T.Color(0x293d54),clearH=new T.Color(0xc9e6ef),sunset=new T.Color(0xf0b77e),stormZ=new T.Color(0x536e82),stormH=new T.Color(0x9daeb4),cloudDay=new T.Color(0xf8f5e9),cloudNight=new T.Color(0x30405a),sunColor=new T.Color(),warmSun=new T.Color(0xffc58a),rainSun=new T.Color(0xd4e1f0);
 function update(hour,wetness,quality,time){const v=lightState(hour,wetness);u.zenith.value.copy(nightZ).lerp(clearZ,v.day).lerp(stormZ,v.rain*.7);u.horizon.value.copy(nightH).lerp(clearH,v.day).lerp(sunset,v.warm*(1-v.rain)*.75).lerp(stormH,v.rain*.78);u.cloud.value.copy(cloudNight).lerp(cloudDay,v.day).lerp(stormH,v.rain*.7);u.day.value=v.day;u.rain.value=v.rain;u.detail.value=quality>=2?1:0;u.time.value=time;sunColor.set(0xfff0d7).lerp(warmSun,v.warm*.65).lerp(rainSun,v.rain*.5);return{intensity:v.intensity,horizon:u.horizon.value,sun:sunColor}}
 function follow(camera){mesh.position.copy(camera.position);mesh.scale.setScalar(Math.max(10,camera.far*.85))}
 update(8,0,2,0);return{update,follow}
}
