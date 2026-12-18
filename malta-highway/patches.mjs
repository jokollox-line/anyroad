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
 menu('FinishLine Simulator 2027 · Patch 03.7',`
 <p><strong>Story campaigns</strong> · Choose one of three main characters and create up to ten campaign slots. Each has a manual save, an autosave and an independent story roster. Complete story chapters to unlock side characters and their own paths.</p>
 <p><strong>Career</strong> · Patch 03.6 added trade jobs, material costs, a calendar, weather, the Pembroke home and vehicle impounds.</p>
 <p><strong>Performance</strong> · Five gears come standard. Press G to shift up, Shift + G for automatic, or G on foot to greet. Buy individual gears up to 12, stronger brakes, faster steering, reverse upgrades and an automatic turbo at the garage.</p>
 <p><strong>Driving view</strong> · Hold the right mouse button and drag to look around. The rear camera can be switched off in Settings. Follow the red vehicle on the blue route.</p>
 <p><strong>Street life</strong> · Watch pigeons, sparrows and robins leave their perches. Main routes carry more traffic. Look for five additional trade decals in the garage.</p>
 <p><strong>Garage</strong> · See your van in 3D before paying. An illustrated preview is available if 3D rendering fails.</p>
 <p><strong>Wet roads</strong> · Water in potholes briefly increases drag and reduces grip at speed.</p>
 <p><strong>Doorstep deliveries</strong> · Park inside the yellow lines. When they turn green, press F to unload and walk up to the client. Press I and confirm the handover.</p>
 <p><strong>Local businesses</strong> · Find charity shops and nurseries under More. Visit a garage to preview paint, wheels and construction decals.</p>
 <p><strong>Controls</strong> · Z and X operate the left and right indicators. Press I to interact. Q and E are reserved.</p>
 <p><strong>Navigation</strong> · Read blue destination signs at junctions, look for street names on ceramic plaques and watch for speed, one-way, no-entry and roundabout signs.</p>
 <p><strong>Driving</strong> · W or ↑ to drive. Hold S or ↓ to brake, pause and reverse. Watch for R and the reversing lights. Undamaged player vehicles can reach 150 km/h. Reverse starts at 20 km/h and upgrades to 35 km/h.</p>
 <p><strong>Streets</strong> · Wider lanes, roadside parking, new wheel designs and exhausts. Walkers check for obstacles and turn before setting off again.</p>
 <p><strong>Vehicle models</strong> · Quaternius and Raphael Gonçalves (Rgsdev), CC0 1.0.</p>
 <details><summary>Earlier updates</summary><p>01 · Handling, terrain, weather and homes<br>02 · Valletta, harbour, collision shapes and buses</p></details>
 <details><summary>Proposed patches</summary>
 ${roadmap.map(([id,title,scope])=>'<p><strong>'+id+' · '+title+'</strong><br>'+scope+'</p>').join('')}
 </details>`);
}
