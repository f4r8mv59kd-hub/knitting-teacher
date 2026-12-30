// relax one finished stitch, repeated along the row and turned for the rows above and below, until no yarn overlaps
require('../geometry.js');const {catmull}=Knit.tools;
const top=h=>[[-.06,h-.14,-.06],[-.12,h+.05,-.03],[.06,h+.13,-.2],[.44,h+.04,-.2],[.68+.26,h-.02,0],[.44,h+.04,.2],[.16,h+.13,.2],[.07,h+.05,.05],[.08,h-.15,.02]];
const up=(y,k)=>[[-.12,-.13,.22],[-.17,.1,.32],[-.22,y-.17,.24],[-.23,y-.03,0],[0,y,-.24],[.24,y-.03,0],[.2,y-.17,.24],[.14,.1,.32],[.1,-.13,.22]];
const wrap=[[-.14,.86,-.29],[.05,.83,-.28],[.22,.81,-.1],[.21,.78,.12],[.03,.73,.27],[-.17,.67,.21],[-.27,.58,.02],[-.21,.45,-.19],[-.14,.3,-.31]];
const T={
 chain:{h:0,parts:[[[-.4,-.22,-.03],[-.12,-.24,-.02]],top(0)]},
 single:{h:.64,parts:[[[-.36,.34,-.18],[-.2,.14,-.34],[-.12,-.14,-.26],[-.11,-.22,-.02]],up(.49),[[.1,-.22,-.02],[.1,-.14,-.26],[.12,.14,-.35],[.04,.36,-.3]],top(.64)]},
 half:{h:1.0,parts:[[[-.46,.36,-.16],[-.34,.5,-.38]],wrap,[[-.12,.06,-.35],[-.11,-.14,-.26],[-.11,-.22,-.02]],up(.55),[[.1,-.22,-.02],[.1,-.14,-.26],[.12,.14,-.35],[.04,.38,-.29]],top(1).map((p,i)=>i===0?[-.06,.56,-.07]:i===8?[.08,.5,.03]:p)]},
 double:{h:1.42,parts:[[[-.36,1.1,-.17],[-.27,.95,-.24]],wrap,[[-.12,.06,-.35],[-.11,-.14,-.26],[-.11,-.22,-.02]],up(.55),[[.1,-.22,-.02],[.1,-.14,-.26],[.12,.14,-.34],[.06,.38,-.25]],
  [[.0,.52,-.08],[-.07,.74,-.05],[-.16,.98,.07],[-.2,1.2,0],[0,1.27,-.2],[.2,1.2,0],[.15,.98,.09],[.07,.74,.06],[.03,.52,.06]],[[.08,.42,-.12],[.17,.62,-.29],[.13,.95,-.28],[.06,1.14,-.24]],top(1.42)]}};
function relax(kind,{W=.68,h=T[kind].h,rounds=3000,D=.19,keep=.004,bend=.12}={}){
 const S=4,ctrl=T[kind].parts.flat(),m=ctrl.length,h0=T[kind].h;
 // dense periodic curve
 const ext=[...ctrl.slice(-2).map(p=>[p[0]-W,p[1],p[2]]),...ctrl,...ctrl.slice(0,3).map(p=>[p[0]+W,p[1],p[2]])],f=catmull(ext,S),N=m*S,X=[];
 for(let i=0;i<N;i++){const o=(i+2*S)*3;X.push([f[o],f[o+1],f[o+2]])}const X0=X.map(p=>p.slice());
 const get=i=>{const q=Math.floor(i/N),r=X[i-q*N];return [r[0]+q*W,r[1],r[2]]};
 let min=9;
 for(let r=0;r<rounds;r++){const c=Math.min(1,.35+r/rounds*1.1)*D,imgs=[];
  // same row, and for stitches worked into: the rows above and below, turned
  for(let q=-2;q<=2;q++)for(let i=0;i<N;i++){const p=X[i];imgs.push([p[0]+q*W,p[1],p[2],i+q*N,0])}
  if(h)for(const s of [-1,1])for(let q=-3;q<=3;q++)for(let i=0;i<N;i++){const p=X[i];imgs.push([-p[0]+W/2+q*W,p[1]+s*h,-p[2],i,s]);if(h<.8&&Math.abs(q)<3)imgs.push([p[0]+q*W,p[1]+2*s*h,p[2],i,2*s])}
  const G=new Map(),C=.24,K=(x,y,z)=>(x+99)*40000+(y+99)*200+z+99;imgs.forEach((p,j)=>{if(p[0]<-1||p[0]>1.6)return;const k=K(Math.floor(p[0]/C),Math.floor(p[1]/C),Math.floor(p[2]/C));(G.get(k)||G.set(k,[]).get(k)).push(j)});
  const L=[0];for(let i=1;i<=5*N;i++){const a=get(i-1-2*N),b=get(i-2*N);L[i]=L[i-1]+Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])}
  const dX=X.map(()=>[0,0,0]);min=9;
  for(let i=0;i<N;i++){const p=X[i],x=Math.floor(p[0]/C),y=Math.floor(p[1]/C),z=Math.floor(p[2]/C);
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let e=-1;e<2;e++)for(const j of G.get(K(x+a,y+b,z+e))||[]){const q=imgs[j];if(!q[4]&&Math.abs(L[q[3]+2*N]-L[i+2*N])<.42)continue;const vx=p[0]-q[0],vy=p[1]-q[1],vz=p[2]-q[2],d=Math.hypot(vx,vy,vz);if(d<min)min=d;if(d<c){const f=(c-d)/(d+1e-9)*.2;dX[i][0]+=vx*f;dX[i][1]+=vy*f;dX[i][2]+=vz*f}}
   const A=get(i-1),B=get(i+1),A2=get(i-2),B2=get(i+2);for(let k=0;k<3;k++){const l1=(A[k]+B[k])/2-p[k],l2=((A[k]+B[k])*4-A2[k]-B2[k])/6-p[k];dX[i][k]+=l2*bend*2+l1*bend*.12+(X0[i][k]-p[k])*keep}}
  for(let i=0;i<N;i++){const g=Math.hypot(...dX[i]),s=g>.02?.02/g:1;for(let k=0;k<3;k++)X[i][k]+=dX[i][k]*s}
 }
 let mv=0;X.forEach((p,i)=>mv=Math.max(mv,Math.hypot(p[0]-X0[i][0],p[1]-X0[i][1],p[2]-X0[i][2])));
 return {X,min:min/.2,moved:mv,parts:T[kind].parts.map(p=>p.length),S,W,h};
}
module.exports={relax,T};
