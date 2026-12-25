# Packs the sprite sheets of a finished copy of the game: python3 tools/px/pack.py ASSETS_DIR
# Reads art.js and the PNG sheets. Writes one .px file per batch, checks that every dot comes back the same, and rewrites art.js with a compact picture table.
import json,struct,subprocess,sys,os,hashlib,math
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))
AB=''.join(chr(c) for c in range(35,127) if c not in (39,92,96)); N=len(AB); L=N-6   # letters that need no escaping
def num(v):   # a whole number as one letter if it is small, else two or three. js/px.js: nums()
    z=v*2 if v>=0 else -v*2-1
    if z<L: return AB[z]
    z-=L
    if z<3*N: return AB[L+z//N]+AB[z%N]
    z-=3*N; assert z<3*N*N,v; return AB[L+3+z//(N*N)]+AB[z//N%N]+AB[z%N]
near=lambda x:math.floor(x+.5); milli=lambda p:int(p*1000+.5)
def batch(d,name,files,pages,spr,only):
    """One file of pictures. The table says, for each name, how many frames and sizes; then each picture's width, height and foot, as the difference from a guess."""
    ims={pages.index(f):Image.open(f'{d}/{f}') for f in files}; assert all(im.mode=='P' for im in ims.values()); raw={p:im.tobytes() for p,im in ims.items()}
    names=[]; head=''; col=['']*4; dup=[]; odd=[]; uneven={}; Q=[]; seen={}; rec=[]; dots=[]; at=0; n=0
    for nm,fr in spr.items():
        if nm not in only: continue
        assert ' ' not in nm; K=max(map(len,fr)); qs=[milli(z[7]) for z in max(fr,key=len)]; names.append(nm)
        if qs not in Q: Q.append(qs)
        head+=num(len(fr))+num(K)+num(Q.index(qs)); ids={}
        if any(len(f)!=K for f in fr): uneven[nm]=[len(f) for f in fr]
        for k in range(K):
            for f,sz in enumerate(fr):
                if k>=len(sz): continue
                p,x,y,w,h,ax,ay,ppf=sz[k]; assert p in ims and w and h; q=milli(ppf); key=(p,x,y)
                if q!=qs[k]: odd+=[n,q]
                if k: a=sz[0]; r=q/milli(a[7]); guess=(near(a[3]*r),near(a[4]*r),near(a[5]*r),near(a[6]*r))
                elif f: a=fr[f-1][0]; guess=(a[3],a[4],(w>>1)+a[5]-(a[3]>>1),h+a[6]-a[4])
                else: guess=(0,0,w>>1,h)
                for i,(v,g) in enumerate(zip((w,h,ax,ay),guess)): col[i]+=num(v-g)
                if key in seen: dup+=[n,seen[key][0]]; ids[k,f]=seen[key][1]
                else:
                    par=ids.get((k-1,f),-1); prv=next((ids[k,g] for g in range(f-1,-1,-1) if (k,g) in ids),-1); ids[k,f]=len(rec); seen[key]=(n,len(rec)); rec.append([at,w,h,ax,ay,q,par,prv]); W=ims[p].size[0]
                    dots+=[raw[p][(y+j)*W+x:(y+j)*W+x+w]+b'\0' for j in range(h)]+[bytes(w+1)]; at+=(w+1)*(h+1)
                n+=1
    t=f'/tmp/_px_{name}'; dots=b''.join(dots); assert len(dots)==at
    with open(t,'wb') as f: f.write(struct.pack('<i',at)+dots+struct.pack('<i',len(rec))); [f.write(struct.pack('<8i',*r)) for r in rec]
    subprocess.run([HERE+'/px',t,f'{d}/{name}.px'],check=True); os.remove(t); b=open(f'{d}/{name}.px','rb').read()
    return dict(f=f'{name}.px?v={hashlib.sha256(b).hexdigest()[:8]}',n=len(b),names=' '.join(names),q=Q,t=[head,*col],dup=dup,odd=odd,uneven=uneven)
def cut(spr,lo,hi,parts):
    """The names on pages lo to hi, in as many batches as asked, with about as many dots in each: a phone unpacks them side by side."""
    L=[(nm,sum({tuple(z[:3]):z[3]*z[4] for f in fr for z in f}.values())) for nm,fr in spr.items() if lo<=fr[0][0][0]<hi]; tot=sum(n for _,n in L); out=[[] for _ in range(parts)]; at=0
    for nm,n in L: out[min(parts-1,int((at+n/2)*parts/tot))].append(nm); at+=n
    return out
def main(d):
    s=open(f'{d}/art.js').read(); i,j=s.index('{'),s.rindex('}')+1; A=json.loads(s[i:j]); was=now=0; gone=[]
    def sheets(T,groups):
        nonlocal was,now; px=[]
        for name,files,parts in groups:
            lo=T['pages'].index(files[0])
            for i,only in enumerate(cut(T['spr'],lo,lo+len(files),parts)): px.append(batch(d,name+(str(i+1) if parts>1 else ''),files,T['pages'],T['spr'],set(only)))
        assert sorted(n for q in px for n in q['names'].split(' '))==sorted(T['spr'])
        was+=sum(T['bytes']); now+=sum(q['n'] for q in px); gone.extend(T['pages']); T['px']=px; del T['pages'],T['bytes'],T['spr']
    P=A['pages']; assert P==['cast0.png','cast1.png','world0.png','world1.png','city0.png','ui0.png'],P
    sheets(A,[('cast',P[:2],2),('world',P[2:4],2),('city',P[4:],1)]); sheets(A['late'],[('map',A['late']['pages'],1)])
    for k,v in A['packs'].items(): sheets(v,[(k,v['pages'],1)])
    for f in gone: os.remove(f'{d}/{f}')
    t=s[:i]+json.dumps(A,separators=(',',':'),ensure_ascii=False)+s[j:]; open(f'{d}/art.js','w').write(t); print(f'sheets: {was/1024:.0f} KB as PNG, {now/1024:.0f} packed ({100*now/was:.0f}%), every dot checked | picture table: {len(s)/1024:.0f} KB, now {len(t)/1024:.0f}'); return was,now
if __name__=='__main__': main(sys.argv[1])
