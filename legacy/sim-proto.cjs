const E=require('./engine-proto.cjs');
const cls=Object.keys(E.CLASSES);
const teams=[];for(let a=0;a<6;a++)for(let b=a+1;b<6;b++)for(let c=b+1;c<6;c++)teams.push([cls[a],cls[b],cls[c]]);
function play(pt,et,seed){const S=E.newGame(pt,et,seed);let side='p';E.startTurn(S,'p');
 for(let g=0;g<200&&!S.over;g++){for(let n=0;n<30&&!S.over;n++){const pl=E.botPlan(S,side);if(!pl)break;E.playCard(S,side,pl.uid,pl.target)}
  if(S.over)break;E.endTurn(S,side);if(S.over)break;side=side==='p'?'e':'p';E.startTurn(S,side)}
 return S.over?S.over:{winner:'draw',reason:''};}
const cw={},cg={};cls.forEach(c=>{cw[c]=0;cg[c]=0});let first=0,tot=0,timeout=0,rounds=0;const tw={};
let seed=1;
for(const A of teams)for(const B of teams){for(let k=0;k<10;k++){const r=play(A,B,seed++);tot++;if(r.winner==='p')first++;if(r.reason&&r.reason.startsWith('Se llegó'))timeout++;
 const win=r.winner==='p'?A:B,lose=r.winner==='p'?B:A;win.forEach(c=>cw[c]++);[...A,...B].forEach(c=>cg[c]++);const kw=win.join('+');tw[kw]=(tw[kw]||0)+1;}}
console.log('partidas',tot,'gana el que empieza',(first/tot*100).toFixed(1)+'%','por limite de rondas',(timeout/tot*100).toFixed(1)+'%');
cls.forEach(c=>console.log(c,(cw[c]/cg[c]*100).toFixed(1)+'%'));
const ts=Object.entries(tw).sort((a,b)=>b[1]-a[1]);console.log('mejores',ts.slice(0,3),'peores',ts.slice(-3));
