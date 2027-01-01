// does any yarn go into the hook, in the files the site uses: node hook.cjs single
const dir=__dirname+"/..",K=process.argv[2],N=+(process.argv[3]||108),k=+(process.argv[4]||3);require(dir+'/geometry.js');require(dir+'/yarn-motion.js');require(dir+'/crochet.js');
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cl=(t,m=1)=>t<0?0:t>m?m:t;
const rad=s=>s<.23?.138*Math.pow(1-Math.pow(1-s/.23,2.15),.54):s<.5?.137:s<.85?.138+(s-.5)/.35*.012:.15;
const NN=Crochet.STITCH[K].pts.length;const steps=Crochet.MOVES[K].length;const sum={};let prev=new Map(),cross=0;
for(let s=0;s<steps;s++)for(let f=0;f<=N;f++){const P=Crochet.pose(K,k,s,f/N),H=P.hook;const now=new Map();
 P.strands.forEach(st=>{const Q=[];for(let i=0;i<st.P.length;i+=3)Q.push([st.P[i],st.P[i+1],st.P[i+2]]);
  Q.forEach((p,i)=>{const v=sub(p,H.T),b=-dot(v,H.D);if(b<0||b>4)return;const e=[0,1,2].map(a=>v[a]+H.D[a]*b),l=Math.hypot(...e),y=dot(e,H.U),x=dot(e,H.out?[H.U[1]*H.D[2]-H.U[2]*H.D[1],H.U[2]*H.D[0]-H.U[0]*H.D[2],H.U[0]*H.D[1]-H.U[1]*H.D[0]]:[0,0,0]);
   const inNotch=b>.2&&b<.75&&y>0;const id=st.kind+i;now.set(id,{e,b,l});
   const need=rad(b)+.1,deep=(need-l)/.2; // in yarn widths
   const q=prev.get(id);if(q&&dot(q.e,e)<-.3*q.l*l&&q.l+l<.45&&b>.05){cross++;console.log('THROUGH s'+s,'u'+(f/N).toFixed(3),st.kind,i,'behind tip',b.toFixed(2),p.map(v=>v.toFixed(2)).join())}
   if(l<need&&!inNotch){const c=st.kind+(st.kind==='new'?'':'')+' s'+s;const w=sum[c]=sum[c]||{d:0,n:new Set()};if(deep>.35)w.n.add(f);if(deep>w.d)Object.assign(w,{d:deep,u:(f/N).toFixed(3),i,b:b.toFixed(2),p:p.map(v=>v.toFixed(2)).join()})}})});
 prev=now}
console.log(K,'strand points that cross the hook middle:',cross);for(const c in sum)console.log(c,'deepest',sum[c].d.toFixed(2),'yarn widths, frames over .35:',sum[c].n.size,sum[c].u,sum[c].i,'s',sum[c].b,sum[c].p);
// what lies over the hook once it is in the work. It must be the two loops of the white V and nothing else
if(K!=='chain'){const s=Crochet.MOVES[K].findIndex(l=>l.some(m=>m[0]==='in')),P=Crochet.pose(K,k,s,1),H=P.hook,st=P.strands.find(s=>s.kind==='old'),over=[];let pv=0;
 for(let i=0;i<st.P.length/3;i++){const v=[0,1,2].map(a=>st.P[i*3+a]-H.T[a]),b=-dot(v,H.D),e=v.map((a,j)=>a+H.D[j]*b),y=dot(e,H.up),x=dot(e,H.out);if(pv*x<0&&b>-.1&&b<2.2&&y>0&&y<.45)over.push(i>=st.mark[0]&&i<=st.mark[1]?'white':'WRONG '+i);pv=x}
 console.log('over the hook:',over.join(', '))}
