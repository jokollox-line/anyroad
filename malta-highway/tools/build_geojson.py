#!/usr/bin/env python3
"""GeoJSON-only companion to the uploaded Malta OSM builder.
Preserve geographic coordinates and road tags; refuse invalid coastlines.
"""
import argparse,json,urllib.request
from pathlib import Path
import osmium
from shapely.geometry import LineString,Point,box,mapping
from shapely.ops import polygonize_full,unary_union,transform
from pyproj import Transformer
FORWARD=Transformer.from_crs(4326,32633,always_xy=True).transform
BACK=Transformer.from_crs(32633,4326,always_xy=True).transform
URL="https://download.geofabrik.de/europe/malta/malta-latest.osm.pbf"
p=argparse.ArgumentParser()
p.add_argument("--input",type=Path,default=Path("malta-latest.osm.pbf"))
p.add_argument("--out",type=Path,default=Path("malta-highway/data"))
p.add_argument("--local-streets",action="store_true")
a=p.parse_args()
classes={"motorway","trunk","primary","secondary","tertiary"}
classes |= {c+"_link" for c in classes}
if a.local_streets: classes |= {"residential","living_street","unclassified","service"}
if not a.input.exists():
    req=urllib.request.Request(URL,headers={"User-Agent":"MaltaHighwayMapBuilder/1.0"})
    import shutil
    tmp=a.input.with_suffix(".part")
    with urllib.request.urlopen(req,timeout=120) as res,tmp.open("wb") as out: shutil.copyfileobj(res,out)
    tmp.replace(a.input)
coasts=[]; roads=[]
class Reader(osmium.SimpleHandler):
    def way(self,w):
        t=dict(w.tags)
        if t.get("natural")!="coastline" and t.get("highway") not in classes:return
        coords=[];refs=[]
        for n in w.nodes:
            if not n.location.valid():raise ValueError("Missing OSM node "+str(n.ref))
            coords.append((n.lon,n.lat));refs.append(n.ref)
        if len(coords)<2:return
        line=transform(FORWARD,LineString(coords))
        if t.get("natural")=="coastline":coasts.append(line)
        if t.get("highway") in classes:roads.append((line,{"layer":"road","osm_id":w.id,**t,"node_ids":refs}))
Reader().apply_file(str(a.input),locations=True,idx="flex_mem")
faces,cuts,dangles,invalid=polygonize_full(coasts)
lands=list(faces.geoms)
anchor=transform(FORWARD,Point(14.42,35.88))
main=next((x for x in lands if x.covers(anchor)),None)
if main is None or not 180e6<main.area<350e6:raise ValueError("Mainland Malta coastline invalid or incomplete")
x,y,X,Y=main.bounds
extent=box(x-1000,y-1000,X+1000,Y+1000)
for err in (cuts,dangles,invalid):
    if not err.is_empty and err.intersects(extent):raise ValueError("Unclosed coastline within extent")
all_land=unary_union(lands)
sea=extent.difference(all_land)
shore=all_land.difference(all_land.buffer(-1)).intersection(extent)
def feature(g,props):return {"type":"Feature","geometry":mapping(transform(BACK,g)),"properties":props}
features=[feature(sea,{"layer":"sea"}),feature(main,{"layer":"mainland"}),feature(shore,{"layer":"shoreline_buffer","buffer_m":1})]
footprint=main.buffer(30)
features.extend(feature(g,t) for g,t in roads if g.intersects(footprint))
if len(features)<=3:raise ValueError("No roads")
a.out.mkdir(parents=True,exist_ok=True)
(a.out/"malta_game_layers.geojson").write_text(json.dumps({"type":"FeatureCollection","features":features},separators=(",",":")),encoding="utf-8")
(a.out/"ATTRIBUTION.txt").write_text("© OpenStreetMap contributors\nhttps://www.openstreetmap.org/copyright\nODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/\nModified: road class filtering and derived sea/shoreline polygons.\n",encoding="utf-8")
(a.out/"manifest.json").write_text(json.dumps({"roads":len(features)-3,"mainland_area_km2":main.area/1e6,"local_streets":a.local_streets,"source":URL,"license":"ODbL 1.0"},indent=2))
print("Exported",len(features)-3,"road ways")
