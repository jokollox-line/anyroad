import {stars} from './stars.mjs';

// Equatorial to local east/up/south. An in-game winter evening in Malta.
export function direction(ra,dec,hour){
  const rad=Math.PI/180,lat=35.9*rad,h=((hour-12)*15+266-ra)*rad,d=dec*rad;
  const c=Math.cos(d)*Math.cos(h);
  return [-Math.cos(d)*Math.sin(h),Math.sin(lat)*Math.sin(d)+Math.cos(lat)*c,
    Math.sin(lat)*c-Math.cos(lat)*Math.sin(d)];
}
export function airspace(T,scene){
  const g=new T.BufferGeometry(),coords=new T.BufferAttribute(new Float32Array(stars.length*3),3);
  g.setAttribute('position',coords);
  const colors=[];
  for(const [,,mag] of stars){const b=Math.min(1,.17+Math.pow(10,-.27*mag));colors.push(b*.9,b*.94,b)}
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const points=new T.Points(g,new T.PointsMaterial({vertexColors:true,size:1.55,sizeAttenuation:false,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
  points.frustumCulled=false;points.renderOrder=-900;scene.add(points);
  const plane=new T.Group();scene.add(plane);
  const hull=new T.MeshBasicMaterial({color:0xbac7d2,fog:false}),tail=new T.MeshBasicMaterial({color:0x9b3440,fog:false});
  function part(x,y,z,w,h,d,m=hull){
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);plane.add(o);return o;
  }
  const body=new T.Mesh(new T.SphereGeometry(1,14,10),hull);
  body.scale.set(4.5,.46,.46);plane.add(body);
  for(const side of [-1,1]){
    part(-.35,0,side*2,1.05,.12,4.3).rotation.y=-side*.33;
    part(-3.55,.22,side*.8,.58,.1,1.8).rotation.y=-side*.3;
    part(.27,-.32,side*1.52,1,.43,.42);
  }
  part(-3.6,.64,0,.8,1.25,.12,tail).rotation.z=.34;
  const beacon=part(0,.5,0,.19,.19,.19,new T.MeshBasicMaterial({color:0xff3120}));
  let last=-1;
  return (camera,hour,rain,time)=>{
    points.position.copy(camera.position);points.scale.setScalar(camera.far*.94);
    points.material.opacity=Math.min(1,Math.max(0,(Math.abs(hour-12)-6)*1.3))*(1-rain)**2;
    points.visible=points.material.opacity>.01;
    if(points.visible&&Math.abs(hour-last)>.005){
      last=hour;
      stars.forEach(([ra,dec],i)=>{
        const [x,y,z]=direction(ra,dec,hour);
        coords.setXYZ(i,x,y>.055?y:-1,z);
      });
      coords.needsUpdate=true;
    }
    const cycle=Math.floor(time/143),age=time%143-27,angle=cycle*2.4;
    plane.visible=age>=0&&age<30&&rain<.75;
    if(!plane.visible)return;
    const x=(age-15)*18,z=155;
    plane.rotation.y=angle;plane.position.copy(camera.position);
    plane.position.x+=x*Math.cos(angle)+z*Math.sin(angle);
    plane.position.z+=z*Math.cos(angle)-x*Math.sin(angle);
    plane.position.y+=64+age*.3;
    const fade=Math.min(1,age/3,(30-age)/3);
    plane.scale.setScalar(fade);beacon.visible=time%1.3<.13;
    hull.color.setScalar(.13+.62*(1-points.material.opacity));
  };
}
