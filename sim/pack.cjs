// writes ../yarn-motion.js from what march.cjs made: node pack.cjs chain.json single.json half.json double.json
const fs=require('fs'),SCALE=800,seg=(u,a,b)=>{const t=Math.max(0,Math.min(1,(u-a)/(b-a)));return t*t*(3-2*t)},b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'),out={},THIN=1;
for(const f of process.argv.slice(2)){const M=JSON.parse(fs.readFileSync(f)),{N,W,fin,Y0}=M,near=[];
 // one run of moments through all steps. The last moment of a step is the first of the next
 const F=[],starts=[0];M.frames.forEach((fr,s)=>{for(let i=s?THIN:0;i<fr.length;i+=THIN)F.push({x:fr[i].x.map(p=>p.slice()),y:fr[i].y.map((p,j)=>p.map((v,k)=>v-Y0[j][k]))});starts.push(F.length-1)});
 // the end of a stitch has to meet the start of the next one
 const first=F[0].x,last=F.at(-1).x,gap=last.slice(0,3*N).map((p,i)=>{const to=i<N?p:[first[i-N][0]-W,first[i-N][1],first[i-N][2]];return to.map((v,k)=>v-p[k])});
 const sag=Y0.map((_,j)=>{const to=F[0].y[j<5*N?j+N:j],p=F.at(-1).y[j];return to.map((v,k)=>v-p[k])});
 const s9=starts.at(-2),e9=starts.at(-1);
 F.forEach((m,f)=>{const w=seg((f-s9)/(e9-s9),.72,1);if(w)for(let i=0;i<3*N;i++)for(let k=0;k<3;k++)m.x[i][k]+=gap[i][k]*w;if(w)m.y.forEach((p,j)=>{for(let k=0;k<3;k++)p[k]+=sag[j][k]*w})});
 // of the row below, only the places that move
 Y0.forEach((p,j)=>{if(F.some(m=>Math.max(...m.y[j].map(Math.abs))>.008))near.push(j)});
 const flatF=F.map(m=>[...m.x,...near.map(j=>m.y[j])].flat()),n=flatF[0].length,at=flatF[0].map(v=>Math.round(v*SCALE)),A=Int16Array.from(at),D=new Int8Array((F.length-1)*n);let big=0;
 for(let f=1;f<F.length;f++)for(let i=0;i<n;i++){const d=Math.round(flatF[f][i]*SCALE)-at[i],c=Math.max(-127,Math.min(127,d));if(c!==d)big++;D[(f-1)*n+i]=c;at[i]+=c}
 const top=M.parts.at(-1).from;
 // older stitches keep the shape they end up with
 const old=F.at(-1).x.slice(0,N).map(p=>[p[0]-2*W,p[1],p[2]]);
 out[M.kind]={old:b64(Int16Array.from(old.flat().map(v=>Math.round(v*SCALE)))),rest:b64(Int16Array.from(M.rest.flat().map(v=>Math.round(v*SCALE)))),top,places:n/3,yarn:first.length,near:near.map(j=>(Math.floor(j/N)-2)*1000+(j%N)),starts,first:b64(A),moves:b64(D)};
 console.log(M.kind,'moments',F.length,'places',n/3,'clipped',big,'end gap',Math.max(...gap.map(g=>Math.hypot(...g))).toFixed(3))}
fs.writeFileSync(__dirname+'/../yarn-motion.js','// How the yarn moves in the crochet lessons. Written by sim/pack.cjs, read by crochet.js\nglobalThis.YARN_MOTION = '+JSON.stringify(out)+';\n');
