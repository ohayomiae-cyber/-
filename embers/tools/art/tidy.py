"""메인보스의 그림체를 주인공·중간보스와 맞춘다. 받은 원본(ref*.png, 공격 스물네 장)은 그대로 두고, 정리한 그림을 clean*.png 로 따로 저장한다.
주름·머리카락·볏짚의 결을 따라서만 색을 고르게 한 뒤(flow), 스무 색 안팎으로 묶고(palette), 외톨이 도트를 이웃 색에 합친다(merge). 얼굴·관·손·무기의 도트는 원본 그대로 지킨다.
그림 빌드(build.py)에서는 부르지 않는다. 원본을 바꿨을 때만 `python3 tidy.py demeter` 처럼 한 번 돌린다(scipy 필요)."""
import os, sys
import numpy as np, warnings; warnings.filterwarnings('ignore')
from PIL import Image
from scipy import ndimage as nd
from scipy.cluster.vq import kmeans2
def lab(c):
    c=np.asarray(c,float)/255; c=np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92); M=np.array([[.4124,.3576,.1805],[.2126,.7152,.0722],[.0193,.1192,.9505]]); x=c@M.T/np.array([.95,1,1.089]); f=np.where(x>.008856,np.cbrt(x),7.787*x+16/116); return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
HERE=os.path.dirname(os.path.abspath(__file__)); hx=lambda s:[int(s[i:i+2],16) for i in (0,2,4)]; OUT='170f1a'
def load(n):
    a=np.array(Image.open(f'{HERE}/src/{n}.png').convert('RGBA')); a[a[...,3]<128]=0; a[a[...,3]>0,3]=255; return a
def save(n,a): Image.fromarray(a).save(f'{HERE}/src/{n}.png'); print(n,'외톨이 도트 %.1f%%, %d색'%lonely(a))
def ext(L,m):
    i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); return L[i[0],i[1]]
def tangent(L,sig=1.6):
    J=[0,0,0]
    for c in range(3): gx,gy=nd.gaussian_filter(L[...,c],.8,order=(0,1)),nd.gaussian_filter(L[...,c],.8,order=(1,0)); J=[J[0]+gx*gx,J[1]+gx*gy,J[2]+gy*gy]
    a,b,d=[nd.gaussian_filter(j,sig) for j in J]; t=.5*np.arctan2(2*b,a-d); coh=np.sqrt((a-d)**2+4*b*b)/(a+d+1e-6); return -np.sin(t),np.cos(t),coh
def flow(im,L_=4,rng=16,it=2,sig=1.6):
    m=im[...,3]>0; L=ext(lab(im[...,:3]),m); H,W=m.shape; Y,X=np.mgrid[:H,:W].astype(float)
    for _ in range(it):
        tx,ty,coh=tangent(L,sig); acc=L.copy(); w=np.ones(m.shape)
        for sg in (1,-1):
            x,y,dx,dy=X.copy(),Y.copy(),tx*sg,ty*sg
            for k in range(1,int(L_*2)+1):
                x=x+dx*.5; y=y+dy*.5; xi,yi=np.clip(np.rint(x),0,W-1).astype(int),np.clip(np.rint(y),0,H-1).astype(int); s=L[yi,xi]
                g=np.exp(-(k/2/L_)**2*1.2)*np.exp(-((s-L)**2).sum(-1)/(2*rng*rng))*m[yi,xi]; acc+=s*g[...,None]; w+=g
                nx,ny=tx[yi,xi],ty[yi,xi]; q=np.sign(nx*dx+ny*dy); q[q==0]=1; dx,dy=nx*q,ny*q
        L=acc/w[...,None]
    return L,m
S3=np.array([1,1.5,1.5])
def palette(Ls,rgbs,k,seed=3):
    P=np.concatenate(Ls)*S3; R=np.concatenate(rgbs); cen,_=kmeans2(P,k,minit='++',iter=80,seed=seed); j=((P[:,None]-cen[None])**2).sum(-1).argmin(1); keep=[q for q in range(k) if (j==q).any()]
    return cen[keep],np.array([np.median(R[j==q],0) for q in keep])
def merge(idx,m,cl,small,keep=None,far=.04):
    k=len(cl)
    for size in range(2,small+1):
        for j in range(k):
            l,n=nd.label(idx==j)
            if not n: continue
            cnt=nd.sum(idx==j,l,range(1,n+1)); bx=nd.find_objects(l)
            for q in np.where(cnt<size)[0]+1:
                sy,sx=bx[q-1]; sl=(slice(max(0,sy.start-1),sy.stop+1),slice(max(0,sx.start-1),sx.stop+1)); p=l[sl]==q
                if keep is not None and (p&keep[sl]).any(): continue
                r=nd.binary_dilation(p)&~p&m[sl]; v=idx[sl][r]
                if len(v): u,c=np.unique(v,return_counts=True); sc=c/c.sum()-np.linalg.norm(cl[u]-cl[j],axis=1)*far; idx[sl][p]=u[sc.argmax()]
    return idx
def tidy(im,cen,rgb,small=5,keep=None,ink='170f1a',edge=True,**kw):
    L,m=flow(im,**kw); idx=np.full(m.shape,-1); idx[m]=(((L[m]*S3)[:,None]-cen[None])**2).sum(-1).argmin(1); idx=merge(idx,m,lab(rgb),small,keep); o=np.zeros_like(im); o[m,:3]=np.clip(rgb[idx[m]],0,255); o[m,3]=255
    if keep is not None: q=keep&m; o[q]=im[q]
    if edge: e=m&~nd.binary_erosion(m,border_value=0); o[e,:3]=[int(ink[i:i+2],16) for i in (0,2,4)]
    return o
def lonely(im):
    m=im[...,3]>0; key=(im[...,0].astype(int)<<16)|(im[...,1].astype(int)<<8)|im[...,2]; key[~m]=-1; n=0; t=0
    for c in np.unique(key[m]): l,k=nd.label(key==c); n+=(nd.sum(key==c,l,range(1,k+1))==1).sum()
    return n/m.sum()*100,len(np.unique(key[m]))
def line(a,c,pts,on):
    for p,q in zip(pts,pts[1:]):
        n=int(max(abs(q[0]-p[0]),abs(q[1]-p[1]),1))
        for i in range(n+1):
            x,y=int(round(p[0]+(q[0]-p[0])*i/n)),int(round(p[1]+(q[1]-p[1])*i/n))
            if on[y,x]: a[y,x]=list(c)+[255]

def demeter1():
    a=load('demeter/ref1'); H,W=a.shape[:2]; Y,X=np.mgrid[:H,:W]; m=a[...,3]>0
    is_=lambda i,*c: np.any([(i[...,:3]==hx(q)).all(-1) for q in c],0)&(i[...,3]>0)
    box=lambda x0,y0,x1,y1:(X>=x0)&(X<x1)&(Y>=y0)&(Y<y1)
    INK=OUT; F,_=flow(a,L_=4,rng=18); cen,rgb=palette([F[m]],[a[m][:,:3].astype(float)],20); u=tidy(a,cen,rgb,4,edge=False,L_=4,rng=18)          # 외곽선을 두르기 전
    o=u.copy()
    # 흰 옷: 자글자글한 살구색을 그늘색 하나로
    cloth=(box(36,55,56,142)|box(47,31,64,50)|box(17,100,30,144))
    o[cloth&is_(o,'bd8065')]=hx('bba58c')+[255]; o[cloth&is_(o,'f5d2a8','edbd70','ce954c')&~box(17,134,30,144)]=hx('ecd8b6')+[255]; o[box(36,116,46,142)&is_(o,'d79965','a06543')]=hx('977c65')+[255]
    L=lambda c,*p: line(o,hx(c),p,m)
    # 금실 두 줄과 주름
    L('edbd70',(50,73),(34,89)); L('ce954c',(50,74),(34,90)); L('977c65',(50,77),(47,80),(40,87)); L('edbd70',(41,99),(49,106)); L('ce954c',(41,100),(49,107)); L('edbd70',(46,120),(41,125)); L('ce954c',(46,121),(41,126))
    L('bba58c',(50,35),(54,40),(58,46)); L('bba58c',(54,34),(58,37),(61,41)); L('977c65',(57,46),(60,46))
    # 원본 도트 그대로 두는 곳: 얼굴과 관, 두 손, 낫날, 어깨 장식, 망토의 금줄
    keep=box(40,9,60,28)|(Y<16)|box(26,75,34,89)|box(69,42,98,72)|box(40,29,46,35)|((box(6,97,26,112)|box(6,120,20,136)|box(65,113,73,125))&(a[...,0].astype(int)-a[...,2]>40))
    keep&=m; o[keep]=a[keep]
    o[0]=0; m=o[...,3]>0
    o[box(17,134,30,144)&is_(o,'edbd70','f5d2a8','d79965','ce954c','bd8065','ecd8b6')]=hx('ecd8b6')+[255]
    L('edbd70',(18,136),(27,138)); L('ce954c',(18,137),(27,139)); L('ce954c',(17,140),(27,142))
    # 외곽선: 얼굴·관·낫·가는 머리카락은 도트를 지키고 바깥에, 나머지는 가장자리 한 칸에. 머리카락 사이로 뚫린 구멍에는 두르지 않는다
    f=nd.binary_fill_holes(m); e=m&~nd.binary_erosion(f,border_value=0); thin=m&~nd.binary_opening(m,np.ones((3,3)))&(X<34); outer=(Y<27)&(X>30)|(X>=68)
    b=o.copy(); b[e&~outer&~thin]=hx(INK)+[255]; ring=nd.binary_dilation(m)&~m&outer&f|nd.binary_dilation(f)&~f&outer; b[ring]=hx(INK)+[255]
    save('demeter/clean1',b)
def demeter2():
    """볏짚 거신: 공격 스물네 장과 서 있는 한 장이 같은 색을 쓴다"""
    N=['sweep','thresh','wheel','harvest']; S={n:load('demeter/'+n) for n in N}; r=load('demeter/ref2'); kw=dict(L_=5,rng=20); Ls,Rs=[],[]
    for a in [S[n][:,i*300:i*300+300] for n in N for i in (0,3)]+[r]: L,m=flow(a,**kw); Ls.append(L[m][::3]); Rs.append(a[m][::3,:3].astype(float))
    cen,rgb=palette(Ls,Rs,18); kw=dict(L_=7,rng=13,sig=1.1)
    for n in N: save('demeter/'+n+'_c',np.concatenate([tidy(S[n][:,i*300:i*300+300],cen,rgb,5,**kw) for i in range(6)],1))
    import demeter as d; save('demeter/melt_c',np.concatenate([d.do2_loose(1)*0]+[tidy(d.do2_loose(i),cen,rgb,7,L_=6,rng=26,sig=1.4) for i in (1,2,3)],1))
    save('demeter/clean2',tidy(r,cen,rgb,5,**kw))
def apollo2():
    """태양의 아폴론: 원본에 쓰인 서른두 색을 그대로 두고, 날개깃과 옷 안쪽에 튄 잔점만 결을 따라 걷어 낸다. 얼굴 · 월계관 · 후광 · 두 손 · 활 · 옷의 금줄은 원본 도트"""
    a=load('apollo/ref2'); H,W=a.shape[:2]; Y,X=np.mgrid[:H,:W]; m=a[...,3]>0; u,c=np.unique(a[m][:,:3],axis=0,return_counts=True); P=u[c>=20].astype(float); box=lambda x0,y0,x1,y1:(X>=x0)&(X<x1)&(Y>=y0)&(Y<y1)
    gold=(a[...,0].astype(int)-a[...,2]>95)&(a[...,1]>66); keep=box(76,8,123,57)&~((X<88)&(Y<36))|box(66,44,80,73)|(X>133)|box(80,52,126,96)&gold|(box(92,86,106,112)|box(40,100,92,118))&gold
    save('apollo/clean2',tidy(a,lab(P)*S3,P,3,keep,edge=False,L_=3,rng=12,sig=1.1))
JOBS=dict(demeter=(demeter1,demeter2),apollo=(apollo2,))
if __name__=='__main__':
    for n in sys.argv[1:] or JOBS: [j() for j in JOBS[n]]
