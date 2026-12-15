// Built-in asset registry. External GLB models are not bundled yet.
export const ASSET_MANIFEST=Object.freeze({
 version:1,
 vehicles:['hatch','saloon','suv','van','police','ambulance','tow','fire'],
 architecture:['limestone townhouse','shuttered window','enclosed timber balcony','cornice','roadside stone wall'],
 streetFurniture:['curb','pavement','lamp','sign','planter'],
 signs:['ĦANUT','Tiswija Mobile','Forn tal-Ħobż','FINISHLINE'],
 pedestrian:'procedural articulated figure with modelled face',
 externalModels:[]
});
const hash=n=>((Math.sin(n*127.1+311.7)*43758.5453)%1+1)%1;
export function facadeStyle(distance,seed){
 const density=Math.max(0,Math.min(1,(520-distance)/300)),urban=hash(seed+6)<density;
 const stone=[0xd6c09a,0xe3d3b3,0xc6ad83,0xdab6a7,0xb7c2ae],wood=[0x526b60,0x405e6a,0x705543,0x783e34];
 return {height:urban?4+Math.floor(hash(seed+13)*3)*2.5:3.6+Math.floor(hash(seed+13)*2)*2.5,stone:stone[Math.floor(hash(seed)*stone.length)],wood:wood[Math.floor(hash(seed+31)*wood.length)],trim:0xe6d7bd,shutters:hash(seed+10)>.35,enclosed:urban&&hash(seed+20)>.48};
}
