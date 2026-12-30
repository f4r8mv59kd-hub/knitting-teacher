// what each loop is meant to do at any moment, to go with the hook and the hand from crochet.js
require('../geometry.js');require('../crochet.js');
const {add,sub,mul,num,clamp,ez,seg,rad}=Knit.tools,{on,W,THROAT,MOVES,STITCH,path,facing,SLOT,GAP,D0,RING}=Crochet;
const invEz=y=>{let a=0,b=1;for(let i=0;i<24;i++){const m=(a+b)/2;ez(m)<y?a=m:b=m}return a};
// place i (0..8, fractions too) of a loop round hook h, s behind its tip
const ringAt=(h,s,a,b,notch,i)=>{const t=(i-1.5)/5,deg=num(a,b,clamp(t)),bump=notch*Math.max(0,Math.cos(rad(deg-h.turn)))**2;return on(h,s+(4-i)*.012,deg,RING-.13*bump+(t<0||t>1?.05:0))};
function plan(kind,step,u){
 const {hook,hand:G,shift,what,which,off,keep,t,all,now,ride,inside,end,R}=path(kind,step,u);
 const back=what==='draw'?seg(t,.04,inside?.5:.55):0,fwd=what==='draw'?seg(t,inside?.46:.55,1):0,gone=what==='draw'&&!inside?(SLOT+GAP*(off-1)+.42)*back:0;
 const deep=what==='in'?seg(t,.35,.9):inside?(what==='draw'?1-seg(t,.04,.5):1):0,slot=q=>num(SLOT+q*GAP,1.42+q*(+process.env.DG||.22),deep);
 const rings=[]; // {i: loop, at: place on the ring, w: how firmly, drop: how far it has let go}
 ride.forEach((i,q)=>{const newer=what==='draw'?(inside?1:0)*seg(t,.55,1):what==='lay'&&keep?seg(t,.5,1):0;const s=slot(q+newer)-(what==='draw'&&!inside?q<off?gone:(off-1)*GAP*back+Math.min(gone,.5)*(1-fwd):0);
  const H=q<(off||0)&&what==='draw'&&!inside&&fwd?facing(sub(R,mul(D0,gone)),D0):hook;let drop=0;
  if(what==='draw'&&!inside&&q<off){const pass=(SLOT+q*GAP+.02)/(SLOT+GAP*(off-1)+.42);drop=back<pass?0:ez(clamp((t-(.04+.51*invEz(pass)))/.3))}
  rings.push({i,w:1,drop,H,s,passing:what==='draw'&&!inside&&q<off,at(j){const p=ringAt(H,s,205,-25,0,j);if(!this.wide)return p;const c=sub(H.T,mul(H.D,s+(4-j)*.012)),d=sub(p,c);return add(c,mul(d,1+this.wide/RING))}})});
 if(what!=='in'){const pull=what==='draw'?t:0,a0=inside&&!pull?110:inside?num(110,205,seg(t,0,.4)):205,grow=what==='lay'?seg(t,.12,.95):1,b=num(a0-20,-25,grow);
  const under=what==='draw'&&!inside?38*seg(t,0,.12)*(1-seg(t,.62,.9)):0;const s=what==='draw'||keep?num(THROAT,SLOT,seg(t,.6,1)):THROAT,notch=what==='draw'?1-seg(t,.6,.9):grow*(keep?1-seg(t,.6,.9):1);
  rings.push({i:which,active:true,s,w:what==='lay'?seg(t,0,.45):1,drop:0,at:j=>ringAt(hook,s,a0,b-under,notch,j)})}
 const act=rings.find(r=>r.active);if(act)for(const r of rings)if(r.passing){const c=sub(sub(hook.T,mul(hook.D,act.s)),sub(r.H.T,mul(r.H.D,r.s))),d=Math.hypot(...c);r.wide=.19*Math.exp(-((d/.3)**2))}
 const made=i=>all.slice(0,now).some(m=>m[1]===i&&m[0]==='draw');
 return {hook,G,shift,rings,made,which,what,inside,end,t,settle:what==='draw'?seg(t,inside?.35:.58,inside?.75:.95):0};
}
module.exports={plan,W,STITCH,MOVES,seg};
