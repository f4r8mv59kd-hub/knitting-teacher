// the hook as a solid thing: pushes any place on a strand out of the wood. Only the loop being pulled may lie in the notch
function hookSolid(P,act,parts,idx,S,SKIN){
 const H=P.hook,ap=act&&parts[act.i],f0=ap?idx(0,ap.from)+1.5*S:0,f1=ap?idx(0,ap.from)+6.5*S:-1,sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 const solid=(A,i,lo,Vv,hold)=>{const p=A[i],q=A[i+1];for(const e of q&&Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])<1.5?[0,.5]:[0]){const w=e?[0,1,2].map(k=>(p[k]+q[k])/2):p,v=[w[0]-H.T[0],w[1]-H.T[1],w[2]-H.T[2]],s=-(v[0]*H.D[0]+v[1]*H.D[1]+v[2]*H.D[2]);if(s<-.25||s>9)continue;
   const cc=Math.max(s,.13),o=[v[0]+H.D[0]*cc,v[1]+H.D[1]*cc,v[2]+H.D[2]*cc],l=Math.hypot(...o)||1e-6,need=(s<.5?.138:.138+.012*Math.min(1,(s-.5)/.35))+SKIN;if(l>=need)continue;
   let mv;const y=o[0]*H.U[0]+o[1]*H.U[1]+o[2]*H.U[2];if(hold&&s>.2&&s<.8&&y>0){const floor=-.03+.23*(1-sm((s-.222)/.062))+.23*sm((s-.405)/.4)+.1;if(y>=floor)continue;const up=Math.min(floor-y,need-l);mv=H.U.map(u=>u*up)}else mv=o.map(x=>x*(need-l)/l);
   for(const t of e?[p,q]:[p])for(let k=0;k<3;k++)t[k]+=mv[k];if(Vv&&!e){const n=o.map(x=>x/l),g=Vv[i][0]*n[0]+Vv[i][1]*n[1]+Vv[i][2]*n[2];if(g<0)for(let k=0;k<3;k++)Vv[i][k]-=g*n[k]}}};
 solid.hold=[f0,f1];return solid}
module.exports={hookSolid};
