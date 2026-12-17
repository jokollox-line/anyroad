#!/usr/bin/env python3
"""Build a local elevation pack from the existing national-data worlds or a verified DTM GeoTIFF.
No network access or licence assumptions. Raster mode requires rasterio and numpy.
"""
import argparse, json, math, pathlib
METRES=111320.
def q(v):
    return max(-32767,min(32767,round(float(v)*10))) if math.isfinite(float(v)) else -32768
def from_worlds(path):
    tiles=[]
    for f in sorted(path.glob('*.json')):
        if f.stem in ('manifest','build-report'): continue
        d=json.loads(f.read_text()); t=d.get('terrain')
        if not t or d.get('provenance',{}).get('terrainMissingSamples',0): continue
        if len(t['values'])!=t['n']**2: raise ValueError(f'Bad tile {f}')
        tiles.append(dict(id=f.stem,origin=t['origin'],n=t['n'],step=t['step'],half=t['half'],values=[q(v) for v in t['values']]))
    return tiles
def from_raster(path,step):
    import numpy as np, rasterio
    from rasterio.warp import reproject, Resampling
    from rasterio.transform import from_origin
    if 1500%step: raise ValueError('Grid step must divide 1500')
    n=1500//step+1; half=750
    if n>501: raise ValueError('Maximum 501 samples per side')
    tiles=[]; lat0=35.945; lon0=14.38; xscale=METRES*math.cos(math.radians(lat0))
    with rasterio.open(path) as src:
        if not src.crs or src.count<1: raise ValueError('Raster CRS/band missing')
        for iy in range(-18,19):
            for ix in range(-21,23):
                lat=lat0+iy*1000/METRES; lon=lon0+ix*1000/xscale
                if not (14.15<=lon<=14.61 and 35.79<=lat<=36.10): continue
                scale=METRES*math.cos(math.radians(lat))
                transform=from_origin(lon-(half+step/2)/scale,lat+(half+step/2)/METRES,step/scale,step/METRES)
                a=np.full((n,n),np.nan,dtype='float32')
                reproject(rasterio.band(src,1),a,src_transform=src.transform,src_crs=src.crs,src_nodata=src.nodata,dst_transform=transform,dst_crs='EPSG:4326',dst_nodata=np.nan,resampling=Resampling.bilinear)
                if np.isfinite(a).sum()<4: continue
                tiles.append(dict(id=f'{ix}_{iy}',origin=dict(lat=lat,lon=lon),n=n,step=step,half=half,values=[q(v) for v in a.ravel()]))
    return tiles
def main():
    p=argparse.ArgumentParser(description=__doc__); g=p.add_mutually_exclusive_group(required=True)
    g.add_argument('--worlds',type=pathlib.Path);g.add_argument('--dtm',type=pathlib.Path)
    p.add_argument('--step',type=int,default=10);p.add_argument('--source',required=True)
    p.add_argument('--source-ref',required=True);p.add_argument('--attribution',required=True)
    p.add_argument('--vertical-datum',default='not verified');p.add_argument('--out',type=pathlib.Path,required=True)
    a=p.parse_args()
    tiles=from_worlds(a.worlds) if a.worlds else from_raster(a.dtm,a.step)
    if not tiles: raise SystemExit('No valid terrain tiles')
    obj=dict(format='malta-terrain-dm-v1',source=a.source,sourceRef=a.source_ref,attribution=a.attribution,verticalDatum=a.vertical_datum,units='decimetres',tiles=tiles)
    a.out.parent.mkdir(parents=True,exist_ok=True);a.out.write_text(json.dumps(obj,separators=(',',':'),allow_nan=False))
    print(f'{len(tiles)} tiles; {a.out.stat().st_size} bytes')
if __name__=='__main__':main()
