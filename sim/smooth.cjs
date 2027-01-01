// takes the snap and tremble out of what march.cjs made, and keeps the yarn and the hook solid: node smooth.cjs in.json out.json
// No place may change its speed by more than T from one moment to the next. A loop that popped into place now takes a few moments over it.
// T comes down little by little, so that strands slide round each other instead of being averaged through each other
const fs=require('fs'),{plan}=require('./plan.cjs'),{hookSolid}=require('./solid.cjs'),M=JSON.parse(fs.readFileSync(process.argv[2])),{N,S,W,h,kind,parts,rest,Y0}=M;
const T1=+(process.env.T||.012),SWEEPS=+(process.env.SWEEPS||100),D=.184,seg=(u,a,b)=>{const t=Math.max(0,Math.min(1,(u-a)/(b-a)));return t*t*(3-2*t)};
let T=T1;const LIM=+(process.env.LIM||6),SOL=+(process.env.SOL||2);
// one run of moments through all steps
const F=[],starts=[0];M.frames.forEach((fr,s)=>{for(let i=s?1:0;i<fr.length;i++)F.push({x:fr[i].x,y:fr[i].y,s,u:i/(fr.length-1)});starts.push(F.length-1)});
const nF=F.length,nX=F[0].x.length,nY=Y0.length,n=nX+nY;
// the end of a stitch has to meet the start of the next one
{const A=F[0],B=F.at(-1),s9=starts.at(-2),e9=starts.at(-1),gx=B.x.slice(0,3*N).map((p,i)=>i<N?[0,0,0]:A.x[i-N].map((v,k)=>v-(k?0:W)-p[k])),gy=Y0.map((o,j)=>{const t=j<5*N?j+N:j;return o.map((v,k)=>(A.y[t][k]-Y0[t][k])-(B.y[j][k]-v))});
 F.forEach((m,f)=>{const w=seg((f-s9)/(e9-s9),.5,1);if(w){for(let i=0;i<3*N;i++)for(let k=0;k<3;k++)m.x[i][k]+=gx[i][k]*w;for(let j=0;j<nY;j++)for(let k=0;k<3;k++)m.y[j][k]+=gy[j][k]*w}})}
const Q=F.map(m=>{const a=new Float64Array(n*3);m.x.concat(m.y).forEach((p,i)=>a.set(p,i*3));return a});
// only places that move need the work
const Z=[];if(h&&h<.8)for(let q=-2;q<=3;q++)for(const p of rest)Z.push([q*W-p[0],p[1]-2*h,p[2]]);
const P=F.map(m=>plan(kind,m.s,Math.min(m.u,.999999))),idx=(c,j)=>(c+2)*N+j,hook=P.map(p=>hookSolid(p,p.rings.find(r=>r.active),parts,idx,S,.1));
// each moment leans towards the ones either side. The first and last stay put
const tmp=new Float64Array(n);
function blur(w){let prev=Q[0].slice();for(let f=1;f<nF-1;f++){const a=prev,b=Q[f],c=Q[f+1],keep=b.slice();for(let i=0;i<n*3;i++)b[i]+=w*(a[i]-2*b[i]+c[i]);prev=keep}}
function limit(rounds){const A=Array.from({length:nF},()=>new Float64Array(n*3));
 for(let r=0;r<rounds;r++){for(let f=0;f<nF;f++){const b=Q[f],a=Q[f?f-1:0],c=Q[f<nF-1?f+1:f],o=A[f];for(let i=0;i<n;i++){const x=a[i*3]-2*b[i*3]+c[i*3],y=a[i*3+1]-2*b[i*3+1]+c[i*3+1],z=a[i*3+2]-2*b[i*3+2]+c[i*3+2],l=Math.sqrt(x*x+y*y+z*z),w=l>T?(1-T/l)*.3:0;tmp[i]=w;o[i*3]=x;o[i*3+1]=y;o[i*3+2]=z}
   // neighbours along the strand go along, so it does not kink
   for(let i=0;i<n;i++){let w=tmp[i];for(let e=1;e<4;e++){if(i>=e)w=Math.max(w,tmp[i-e]*(1-e/4));if(i+e<n)w=Math.max(w,tmp[i+e]*(1-e/4))}o[i*3]*=w;o[i*3+1]*=w;o[i*3+2]*=w}}
  for(let f=0;f<nF;f++){const o=A[f];if(f&&f<nF-1){const b=Q[f];for(let i=0;i<n*3;i++)b[i]+=o[i]}for(const g of [f-1,f+1])if(g>0&&g<nF-1){const b=Q[g];for(let i=0;i<n*3;i++)b[i]-=o[i]*.5}}}}
const C=.24,K=(x,y,z)=>(x+99)*40000+(y+99)*200+z+99;
function solidify(f,rounds){const a=Q[f];let worst=9;const X=[],Y=[];for(let i=0;i<n;i++)(i<nX?X:Y).push([a[i*3],a[i*3+1],a[i*3+2]]);
 for(let r=0;r<rounds;r++){const pts=[],own=[],L=[0];for(let i=1;i<nX;i++)L[i]=L[i-1]+Math.hypot(X[i][0]-X[i-1][0],X[i][1]-X[i-1][1],X[i][2]-X[i-1][2]);
  const spread=(A,base)=>{for(let i=0;i<A.length;i++){const p=A[i],q=A[i+1],l=q?Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]):9,m=l<1.5?Math.max(1,Math.ceil(l/.09)):1;for(let e=0;e<m;e++){const t=e/m;pts.push(t?[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t]:p);own.push([base+i,t])}}};
  spread(X,0);const mX=pts.length;spread(Y,nX);for(const p of Z){pts.push(p);own.push(null)}
  const g=new Map();pts.forEach((p,j)=>{const k=K(Math.floor(p[0]/C),Math.floor(p[1]/C),Math.floor(p[2]/C)),c=g.get(k);c?c.push(j):g.set(k,[j])});
  const d=new Float64Array(n*3),give=(o,x,y,z,s)=>{for(const [i,w] of [[o[0],1-o[1]],[o[0]+1,o[1]]])if(w){d[i*3]+=x*s*w;d[i*3+1]+=y*s*w;d[i*3+2]+=z*s*w}};
  for(let m=0;m<mX;m++){const p=pts[m],o=own[m],lm=L[o[0]]+(o[1]?o[1]*(L[o[0]+1]-L[o[0]]):0),x=Math.floor(p[0]/C),y=Math.floor(p[1]/C),z=Math.floor(p[2]/C);
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let e=-1;e<2;e++){const c=g.get(K(x+a,y+b,z+e));if(c)for(const j of c){if(j<mX){if(j<=m)continue;const w=own[j],lj=L[w[0]]+(w[1]?w[1]*(L[w[0]+1]-L[w[0]]):0);if(Math.abs(lj-lm)<.42)continue}
     const q=pts[j],vx=p[0]-q[0],vy=p[1]-q[1],vz=p[2]-q[2],l=Math.sqrt(vx*vx+vy*vy+vz*vz);if(l<D){if(l<worst)worst=l;const s=(D-l)/(l+1e-9)*.22;if(own[j]){give(o,vx,vy,vz,s);give(own[j],-vx,-vy,-vz,s)}else give(o,vx,vy,vz,s*2)}}}}
  for(let i=0;i<n;i++){const l=Math.hypot(d[i*3],d[i*3+1],d[i*3+2]),s=l>.03?.03/l:1,p=i<nX?X[i]:Y[i-nX];for(let k=0;k<3;k++)p[k]+=d[i*3+k]*s}
  const so=hook[f],[f0,f1]=so.hold;for(let i=0;i<nX;i++)so(X,i,0,null,i>=f0&&i<=f1);if(h)for(let i=0;i<nY;i++)so(Y,i,0,null,false)}
 for(let i=0;i<n;i++)a.set(i<nX?X[i]:Y[i-nX],i*3);return worst}
const jerk=()=>{let m=0,c=0;for(let f=1;f<nF-1;f++){let b=0;for(let i=0;i<nX;i++){let l=0;for(let k=0;k<3;k++)l+=(Q[f-1][i*3+k]-2*Q[f][i*3+k]+Q[f+1][i*3+k])**2;b=Math.max(b,l)}b=Math.sqrt(b);m=Math.max(m,b);if(b>.03)c++}return 'biggest jump '+m.toFixed(3)+', moments over .03: '+c};
console.log(kind,'before:',jerk());const t0=Date.now();
for(let s=0;s<SWEEPS;s++){const e=Math.min(1,s/(SWEEPS*.7));T=.3*Math.pow(T1/.3,e);blur(.06);limit(e<1?LIM:25);let w=9;for(let f=1;f<nF-1;f++)w=Math.min(w,solidify(f,e<1?SOL:1));if(s%15===14)console.log(' sweep',s+1,jerk(),'tightest',(w/.2).toFixed(2),((Date.now()-t0)/1000).toFixed(0)+'s')}
blur(.2);blur(.2);console.log(kind,'after:',jerk());
const out=Q.map(a=>{const p=[];for(let i=0;i<n;i++)p.push([a[i*3],a[i*3+1],a[i*3+2]]);return p});
M.frames=M.frames.map((fr,s)=>fr.map((m,i)=>{const o=out[starts[s]+i];return {x:o.slice(0,nX),y:o.slice(nX),shift:m.shift}}));
fs.writeFileSync(process.argv[3],JSON.stringify(M));
