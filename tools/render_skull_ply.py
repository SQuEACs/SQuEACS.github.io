# Renders a side view of a skull PLY (binary, from trimesh) to a PNG with a simple numpy z-buffer.
# Usage: python3 tools/render_skull_ply.py in.ply out.png <flipX 1|-1> <flipY 1|-1> <axes e.g. 0,2,1> [width]
import numpy as np, sys
from PIL import Image
def load(p):
    b=open(p,'rb').read(); h=b.index(b'end_header\n')+11
    hdr=b[:h].decode(); nv=int(hdr.split('element vertex ')[1].split()[0]); nf=int(hdr.split('element face ')[1].split()[0])
    v=np.frombuffer(b,dtype='<f4',count=nv*3,offset=h).reshape(-1,3).astype(float)
    f=np.frombuffer(b,dtype=np.dtype([('n','u1'),('i','<i4',3)]),count=nf,offset=h+nv*12)['i']
    return v,f
def render(p,out,sx=1,sy=1,W=900,axes=(0,2,1)):
    v,f=load(p); v=v-v.mean(0)
    u,s,vt=np.linalg.svd(v,full_matrices=False); P=v@vt.T  # columns: principal axes
    X=P[:,axes[0]]*sx; Y=P[:,axes[1]]*sy; Z=P[:,axes[2]]
    pad=0.04; sc=W*(1-2*pad)/(X.max()-X.min()); H=int((Y.max()-Y.min())*sc+2*pad*W)
    px=(X-X.min())*sc+pad*W; py=(Y.max()-Y)*sc+pad*W; pz=Z
    tri=np.stack([px[f],py[f],pz[f]],-1)
    n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); 
    # world normal for shading
    w3=np.stack([X,Y,Z],-1); wn=np.cross(w3[f[:,1]]-w3[f[:,0]],w3[f[:,2]]-w3[f[:,0]]); wn/=np.linalg.norm(wn,axis=1,keepdims=True)+1e-12
    L=np.array([-0.4,0.6,0.7]); L/=np.linalg.norm(L)
    shade=np.abs(wn@L)
    zb=np.full((H,W),-1e9); img=np.zeros((H,W,4))
    for t,sh in zip(tri,shade):
        x0,x1=int(max(0,np.floor(t[:,0].min()))),int(min(W-1,np.ceil(t[:,0].max())))
        y0,y1=int(max(0,np.floor(t[:,1].min()))),int(min(H-1,np.ceil(t[:,1].max())))
        if x1<x0 or y1<y0: continue
        xs,ys=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
        (ax,ay,az),(bx,by,bz),(cx,cy,cz)=t
        d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if abs(d)<1e-9: continue
        l1=((by-cy)*(xs-cx)+(cx-bx)*(ys-cy))/d; l2=((cy-ay)*(xs-cx)+(ax-cx)*(ys-cy))/d; l3=1-l1-l2
        m=(l1>=-1e-6)&(l2>=-1e-6)&(l3>=-1e-6)
        z=l1*az+l2*bz+l3*cz
        sub=zb[y0:y1+1,x0:x1+1]; m&=z>sub
        sub[m]=z[m]
        c=np.array([0.93,0.91,0.85])*(0.28+0.72*sh)
        img[y0:y1+1,x0:x1+1][m]=np.append(c,1)
    Image.fromarray((img*255).astype('uint8'),'RGBA').save(out)
p=sys.argv[1]; o=sys.argv[2]; sx=int(sys.argv[3]); sy=int(sys.argv[4]); ax=tuple(int(a) for a in sys.argv[5].split(','))
render(p,o,sx,sy,W=int(sys.argv[6]) if len(sys.argv)>6 else 500,axes=ax)
