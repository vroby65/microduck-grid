"""Convert upstream MJCF + binary STL into indexed geometry. No robot redesign.
Usage: python tools/extract-microduck.py <microduck_rl checkout> <output JSON>
Requires NumPy. Mesh optimization and packing follow in pack-microduck.mjs.
"""
import base64, json, struct, sys, re, subprocess
from pathlib import Path
import xml.etree.ElementTree as ET
import numpy as np
repo=Path(sys.argv[1]); directory=repo/'src/mjlab_microduck/robot/microduck'
root=ET.parse(directory/'robot_walk.xml').getroot()
nums=lambda s,default: [float(x) for x in (s or default).split()]
def transform(e):return {'p':nums(e.get('pos'),'0 0 0'),'q':nums(e.get('quat'),'1 0 0 0')}
def body(b):
 return dict(n=b.get('name'),**transform(b),j=[dict(n=j.get('name'),a=nums(j.get('axis'),'0 0 1'),p=nums(j.get('pos'),'0 0 0'),range=nums(j.get('range'),'-3.1416 3.1416'))for j in b.findall('joint')],g=[dict(mesh=g.get('mesh'),m=g.get('material'),**transform(g))for g in b.findall('geom')if g.get('class')=='visual' and g.get('type')=='mesh'],c=[body(c)for c in b.findall('body')])
rig=body(root.find('./worldbody/body'))
materials={m.get('name'):nums(m.get('rgba'),'0.8 0.8 0.8 1')for m in root.findall('./asset/material')}
scene=ET.parse(directory/'scene_walk.xml').getroot();stand=next(k for k in scene.findall('./keyframe/key')if k.get('name')=='STAND')
angles=nums(stand.get('ctrl'),'');joints=root.findall('.//body/joint');assert len(angles)==len(joints)
home={j.get('name'):a for j,a in zip(joints,angles)}
meshes={}
for m in root.findall('./asset/mesh'):
 path=directory/'assets'/m.get('file');raw=path.read_bytes();n=struct.unpack_from('<I',raw,80)[0]
 dtype=np.dtype([('normal','<f4',(3,)),('vertices','<f4',(3,3)),('attr','<u2')]);tri=np.frombuffer(raw,offset=84,count=n,dtype=dtype)
 # Weld exact CAD vertices; rounding removes float noise below 0.1 micrometers.
 positions,indices=np.unique(np.round(tri['vertices'].reshape(-1,3),7),axis=0,return_inverse=True)
 meshes[path.stem]={'p':base64.b64encode(positions.astype('<f4').tobytes()).decode(),'i':base64.b64encode(indices.astype('<u4').tobytes()).decode(),'originalTriangles':n}
 print(path.name,n,'triangles',len(positions),'vertices')
commit=subprocess.check_output(['git','-C',str(repo),'rev-parse','HEAD'],text=True).strip()
out={'source':'https://github.com/pollen-robotics/microduck_rl','commit':commit,'license':'CC-BY-NC-SA-4.0','copyright':'Pollen Robotics','rig':rig,'materials':materials,'home':home,'meshes':meshes}
Path(sys.argv[2]).write_text(json.dumps(out,separators=(',',':')))
print('Exported',len(meshes),'meshes;',len(joints),'joints; commit',commit)
