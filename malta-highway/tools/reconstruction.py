"""Generate original metre-scale, Y-up, +Z front GLBs. No external meshes."""
import json, struct, math
from pathlib import Path
from collections import defaultdict
import numpy as np

root=Path(__file__).resolve().parents[1]/'assets'
registry=root/'config/assets.json'
doc=json.loads(registry.read_text())
doc['assets']=[a for a in doc['assets'] if not a['id'].startswith('mt_')]
stone='e5c692'
ivory='fff0cf'
dark='202832'
glass='38566a'
red='be302b'
gold='ffca13'
green='386550'
steel='95a2ae'
parts=defaultdict(list)
pivots={}

def solid(vertices,faces,color,node='shell'):
    for face in faces:
        for i in range(2,len(face)):
            parts[node,color].extend(vertices[k] for k in (face[0],face[i-1],face[i]))

def box(x,y,z,w,h,d,color,node='shell',taper=1,shift=0):
    v=[(x+i*w/2*(taper if j>0 else 1),y+j*h/2,z+k*d/2*(taper if j>0 else 1)+(shift if j>0 else 0))
       for j in (-1,1) for i,k in [(-1,-1),(-1,1),(1,1),(1,-1)]]
    solid(v,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],color,node)

def drum(x,y,z,r,h,color,node='shell',wheel=False,top=1):
    v=[]
    for j in (0,1):
        for i in range(16):
            a=i*math.pi/8
            u,vv=r*math.cos(a)*(top if j else 1),r*math.sin(a)*(top if j else 1)
            t=(j-.5)*h
            v.append((x+t,y+vv,z+u) if wheel else (x+u,y+t,z-vv))
    solid(v,[list(reversed(range(16))),list(range(16,32))]+[(i,(i+1)%16,(i+1)%16+16,i+16) for i in range(16)],color,node)

def export(name,cat):
    key='mt_'+name
    data=bytearray()
    g=dict(asset=dict(version='2.0',generator='Malta Highway / reconstruction.py'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[])
    def array(a,typ,component):
        while len(data)%4:data.append(0)
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=a.nbytes))
        data.extend(a.tobytes())
        g['accessors'].append(dict(bufferView=len(g['bufferViews'])-1,componentType=component,count=len(a),type=typ,min=a.min(axis=0).tolist() if a.ndim>1 else [int(a.min())],max=a.max(axis=0).tolist() if a.ndim>1 else [int(a.max())]))
        return len(g['accessors'])-1
    colors={}
    nodes={}
    bounds=[]
    triangles=0
    for (node,c),points in parts.items():
        if node not in nodes:
            nodes[node]=len(nodes)
            g['scenes'][0]['nodes'].append(nodes[node])
            g['nodes'].append(dict(name=node,mesh=nodes[node],translation=pivots.get(node,[0,0,0])))
            g['meshes'].append(dict(primitives=[]))
        if c not in colors:
            colors[c]=len(colors)
            rgb=[(int(c[i:i+2],16)/255)**2.2 for i in (0,2,4)]
            g['materials'].append(dict(name=c,pbrMetallicRoughness=dict(baseColorFactor=rgb+[1],metallicFactor=.4 if c==steel else 0,roughnessFactor=.22 if c==glass else .76)))
        points=np.array(points)
        bounds.extend(points)
        vertices,idx=np.unique(points-pivots.get(node,0),axis=0,return_inverse=True)
        triangles+=len(points)//3
        g['meshes'][nodes[node]]['primitives'].append(dict(attributes=dict(POSITION=array(vertices.astype('<f4'),'VEC3',5126)),indices=array(idx.flatten().astype('<u2'),'SCALAR',5123),material=colors[c]))
    while len(data)%4:data.append(0)
    g['buffers']=[dict(byteLength=len(data))]
    js=json.dumps(g,separators=(',',':')).encode()
    js+=b' '*(-len(js)%4)
    blob=struct.pack('<4sIII4s',b'glTF',2,28+len(js)+len(data),len(js),b'JSON')+js+struct.pack('<I4s',len(data),b'BIN\0')+data
    path=f'models/{cat}/{key}.glb'
    (root/path).write_bytes(blob)
    lo,hi=np.min(bounds,0),np.max(bounds,0)
    doc['assets'].append(dict(id=key,category=cat,path=path,bytes=len(blob),triangles=triangles,dimensions_m=(hi-lo).round(5).tolist(),bounds_m=[lo.round(5).tolist(),hi.round(5).tolist()],forward='+Z',collision='box',source='Original / tools/reconstruction.py'))
    parts.clear()
    pivots.clear()

def house(style,n):
    floors={'dense':4,'villa':2,'historic':3,'coast':6,'rural':1,'village':2}[style]+n%2
    w=9+2*n
    h=floors*3.1
    modern=style in ('villa','coast')
    paint=[green,'30496e','883c34','36787c'][n]
    wall=([ivory,'ebebe3','d8d0bc','d5e0dc'] if modern else [stone,'efd8ae','e0b778','d9c198'])[n]
    box(0,h/2,0,w,h,10,wall)
    for z in (-4.9,4.9):box(0,h+.3,z,w,.6,.2,wall)
    for side in (-1,1):box(side*(w/2-.1),h+.3,0,.2,.6,10,wall)
    box(0,h,0,w+.25,.22,10.35,ivory)
    drum(-w*.26,h+.6,-2,.68,1.2,dark)
    for i in range(3):box(i*1.1,h+.25,2,1,.18,2,glass)
    for level in range(floors):
        y=level*3.1+1.6
        if not level:
            box(-w*.31,1.25,5.08,1.5,2.5,.18,paint)
            box(-w*.31,2.72,5.1,2,.19,.4,ivory)
            box(w*.12,1.28,5.08,w*.49,2.56,.18,glass if n%2 else steel)
            if n%2:
                for i in range(8):box(w*(i*.07-.125),2.72,5.48,w*.07,.3,1,paint if i%2 else ivory)
            else:
                for i in range(7):box(w*.12,.3+i*.32,5.19,w*.49,.04,.05,dark)
            continue
        for x in (-w*.32,0,w*.32):
            box(x,y,5.07,w*.23,2,.15,glass)
            box(x,y,5.17,.09,2,.08,ivory)
            for s in (-1,1):box(x+s*w*.128,y,5.15,.23,2.15,.24,wall if modern else paint)
        box(0,y-1.22,5.35,w*(.94 if modern else .41),.23,1.1,ivory)
        if modern:
            box(0,y-.66,5.85,w*.94,.85,.1,'809fa8')
            box(0,y-.2,5.85,w*.94,.07,.14,dark)
        else:
            box(0,y,5.48,w*.36,2.3,.93,paint)
            for i in range(-2,3):box(i*w*.067,y+.22,5.96,w*.054,1.35,.07,glass)
            box(0,y+1.23,5.5,w*.4,.22,1.2,paint)
        box(w*.46,y-.3,5.27,.74,.57,.55,ivory)
        box(w*.46,y-.3,5.56,.44,.38,.04,steel)
    if style in ('villa','rural'):
        for i in range(3):drum(-w*.43,.78,5.9+i*.65,.46,1.55,green,top=.55)
    if style=='historic':
        for s in (-1,1):
            for i in range(floors*5):box(s*(w/2-.25),.31+i*.62,5.06,.55,.57,.21,ivory)
    export(style+str(n),'buildings')

for style in ['dense','villa','historic','coast','rural','village']:
    for n in range(4):house(style,n)

def lettering(side,x,y,z):
    font={'F':[7,4,6,4,4],'I':[7,2,2,2,7],'N':[5,7,7,7,5],'S':[7,4,7,1,7],'H':[5,5,7,5,5],'L':[4,4,4,4,7],'E':[7,4,7,4,7]}
    for i,c in enumerate('FINISHLINE'):
        for j,bits in enumerate(font[c]):
            for k in range(3):
                if not bits&(4>>k):continue
                if side:box(side*x,y+.056*(2-j),z+side*(19.5-4*i-k)*.056,.025,.057,.057,gold)
                else:box((19.5-4*i-k)*.04,y+.04*(2-j),z,.041,.041,.02,gold)

def vehicle(name,w,h,l,color,cabin):
    van=name in ('service','courier','bus')
    r=.34 if not van else .39
    sill=.53*h if not van else .46*h
    box(0,(sill+.27)/2,0,w,sill-.27,l,color)
    box(0,.35,0,w+.03,.18,l+.04,dark)
    z=-(1-cabin)*l*.32
    box(0,(sill+h)/2,z,w*.98,h-sill,l*cabin,glass,taper=.95 if van else .73,shift=-.06*l if not van else 0)
    box(0,h,z-(0 if van else .06*l),w*(.95 if van else .73),.075,l*cabin*(.95 if van else .73),color)
    if name in ('service','courier'):
        box(0,(sill+h)/2,-l*.174,w,h-sill,l*.65,color)
        box(0,1,-l*.501,.028,h-.35,.05,dark)
    for i in (-1,1):
        for j in (-1,1):
            node='wheel_'+('F' if j==1 else 'R')+('L' if i==1 else 'R')
            x,z1=i*(w*.5-.09),j*l*.328
            pivots[node]=[x,r,z1]
            drum(x,r,z1,r,.235,dark,node,True)
            drum(x+i*.12,r,z1,r*.61,.025,steel,node,True)
            drum(x+i*.14,r,z1,r*.23,.022,dark,node,True)
        box(i*w*.34,sill*.8,l*.5,w*.22,.14,.08,ivory,'headlight')
        box(i*w*.43,sill*.6,l*.5,.1,.07,.07,'f08b24','indicator')
        box(i*w*.38,sill*.75,-l*.5,.19,.23,.075,red,'tail_light')
        box(i*w*.51,sill+.16,l*.21,.19,.13,.12,dark)
        for k in range(6 if name=='bus' else 1):
            box(i*w*.475,(sill+h)/2,z+(k-2.5)*1.32 if name=='bus' else z,.06,h-sill,.09,color)
        if name=='service':
            box(i*w*.5,h*.68,-.81,.035,.56,2.52,dark)
            lettering(i,w*.5+.021,h*.68,-.81)
            box(i*.59,h+.13,-.41,.06,.12,3.54,steel)
            for k in range(9):box(0,h+.14,k*.38-1.95,1.15,.06,.06,steel)
            box(i*w*.5,sill*.94,.92,.05,.055,.27,dark)
            box(i*w*.5,.57,-.72,.05,.12,2.94,dark)
    if name=='service':
        box(0,1.42,-l/2-.022,1.86,.47,.03,dark)
        lettering(0,0,1.42,-l/2-.045)
        box(0,.84,-l/2-.025,.7,.21,.045,dark)
        for side in (-1,1):
            box(side*.85,.95,-l/2-.03,.13,.44,.08,red,'tail_light')
            box(side*.84,1.74,-l/2-.02,.13,.1,.07,steel)
            box(side*.25,.99,-l/2-.035,.22,.07,.07,dark)
    box(0,.84 if name=='service' else .5,-l*.5-(.035 if name=='service' else 0),.52,.13,.08,ivory,'plate')
    box(0,sill*.7,l*.505,w*.43,.18,.07,dark)
    box(0,sill+.03,l*.22,w*.8,.11,.21,dark,'dash')
    drum(-.36,sill+.18,l*.17,.15,.035,dark,'steering',True)
    if name=='taxi':box(0,h+.13,0,.52,.2,.29,gold)
    if name in ('pickup','utility'):
        box(0,sill,-l*.34,w*.85,.04,l*.28,dark)
        for s in (-1,1):box(s*w*.47,sill+.09,-l*.34,.09,.2,l*.3,color)
    export(name,'vehicles')

for spec in [('city',1.64,1.45,3.46,red,.69),('roadster',1.62,1.18,3.43,'e2ad36',.44),
             ('compact',1.695,1.49,4.06,'28497d',.73),('coupe',1.94,1.27,4.69,'5697af',.58),
             ('saloon',1.8,1.46,4.6,steel,.61),('suv',1.87,1.72,4.57,green,.78),
             ('courier',1.86,1.97,4.55,'cd6333',.9),('pickup',1.89,1.82,5.1,'875045',.44),
             ('taxi',1.82,1.53,4.6,ivory,.62),('utility',1.95,1.95,5.36,gold,.5),
             ('estate',1.82,1.5,4.7,'6b757b',.79),('bus',2.52,3.13,10.5,'51afaa',.99),
             ('service',1.9,2.075,4.42,'ffffff',.9)]:
    vehicle(*spec)

for style in ['dome','bell','gate','bastion','shelter','bench','kiosk','planter','rubble','solar','quay','ramp','boat','fountain']:
    if style in ('dome','bell'):
        box(0,5,0,13,10,16,stone)
        for s in (-1,1):
            box(s*5,7,7,3,14,3,ivory)
            box(s*5,11.8,8.52,1.4,2.8,.12,dark)
            drum(s*5,14.8,7,1.6,1.6,red,top=.35)
        drum(0,12,0,5,4,ivory)
        for i in range(6):drum(0,14.5+i,0,5-i*.76,1,red if style=='dome' else stone,top=(5-(i+1)*.76)/(5-i*.76))
        box(0,2.5,8,3,5,.25,green)
        box(0,20.7,0,.16,1.5,.16,dark)
        box(0,20.9,0,1,.14,.14,dark)
    elif style in ('gate','bastion','quay'):
        h={'gate':8,'bastion':12,'quay':1.2}[style]
        box(0,h/2,0,17,h,6,stone,taper=.84)
        box(0,h,0,15,.48,5.5,ivory)
        if style=='gate':box(0,3,2.8,4,6,.45,dark)
        else:
            for i in range(6):box(i*2.6-6.5,h+.55,2,.8,.78,.7,dark if style=='quay' else stone)
    elif style in ('bench','shelter','kiosk'):
        for s in (-1,1):box(s*.88,.24,0,.12,.48,.5,dark)
        box(0,.5,0,2,.12,.6,green)
        box(0,.78,-.26,2,.5,.1,green)
        if style!='bench':
            box(0,1.25,-.6,3,2.5,.14,glass)
            box(0,2.5,0,3.4,.15,1.7,red)
            for s in (-1,1):box(s*1.48,1.25,0,.08,2.5,1.3,steel)
        if style=='kiosk':box(0,.56,.47,3,1.12,.48,stone)
    elif style=='planter':
        drum(0,.3,0,.53,.6,red,top=1.2)
        for i in range(5):drum(.3*math.sin(i*2),1,.3*math.cos(i*2),.23,.9+.14*i,green,top=.22)
    elif style=='rubble':
        for j in range(4):
            for i in range(10):box(i*.49-2.25+j%2*.18,j*.22+.11,0,.47,.21,.53,[ivory,stone,'b49970'][(i+j)%3],taper=.86)
    elif style=='solar':
        for i in range(4):
            box(i-1.5,.5,0,.1,1,.1,steel)
            box(i-1.5,1,0,.96,.08,2,glass)
    elif style=='ramp':box(0,.65,0,3,1.3,4,steel,taper=.45,shift=-1.1)
    elif style=='boat':
        box(0,.58,0,2,1.15,5.7,'308aaa',taper=1.35)
        box(0,1.19,0,2.76,.17,7.8,gold)
        box(0,1.8,0,1.83,1.13,2.9,ivory)
        box(0,2,0,1.91,.54,3,glass)
    else:
        drum(0,.32,0,3,.64,stone)
        drum(0,.65,0,2.8,.05,'51afaa')
        drum(0,1.66,0,.5,2,ivory,top=.48)
        drum(0,2.61,0,1,.24,stone)
    export(style,'street')
registry.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n')
