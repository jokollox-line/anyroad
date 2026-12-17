// Synthetic relief for 2D GeoJSON. Rasterise once, fading to zero near water.
// All heights are in game metres. The original flat shore remains underneath.
export function createRelief(rings, bounds) {
  const {minX,minZ,maxX,maxZ}=bounds;
  const step=Math.max(24,(maxX-minX)/1200,(maxZ-minZ)/1200);
  const x0=minX-12*step,z0=minZ-12*step;
  const w=Math.ceil((maxX-minX)/step)+25,h=Math.ceil((maxZ-minZ)/step)+25;
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d');
  for(const polygon of rings){
    ctx.beginPath();
    for(const ring of polygon){
      ring.forEach(([x,z],i)=>ctx[i?'lineTo':'moveTo']((x-x0)/step+.5,(z-z0)/step+.5));
      ctx.closePath();
    }
    ctx.fill('evenodd');
  }
  const pixels=ctx.getImageData(0,0,w,h).data;
  const mask=new Float32Array(w*h),tmp=new Float32Array(w*h);
  for(let i=0;i<mask.length;i++)mask[i]=pixels[4*i+3]===255?1:0;
  // Chamfer distance to water in cells. Keep one flat cell at the shore.
  for(let i=0;i<mask.length;i++)mask[i]*=16;
  for(let i=w+1;i<mask.length-w-1;i++)
    mask[i]=Math.min(mask[i],mask[i-1]+1,mask[i-w]+1,mask[i-w-1]+1.414,mask[i-w+1]+1.414);
  for(let i=mask.length-w-2;i>w;i--)
    mask[i]=Math.min(mask[i],mask[i+1]+1,mask[i+w]+1,mask[i+w+1]+1.414,mask[i+w-1]+1.414);
  for(let pass=0;pass<2;pass++){
    for(let i=w+1;i<mask.length-w-1;i++)tmp[i]=(mask[i-1]+2*mask[i]+mask[i+1])*.25;
    for(let i=w+1;i<mask.length-w-1;i++)mask[i]=(tmp[i-w]+2*tmp[i]+tmp[i+w])*.25;
  }
  function height(x,z){
    const u=(x-x0)/step,v=(z-z0)/step,a=Math.floor(u),b=Math.floor(v);
    if(a<0||b<0||a>=w-1||b>=h-1)return 0;
    const i=b*w+a,t=u-a,s=v-b;
    const f=(1-s)*(mask[i]*(1-t)+mask[i+1]*t)+s*(mask[i+w]*(1-t)+mask[i+w+1]*t);
    const coast=Math.max(0,Math.min(1,(f-2)/12));
    const hills=11+5.4*Math.sin(x/137+z/230)+3.6*Math.sin(z/102-x/275)+1.4*Math.cos(x/62+z/74);
    // Limit coastal slopes even where a hill would otherwise meet the sea.
    return hills*coast*coast*(3-2*coast);
  }
  return height;
}

// A moving, grid-aligned patch covers the full camera range with bounded cost.
export function terrainPatch(T,group,height){
  const n=160,stride=n+1,coords=new Float32Array(stride*stride*3),indices=[];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const a=j*stride+i;
    indices.push(a,a+stride,a+1,a+1,a+stride,a+stride+1);
  }
  const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(coords,3);
  geo.setAttribute('position',pos);geo.setIndex(indices);
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xb8b496}));
  mesh.receiveShadow=true;mesh.frustumCulled=false;group.add(mesh);
  let cx=Infinity,cz=Infinity;
  return (x,z)=>{
    const a=Math.round(x/80)*80,b=Math.round(z/80)*80;
    if(a===cx&&b===cz)return;
    cx=a;cz=b;
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const px=cx+(i-n/2)*8,pz=cz+(j-n/2)*8,y=height(px,pz);
      pos.setXYZ(j*stride+i,px,y>0?y-.095:-.32,pz);
    }
    pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
  };
}

export function followGrade(o,height,heading,base){
  const {x,z}=o.position,fx=Math.sin(heading),fz=Math.cos(heading);
  o.position.y=base+height(x,z);
  const rise=height(x+2*fx,z+2*fz)-height(x-2*fx,z-2*fz);
  const cross=height(x+fz,z-fx)-height(x-fz,z+fx);
  o.rotation.set(-Math.atan(rise/4),heading,Math.atan(cross/2),'YXZ');
}
