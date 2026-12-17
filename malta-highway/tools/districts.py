"""python tools/districts.py malta-latest.osm.pbf (osmium 4.4, shapely 2.2)."""
import hashlib, json, math, sys
from pathlib import Path
import osmium
from shapely.geometry import Polygon
from shapely import orient_polygons
from collections import Counter

source=Path(sys.argv[1])
root=Path(__file__).resolve().parents[1]
feed=osmium.FileProcessor(str(source)).with_locations()
date=feed.header.get('osmosis_replication_timestamp')
towns=[]
places=[]
sites=[]
categories='convenience supermarket hardware doityourself fuel car_repair cafe restaurant police hospital clinic skateboarding park school bus_stop ferry_terminal place_of_worship museum'.split()
aliases={'Valletta':'Il-Belt Valletta','Il-Ħamrun':'Ħamrun'}
styles={'dense':['San Ġwann','Birkirkara','Ħamrun','Ħal Qormi','Il-Marsa','Santa Venera'],
        'villa':['Is-Swieqi','Pembroke',"Ħ'Attard",'Ħal Balzan'],
        'coast':['Tas-Sliema','San Ġiljan','Il-Gżira','Buġibba','Il-Qawra'],
        'historic':['Il-Belt Valletta','Il-Furjana','L-Imdina','Il-Birgu','L-Isla','Bormla'],
        'rural':['Ħad-Dingli','Il-Manikata','Il-Baħrija','L-Imġarr','Il-Magħtab']}
def profile(name):
    return next((k for k,v in styles.items() if name in v),'village')

for o in feed:
    if o.is_relation() or not o.tags: continue
    t=dict(o.tags)
    name=t.get('name','').strip()
    category=next((v for v in categories if v in [t.get(k) for k in ('shop','amenity','sport','leisure','highway','tourism')]),None)
    if o.is_node():
        x,y=o.location.lon,o.location.lat
        if not (14.31<x<14.59 and 35.797<y<36.006):continue
        if name and (t.get('place') in ('town','city','village') or name=='Il-Magħtab' and t.get('place')):
            towns.append([aliases.get(name,name),x,y,o.id])
    else:
        if not o.is_closed() or not (category or 'building' in t):continue
        if not (category and name) and not (14.465<o.nodes[0].lon<14.487 and 35.898<o.nodes[0].lat<35.918):continue
        ring=[(n.lon,n.lat) for n in o.nodes]
        poly=Polygon(ring)
        if not poly.is_valid:continue
        x,y=poly.centroid.coords[0]
        if not (14.31<x<14.59 and 35.797<y<36.006):continue
        if t.get('building') in ('yes','residential','apartments','house','terrace','commercial','retail','industrial','church','detached') and math.hypot((x-14.475)*90200,(y-35.908)*111320)<650:
            p=Polygon([((a-x)*90200,(y-b)*111320) for a,b in ring])
            a,b,c,d,_=orient_polygons(p.minimum_rotated_rectangle).exterior.coords
            width,depth=math.dist(a,b),math.dist(b,c)
            if min(width,depth)<5 or max(width,depth)>40 or p.area<.65*width*depth:continue
            if width>depth:a,b,width,depth=b,c,depth,width
            height,method=10,'estimate'
            for tag,factor in [('height',1),('building:levels',3.1)]:
                try:h=float(t[tag].rstrip(' m'))*factor
                except (KeyError,ValueError):continue
                if 3<=h<=60:height,method=round(h,2),tag;break
            dx,dz=p.minimum_rotated_rectangle.centroid.coords[0]
            sites.append([o.id,round(x+dx/90200,7),round(y-dz/111320,7),round(depth,2),round(width,2),round(math.atan2(b[0]-a[0],b[1]-a[1]),5),height,method,t['building'],ring])
    if category and name and t.get('access') not in ('private','no'):
        places.append([('node/' if o.is_node() else 'way/')+str(o.id),name,category,round(x,7),round(y,7)])

def dist(x,y,a,b):return math.hypot((x-a)*90200,(y-b)*111320)
def district(x,y):return min(towns,key=lambda t:dist(x,y,*t[1:3]))[0]
assert len(set(t[0] for t in towns))==len(towns)
counts=Counter()
chosen=[]
for item in sorted(places,key=lambda q:(not q[1].lower().startswith(('lidl','pavi','pama','the convenience','mater dei','mosta rotunda')),q[0])):
    key,name,cat,x,y=item
    town=district(x,y)
    if counts[cat]>=14 or counts[cat,town]>=2:continue
    if any((v[1].casefold()==name.casefold() or v[2]==cat) and dist(x,y,*v[3:5])<60 for v in chosen):continue
    counts[cat]+=1
    counts[cat,town]+=1
    chosen.append(item+[town])
sites=[s for s in sites if district(*s[1:3])=='San Ġwann']
print(len(towns),len(chosen),len(sites),Counter(s[7] for s in sites),[s[:2] for s in chosen[:10]])
metadata=dict(version=1,source='https://download.geofabrik.de/europe/malta/malta-latest.osm.pbf',sha256=hashlib.sha256(source.read_bytes()).hexdigest(),timestamp=date,credit='© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright')
def write(file,data): (root/'data'/file).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
write('pilot-footprints.json',dict(metadata=metadata,ways={s[0]:s[-1] for s in sites}))
write('districts.json',dict(metadata=metadata,districts=[t+[profile(t[0]),sum(q[-1]==t[0] for q in chosen),len(sites) if t[0]=='San Ġwann' else 0] for t in towns],places=chosen,sites=[s[:-1] for s in sites]))
