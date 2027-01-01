// lets solid yarn follow the hook, step by tiny step: node march.cjs kind out.json. The settings used are in README.md here
const {relax,T}=require('./rest.cjs'),{plan,W,MOVES,seg}=require('./plan.cjs');const kind=process.argv[2],h=T[kind].h,flat=kind==='chain';
const FW=+(process.env.FW||.06),AW=+(process.env.AW||.2),YS=+(process.env.YS||.02),RW=+(process.env.RW||.1),WD=+(process.env.WD||.008),SUBS=+(process.env.SUBS||108),IT=+(process.env.IT||9),EVERY=+(process.env.EVERY||2),STITCHES=+(process.env.ROUNDS||3),D=.186;
const rest=relax(kind),S=rest.S,N=rest.X.length,m=N/S;const parts=[];{let o=0;T[kind].parts.forEach((p,i)=>{parts.push({i,from:o*S,n:p.length*S,loop:p.length===9});o+=p.length})}const last=parts.length-1;
const lay=p=>flat?[-p[0],p[1]*.57-p[2]*.82,p[1]*.82+p[2]*.57]:[-p[0],p[1],p[2]];
const fin=rest.X.map(lay),finAt=(c,j)=>[fin[j][0]-c*W,fin[j][1],fin[j][2]]; // c: 0 this stitch, -1 the one before
const TAIL=28,B=4,WN=B*N+TAIL; // stitches -3..0
const X=[],V=[],F=[];const idx=(c,j)=>(c+3)*N+j;
for(let c=-3;c<=0;c++)for(let j=0;j<N;j++){X.push(finAt(c,j));V.push([0,0,0])}
// the row below: its nearest stitches may be nudged
const Y=[],Y0=[];if(!flat)for(let q=-2;q<=3;q++)for(let j=0;j<N;j++){const p=rest.X[j];Y0.push([-W/2+q*W+p[0],p[1]-h,-p[2],q])}for(const p of Y0)Y.push(p.slice());
// and the row under that, which stays put
const Z=[];if(!flat&&h<.8)for(let q=-2;q<=3;q++)for(const p of rest.X)Z.push([q*W-p[0],p[1]-2*h,p[2]]);
const FINE=+(process.env.FINE||2);const frames=[];let G;
function start(){const P=plan(kind,0,0);G=P.G;const r=P.rings[0],f=parts[last].from;for(let j=0;j<parts[last].n;j++){const i=j/S,w=Math.min(1,Math.max(0,Math.min(i/2,(8-i)/2)));const p=X[idx(-1,f+j)],q=r.at(i);for(let k=0;k<3;k++)p[k]+=(q[k]-p[k])*w}
 const A=X[idx(-1,N-1)],n=N+TAIL;for(let j=0;j<n;j++){const q=(j+1)/(n+1);X[idx(0,j)]=[0,1,2].map(k=>A[k]+(G[k]-A[k])*q);V[idx(0,j)]=[0,0,0]}}
const GO=+(process.env.GO||.5),DEEP=+(process.env.DEEP||3),CON=+(process.env.CON||.4),TEN=+(process.env.TEN||.26);
const SKIN=+(process.env.SKIN||.1);const C=.24,K=(x,y,z)=>(x+99)*40000+(y+99)*200+z+99;
function iterate(P,c,damp){
 // targets
 const tg=new Array(WN).fill(null);
 for(let s=-2;s<=0;s++)for(const p of parts){const done=s<0||P.made(p.loop?p.i:p.i+1),act=s===0&&P.which===(p.loop?p.i:p.i+1)&&P.what==='draw';const r=P.rings.find(r=>s===0?r.i===p.i&&p.loop:s===-1&&r.i===-1&&p.i===last);
  for(let j=0;j<p.n;j++){const i=j/S,n=idx(s,p.from+j),f=finAt(s,p.from+j);let list=[];
   if(r){const on=i>=2&&i<=6,edge=i<2?i/2:(8-i)/2;if(on)list.push([r.at(i),(r.passing?Math.min(.2,RW):r.active?AW:RW)*r.w*(1-r.drop)]);const wf=r.active?.05*P.settle*(i<1||i>7?1:0):(i<.6||i>7.4)&&!(s===0&&T[kind].wrapFree)?.05:0;const wd=r.drop===1&&s===0?.06:(WD+(.06-WD)*seg(P.t,.72,1))*r.drop;
     const isWrap=s===0&&kind!=='single'&&p.i===1&&!r.active;list.push([f,isWrap&&!r.drop?0:Math.max(wf,wd)])}
   else if(done)list.push([f,s<0?FW:.06]);else if(act)list.push([f,.05*P.settle]);
   tg[n]=list}}
 // who is near whom
 // places to test along each strand, closer together than half a yarn's width even where a loop is stretched
 const pts=[],own=[];const spread=(A,from,to,base)=>{for(let i=from;i<to;i++){const p=A[i],q=i+1<to?A[i+1]:null,l=q?Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]):0,n=q&&l<1.5?Math.max(1,Math.ceil(l/.09)):1;for(let e=0;e<n;e++){const f=e/n;pts.push(f?[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f,p[2]+(q[2]-p[2])*f]:p);own.push([base+i,f])}}};
 spread(X,0,WN,0);const nX=pts.length;spread(Y,0,Y.length,WN);const nY=pts.length;for(const p of Z){pts.push(p);own.push(null)}
 const g=new Map();pts.forEach((p,j)=>{const k=K(Math.floor(p[0]/C),Math.floor(p[1]/C),Math.floor(p[2]/C)),a=g.get(k);a?a.push(j):g.set(k,[j])});
 const L=[0];for(let i=1;i<WN;i++)L[i]=L[i-1]+Math.hypot(X[i][0]-X[i-1][0],X[i][1]-X[i-1][1],X[i][2]-X[i-1][2]);const LY=[0];for(let i=1;i<Y.length;i++)LY[i]=LY[i-1]+Math.hypot(Y[i][0]-Y[i-1][0],Y[i][1]-Y[i-1][1],Y[i][2]-Y[i-1][2]);
 const free_=new Uint8Array(WN);const dX=X.map(()=>[0,0,0]),dY=Y.map(()=>[0,0,0]);
 const give=(o,vx,vy,vz,f)=>{if(!o)return;const [i,e]=o;for(const [n,w] of [[i,1-e],[i+1,e]])if(w){const t=n<WN?dX[n]:dY[n-WN];if(t){t[0]+=vx*f*w;t[1]+=vy*f*w;t[2]+=vz*f*w}}};
 for(let m=0;m<nX;m++){const o=own[m],past=o[0]<N,p=pts[m],lm=L[o[0]]+(o[1]?o[1]*(L[o[0]+1]-L[o[0]]):0),x=Math.floor(p[0]/C),y=Math.floor(p[1]/C),z=Math.floor(p[2]/C);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let e=-1;e<2;e++){const cell=g.get(K(x+a,y+b,z+e));if(cell)for(const j of cell){const w=own[j];if(past&&j<nX)continue;if(j<nX){const lj=L[w[0]]+(w[1]?w[1]*(L[w[0]+1]-L[w[0]]):0);if(Math.abs(lj-lm)<.42)continue}const q=pts[j],vx=p[0]-q[0],vy=p[1]-q[1],vz=p[2]-q[2],d=Math.hypot(vx,vy,vz);if(d<c){const f=(c-d)/(d+1e-9)*CON*(1+DEEP*(1-d/c));give(o,vx,vy,vz,f);if(j>=nX)give(w,-vx,-vy,-vz,f)}}}}
 for(let i=N;i<WN;i++){const p=X[i];
  const A=X[i-1],A2=X[i-2],Bn=i+1<WN?X[i+1]:G,B2=i+2<WN?X[i+2]:G,free=i>=3*N&&!(tg[i]||[]).some(t=>t[1]>.01),ten=free?.42:.05;
  free_[i]=free?1:0;const pull=tg[i]||[];
  for(let k=0;k<3;k++){const l1=(A[k]+Bn[k])/2-p[k],l2=((A[k]+Bn[k])*4-A2[k]-B2[k])/6-p[k];dX[i][k]+=l2*.22+l1*(stretch(i)?TEN:ten);for(const [q,w] of pull)dX[i][k]+=(q[k]-p[k])*w}
 }
 for(let i=1;i<Y.length-1;i++){const p=Y[i],o=Y0[i];for(let k=0;k<3;k++){const e=(Y[i-1][k]-Y0[i-1][k]+Y[i+1][k]-Y0[i+1][k])/2-(p[k]-o[k]);dY[i][k]+=(o[k]-p[k])*YS+e*.3}}
 for(let i=N;i<WN;i++){let g=0;for(let k=0;k<3;k++){V[i][k]=V[i][k]*(free_[i]?.93:damp)+dX[i][k]*GO}g=Math.hypot(...V[i]);const s=g>.03?.03/g:1;for(let k=0;k<3;k++){V[i][k]*=s;X[i][k]+=V[i][k]}}
 for(let i=0;i<Y.length;i++){const g=Math.hypot(...dY[i]),s=g>.03?.03/g:1;for(let k=0;k<3;k++)Y[i][k]+=dY[i][k]*s}
 // the hook is solid, and nothing outranks it: whatever the yarn wants, it ends up outside the wood. Only the loop being pulled may lie in the notch
 const H=P.hook,act=P.rings.find(r=>r.active),ap=act&&parts[act.i],f0=ap?idx(0,ap.from)+1.5*S:0,f1=ap?idx(0,ap.from)+6.5*S:-1,sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 const solid=(A,i,lo,Vv,hold)=>{const p=A[i],q=A[i+1];for(const e of q&&Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])<1.5?[0,.5]:[0]){const w=e?[0,1,2].map(k=>(p[k]+q[k])/2):p,v=[w[0]-H.T[0],w[1]-H.T[1],w[2]-H.T[2]],s=-(v[0]*H.D[0]+v[1]*H.D[1]+v[2]*H.D[2]);if(s<-.25||s>9)continue;
   const cc=Math.max(s,.13),o=[v[0]+H.D[0]*cc,v[1]+H.D[1]*cc,v[2]+H.D[2]*cc],l=Math.hypot(...o)||1e-6,need=(s<.5?.138:.138+.012*Math.min(1,(s-.5)/.35))+SKIN;if(l>=need)continue;
   let mv;const y=o[0]*H.U[0]+o[1]*H.U[1]+o[2]*H.U[2];if(hold&&s>.2&&s<.8&&y>0){const floor=-.03+.23*(1-sm((s-.222)/.062))+.23*sm((s-.405)/.4)+.1;if(y>=floor)continue;const up=Math.min(floor-y,need-l);mv=H.U.map(u=>u*up)}else mv=o.map(x=>x*(need-l)/l);
   for(const t of e?[p,q]:[p])for(let k=0;k<3;k++)t[k]+=mv[k];if(Vv&&!e){const n=o.map(x=>x/l),g=Vv[i][0]*n[0]+Vv[i][1]*n[1]+Vv[i][2]*n[2];if(g<0)for(let k=0;k<3;k++)Vv[i][k]-=g*n[k]}}};
 for(let pass=0;pass<2;pass++){for(let i=N;i<WN;i++)solid(X,i,N,V,i>=f0&&i<=f1);for(let i=0;i<Y.length;i++)solid(Y,i,0,null,false)}
 function stretch(i){for(const r of P.rings){const s=r.i<0?-1:0,p=parts[r.i<0?last:r.i],j=(i-idx(s,p.from))/S;if(j>=.6&&j<=7.4&&r.drop<.5)return true}return false}
}
start();{const P=plan(kind,0,0);for(let r=0;r<400;r++)iterate(P,Math.min(1,.3+r/300)*D,.5)}
function carry(P){const d=[0,1,2].map(k=>P.G[k]-G[k]);G=P.G;let from=3*N;const a=P.rings.find(r=>r.active);if(a&&a.w>.02)from=idx(0,parts[a.i].from)+6*S;else for(const p of parts)if(P.made(p.loop?p.i:p.i+1)||P.rings.some(r=>r.i===p.i))from=idx(0,p.from+p.n);
 for(let i=from;i<WN;i++){const q=(i-from+1)/(WN-from+1);for(let k=0;k<3;k++)X[i][k]+=d[k]*q}}
const snap=P=>({x:X.slice(N).map(p=>p.slice()),y:Y.map(p=>p.slice(0,3)),shift:P.shift});
const steps=MOVES[kind].length;let worst=9;
for(let st=0;st<STITCHES;st++){const keep=st===STITCHES-1;
 for(let s=0;s<steps;s++){const n=SUBS*MOVES[kind][s].length*FINE,fr=[];for(let f=0;f<=n;f++){const P=plan(kind,s,Math.min(f/n,.999999));carry(P);for(let r=0;r<IT;r++)iterate(P,D,.8);if(keep&&f%(EVERY*FINE)===0||process.env.ALL&&s===steps-1)fr.push(snap(P))}if(keep)frames.push(fr)}
 if(!keep){ // the stitch just made becomes the one before
  const tail=[X[4*N-1],...X.slice(4*N),G].map(p=>[p[0]+W,p[1],p[2]]);for(let i=0;i<3*N;i++){const p=X[i+N];X[i]=[p[0]+W,p[1],p[2]]}const P=plan(kind,0,0);G=P.G;
  const L=[0];for(let i=1;i<tail.length;i++)L[i]=L[i-1]+Math.hypot(...tail[i].map((v,k)=>v-tail[i-1][k]));const n=N+TAIL;for(let j=0;j<n;j++){const w=L.at(-1)*(j+1)/(n+1);let q=0;while(q<L.length-2&&L[q+1]<w)q++;const t=(w-L[q])/(L[q+1]-L[q]||1);X[3*N+j]=tail[q].map((v,k)=>v+(tail[q+1][k]-v)*t);V[3*N+j]=[0,0,0]}
  for(let i=0;i<3*N;i++)V[i]=[0,0,0];const Yn=Y0.map((p,i)=>i>=N?[Y[i-N][0]+W,Y[i-N][1],Y[i-N][2]]:p.slice());Yn.forEach((p,i)=>Y[i]=p)}}
require('fs').writeFileSync(process.argv[3],JSON.stringify({kind,N,S,W,h,parts,rest:rest.X,fin,frames,Y0:Y0.map(p=>p.slice(0,3)),every:EVERY}));
// how far the last frame is from the first one of the next stitch
{const a=frames[0][0].x,b=frames[steps-1].at(-1).x;let mx=0,wh=0;const near=p=>Math.min(...b.slice(2*N).map(q=>Math.hypot(p[0]-q[0]-W,p[1]-q[1],p[2]-q[2])));let g=0;for(let i=N;i<2*N;i++){g=Math.max(g,near(a[i]));const p=a[i],q=b[i+N];const e=Math.hypot(p[0]-q[0]-W,p[1]-q[1],p[2]-q[2]);if(e>mx){mx=e;wh=i-N}}console.log(kind,'frames',frames.map(f=>f.length).join(),'seam',mx.toFixed(3),'at',wh,'shape',g.toFixed(3))}
