// baked frames: does any strand swap sides, and how tight do things get
const M=JSON.parse(require('fs').readFileSync(process.argv[2])),{N,S,parts}=M;const v=process.argv[3];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cl=t=>t<0?0:t>1?1:t;
function sd(p1,q1,p2,q2){const d1=sub(q1,p1),d2=sub(q2,p2),r=sub(p1,p2),a=dot(d1,d1)||1e-12,e=dot(d2,d2)||1e-12,f=dot(d2,r),c=dot(d1,r),b=dot(d1,d2),den=a*e-b*b;let s=den>1e-12?cl((b*f-c*e)/den):0,t=(b*s+f)/e;if(t<0){t=0;s=cl(-c/a)}else if(t>1){t=1;s=cl((b-c)/a)}const w=[0,1,2].map(i=>r[i]+d1[i]*s-d2[i]*t);return [Math.hypot(...w),w,p1]}
const nm=i=>{if(i>=3*N)return 'tail.'+(i-3*N);const c=Math.floor(i/N)-2,j=i%N,p=parts.find(p=>j<p.from+p.n);return (c?c:'')+(p.loop?'L':'c')+p.i+'.'+((j-p.from)/S).toFixed(0)};
const ns=M.names||null;let passes=0;const worst={};const hist=[];
M.frames.forEach((fr,s)=>{let prev=null;fr.forEach((F,f)=>{const X=F.x,Y=F.y,Q=[...X,...Y],L=[0];for(let i=1;i<Q.length;i++)L[i]=L[i-1]+(i===X.length?9:Math.hypot(...sub(Q[i],Q[i-1])));
 const G=new Map(),C=.5,K=(x,y,z)=>(x+99)*40000+(y+99)*200+z+99;for(let j=0;j<Q.length-1;j++){if(j===X.length-1)continue;const q=Q[j],k=K(...q.map(v=>Math.floor(v/C)));(G.get(k)||G.set(k,[]).get(k)).push(j)}
 let out=[];for(let i=0;i<X.length-1;i++){const [x,y,z]=Q[i].map(v=>Math.floor(v/C));for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let e=-1;e<2;e++)for(const j of G.get(K(x+a,y+b,z+e))||[]){if(j<=i||L[j]-L[i+1]<.42)continue;const r=sd(Q[i],Q[i+1],Q[j],Q[j+1]);if(r[0]<.17)out.push({d:r[0]/.2,v:r[1],x:r[2],i,j})}}
 out.sort((p,q)=>p.d-q.d);const c=[];for(const o of out)if(!c.some(q=>Math.abs(q.i-o.i)<6&&Math.abs(q.j-o.j)<6))c.push(o);
 hist.push(c[0]?c[0].d:1);
 for(const q of c){const m=nm(q.i).replace(/\..*/,'')+'~'+(q.j<X.length?nm(q.j).replace(/\..*/,''):'row');const w=worst[m]=worst[m]||{d:9,n:0};if(q.d<.7)w.n++;if(q.d<w.d)Object.assign(w,{d:q.d,at:`s${s} f${f}/${fr.length-1} ${nm(q.i)}~${q.j<X.length?nm(q.j):'row'} ${q.x.map(v=>v.toFixed(2))}`});
  if(prev)for(const p of prev)if(Math.abs(p.i-q.i)<5&&Math.abs(p.j-q.j)<5&&p.d+q.d<1.1&&dot(p.v,q.v)<-.1*Math.hypot(...p.v)*Math.hypot(...q.v)){passes++;console.log('PASS s'+s,'f'+f,nm(q.i),q.j<X.length?nm(q.j):'row',p.d.toFixed(2),q.d.toFixed(2),q.x.map(v=>v.toFixed(2)).join())}}
 prev=c})});
console.log(M.kind,'passes',passes,'frames under .7:',hist.filter(d=>d<.7).length,'under .5:',hist.filter(d=>d<.5).length,'of',hist.length);
for(const [m,w] of Object.entries(worst).sort((a,b)=>a[1].d-b[1].d).slice(0,8))console.log(' ',w.d.toFixed(2),m,'frames<.7',w.n,w.at);
