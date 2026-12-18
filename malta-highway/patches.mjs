// Keep future concepts separate from playable changes.
export const roadmap=[
 ['04','Transport','Bus routes, timetables, fares and passenger journeys.'],
 ['05','Economy','Job pricing, expenses, wages, cash flow and a transaction history.'],
 ['06','Property','Distinct character homes, furnishing, rent and ownership.'],
 ['07','Localities','Street access, landmarks and neighbourhood identity, one town at a time.'],
 ['08','Ambience','Street activity, seasonal lighting, waterfront activity and weather.'],
 ['09','Audio','Engine load, tyres, pedestrian voices and environmental sounds.'],
 ['10','Radio','Station presets, playback reliability and volume balancing.'],
 ['11','Phone','Navigation, job messages, contacts and a usable wallet.']
];
export function patchMenu(menu){
 menu('FinishLine Simulator 2027 · Patch 03.3',`
 <p><strong>Garage</strong> · See your van in 3D before paying. An illustrated preview is available if 3D rendering fails.</p>
 <p><strong>Wet roads</strong> · Water in potholes briefly increases drag and reduces grip at speed.</p>
 <p><strong>Doorstep deliveries</strong> · Park inside the yellow lines. When they turn green, press F to unload and walk up to the client. Press I and confirm the handover.</p>
 <p><strong>Local businesses</strong> · Find charity shops and nurseries under More. Visit a garage to preview paint, wheels and construction decals.</p>
 <p><strong>Controls</strong> · Z and X operate the left and right indicators. Press I to interact. Q and E are reserved.</p>
 <p><strong>Navigation</strong> · Read blue destination signs at junctions, look for street names on ceramic plaques and watch for speed, one-way, no-entry and roundabout signs.</p>
 <p><strong>Driving</strong> · W or ↑ to drive. Hold S or ↓ to brake, pause and reverse. Watch for R and the reversing lights. Undamaged player vehicles can reach 150 km/h. Reverse is limited to 20 km/h.</p>
 <p><strong>Streets</strong> · Wider lanes, roadside parking, new wheel designs and exhausts. Walkers check for obstacles and turn before setting off again.</p>
 <p><strong>Vehicle models</strong> · Quaternius and Raphael Gonçalves (Rgsdev), CC0 1.0.</p>
 <details><summary>Earlier updates</summary><p>01 · Handling, terrain, weather and homes<br>02 · Valletta, harbour, collision shapes and buses</p></details>
 <details><summary>Proposed patches</summary>
 ${roadmap.map(([id,title,scope])=>'<p><strong>'+id+' · '+title+'</strong><br>'+scope+'</p>').join('')}
 </details>`);
}
