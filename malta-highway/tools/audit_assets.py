"""Audit the local imported asset package, including actual GLB metadata."""
from collections import Counter
import json
from pathlib import Path
import struct
ROOT=Path(__file__).resolve().parents[1]/"assets"
def audit(root=ROOT):
    files=[p for p in root.rglob("*") if p.is_file()]
    registry=json.loads((root/"config/assets.json").read_text(encoding="utf-8"))["assets"]
    if len(files)!=506 or len(registry)!=357 or len({a["id"] for a in registry})!=357:
        raise ValueError("Unexpected package count or duplicate IDs")
    expected={root/a["path"] for a in registry}
    if expected!={p for p in files if p.suffix==".glb"}:raise ValueError("GLB registry mismatch")
    cats=Counter();wheels=Counter();clips=Counter();materials=Counter();textures=Counter();bounds=Counter();axes=Counter()
    for a in registry:
        b=(root/a["path"]).read_bytes()
        magic,version,length,chunk,kind=struct.unpack_from("<4sIIII",b)
        if magic!=b"glTF" or version!=2 or length!=len(b) or len(b)!=a["bytes"] or kind!=0x4e4f534a:raise ValueError(a["id"]+": invalid GLB")
        g=json.loads(b[20:20+chunk]);cat=a["category"];cats[cat]+=1
        if g["asset"]["version"]!="2.0" or not g.get("meshes"):raise ValueError(a["id"]+": empty/invalid scene")
        v=a.get("bounds_m")
        if not v or len(v)!=2 or not all(v[1][i]>v[0][i] for i in range(3)):raise ValueError(a["id"]+": invalid declared bounds")
        bounds[cat]+=1;axes[cat+":"+str(a.get("forward",a.get("facade_direction","unspecified")))]+=1
        materials[cat]+=len(g.get("materials",[]));textures[cat]+=len(g.get("textures",[]))
        if cat=="vehicles":wheels[str(sum(n.get("name") in {"wheel_FL","wheel_FR","wheel_RL","wheel_RR"} for n in g["nodes"]))]+=1
        if cat=="people":clips[",".join(n["name"] for n in g.get("animations",[]))]+=1
    return {"files":len(files),"models":len(registry),"categories":dict(cats),"declaredBounds":dict(bounds),"declaredAxes":dict(axes),"namedWheelsPerVehicle":dict(wheels),"characterClipSets":dict(clips),"materials":dict(materials),"embeddedTextures":dict(textures)}
if __name__=="__main__":print(json.dumps(audit(),indent=2))
