// Procedural asset manifest: original modular geometry, no third-party imagery.
export const worldAssets=Object.freeze({
 version:1,
 styles:{
 urban:{palette:[0xd6c09a,0xe3d3b3,0xc6ad83,0xdab6a7,0xb7c2ae],shutters:[0x526b60,0x405e68,0x705543],density:.58,balcony:.45,roof:0xe6d7bd,wall:0xd9c4a0,tree:0x5b7a46},
 historic:{palette:[0xe2c99e,0xd4b68a,0xdcc9a5,0xc4a279],shutters:[0x344c47,0x234d69,0x7d463a],density:.68,balcony:.68,roof:0xe8d8ba,wall:0xc9ae87,tree:0x587044},
 coastal:{palette:[0xe5d6b7,0xd7c9a8,0xc7d4cb,0xe7d3bb],shutters:[0x32667e,0x51746e,0x626963],density:.48,balcony:.55,roof:0xe9dec7,wall:0xd8c6a9,tree:0x698452},
 rural:{palette:[0xc7ae84,0xd9c39c,0xe4d2ad,0xbca783],shutters:[0x62634e,0x705543,0x53634c],density:.18,balcony:.12,roof:0xdac6a0,wall:0xbba27c,tree:0x637b42}
 },
 locality:{'Il-Belt Valletta':'historic','Il-Furjana':'historic','Tal-Pietà':'coastal','Is-Siġġiewi':'rural','Il-Magħtab':'rural','Ħaż-Żebbuġ':'rural'},
 models:{building:'procedural-limestone',balcony:'procedural-enclosed',pavement:'procedural-slab',streetFurniture:'procedural',vehicle:'procedural-fleet',pedestrian:'procedural-face',vegetation:'procedural-instanced'},
 externalModels:[] // Add reviewed local GLB files in a future asset-loader PR.
});
export function styleFor(locality,distance){return worldAssets.styles[distance>520?'rural':worldAssets.locality[locality]||'urban']||worldAssets.styles.urban}
