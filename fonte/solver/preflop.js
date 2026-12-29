// Ranges pré-flop de mesa 9-max sem ante, em fichas. Uso: node preflop.js calibracao.json saida.json
// Jogo: quem abre faz raise ou fold; quem responde dá fold, call ou 3-bet; quem abriu dá fold, call ou 4-bet.
// Depois do flop, o valor de cada mão vem de um ajuste sobre centenas de soluções do solver pós-flop (calibrar.js).
const fs=require('fs'),{C,raw}=require('./comum'),N=169
const W=new Float64Array(N*N),Q=new Float64Array(N*N),cnt=[...Array(N).keys()].map(i=>C.count(i))
{const cs=C.combos;for(let i=0;i<1326;i++)for(let j=0;j<1326;j++){const [a,b,k]=cs[i],[c,d,l]=cs[j];if(a!==c&&a!==d&&b!==c&&b!==d)W[k*N+l]++}for(let k=0;k<N*N;k++)Q[k]=W[k]*(raw[2*k]+raw[2*k+1]/2)/65535}
const mul=(M,v)=>{const o=new Float64Array(N);for(let i=0;i<N;i++){let s=0,p=i*N;for(let j=0;j<N;j++)s+=M[p+j]*v[j];o[i]=s}return o},den=mul(W,new Float64Array(N).fill(1))
const feat=i=>{const a=i/13|0,b=i%13,l=Math.min(a,b),h=Math.max(a,b),pair=a===b,g=h-l;return {pair:pair?1:0,suited:a<b?1:0,con:pair?0:Math.max(0,4-g)/3*(h<11||g<3?1:.5)*(l===0&&h>4?0:1),hi:(12-l)/12,ace:l===0&&!pair?1:0}},FE=[...Array(N).keys()].map(feat)
const basis=(e,f)=>[1,e,e*e,f.suited,f.con,f.pair,f.suited*f.con,f.pair*e]
module.exports={basis,FE};if(require.main!==module)return
const cal=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
// fração do pote que a mão leva: equity e, posição ip, iniciativa ag, spr
const sprs=cal.sprs,lx=s=>Math.log(1+s)
function frac(e,h,ip,ag,spr){const b=basis(e,FE[h]),v=s=>{const {c,d}=cal.fit[[s,ip,ag]];let t=d[h];for(let k=0;k<b.length;k++)t+=c[k]*b[k];return t};const L=sprs;let y;if(spr<=L[0]){const q=lx(spr)/lx(L[0]);y=q*v(L[0])+(1-q)*e}else{let k=1;while(k<L.length-1&&spr>L[k])k++;const q=Math.min(1.15,(lx(spr)-lx(L[k-1]))/(lx(L[k])-lx(L[k-1])));y=v(L[k-1])*(1-q)+v(L[k])*q}return Math.max(-.02,Math.min(1.6,y))}
class Node{constructor(m,init){this.m=m;this.R=Array.from({length:m},()=>new Float64Array(N));this.A=Array.from({length:m},()=>new Float64Array(N));this.s=Array.from({length:m},(_,a)=>new Float64Array(N).fill(init?init[a]:1/m))}
 learn(ev,scale,t,w){if(this.fixed||w!=null&&t%2!==w)return;for(let h=0;h<N;h++){let u=0,z=0;for(let a=0;a<this.m;a++)u+=this.s[a][h]*ev[a][h];for(let a=0;a<this.m;a++){this.R[a][h]=Math.max(0,this.R[a][h]*(t/(t+1))+(ev[a][h]-u)*scale[h]);z+=this.R[a][h]}for(let a=0;a<this.m;a++){if(z>0)this.s[a][h]=this.R[a][h]/z;this.A[a][h]+=t*t*this.s[a][h]}}}
 avg(){const o=this.A.map(()=>new Float64Array(N));for(let h=0;h<N;h++){let z=0;for(const x of this.A)z+=x[h];this.A.forEach((x,a)=>o[a][h]=z?x[h]/z:0)}return o}}
const times=(a,b)=>{const o=new Float64Array(N);for(let i=0;i<N;i++)o[i]=a[i]*b[i];return o}
function solve(S,iters){
 const n=9,open=S>=50?2.5:S>=35?2.2:2,sbOpen=S>=50?3:2.5,blind=i=>i===8?1:i===7?.5:0,O=[...Array(8).keys()].map(()=>new Node(2,[.7,.3])),P={}
 const jam3=S<=35,small3=S>=35,deep4=S>=75
 for(let i=0;i<8;i++)for(let j=i+1;j<9;j++){const o=i===7?sbOpen:open,ip=j===8&&i===7||j<7,three=Math.round((ip?3:j===8?3.8:3.8)*o*2)/2
  P[i+'-'+j]={i,j,o,three,four:deep4?Math.round(three*2.2*2)/2:S,ip,acts:['fold','call',...(small3?['3bet']:[]),...(jam3?['allin']:[])],r:new Node(2+small3+jam3),v3:small3?new Node(3):null,v4:small3?new Node(2):null,v5:small3&&deep4?new Node(2):null,vj:jam3?new Node(2):null}}
 // showdown/pós-flop: valor em BB que cada lado recebe do pote
 const post=(ra,rb,pot,st,aIp,aAg)=>{const spr=st/pot,wa=mul(W,rb),wb=mul(W,ra),qa=mul(Q,rb),qb=mul(Q,ra),fa=new Float64Array(N),fb=new Float64Array(N);let sa=0,sb=0,za=0,zb=0
  for(let h=0;h<N;h++){fa[h]=st>.01?frac(wa[h]?qa[h]/wa[h]:.5,h,aIp?1:0,aAg?1:0,spr):qa[h]/(wa[h]||1);fb[h]=st>.01?frac(wb[h]?qb[h]/wb[h]:.5,h,aIp?0:1,aAg?0:1,spr):qb[h]/(wb[h]||1);const x=ra[h]*wa[h],y=rb[h]*wb[h];sa+=x*fa[h];za+=x;sb+=y*fb[h];zb+=y}
  const e=za&&zb?1/Math.max(.5,sa/za+sb/zb):1;for(let h=0;h<N;h++){fa[h]*=pot*e;fb[h]*=pot*e}return [fa,fb]}
 const ones=new Float64Array(N).fill(1)
 // A última volta não aprende: mede o valor de cada jogada contra a estratégia média, que é a que vai para o app.
 for(let t=1;t<=iters+1;t++){
  if(t>iters)for(const x of [...O,...Object.values(P).flatMap(g=>[g.r,g.v3,g.v4,g.v5,g.vj])])if(x){x.s=x.avg();x.fixed=true}
  const foldP={},evOpen={}
  for(const k in P){const g=P[k],{i,j,o}=g,s=O[i].s[1],r=g.r.s,ix=a=>g.acts.indexOf(a),dead=1.5-blind(i)-blind(j),jb=blind(j)
   const mS=mul(W,s) // massa de quem abriu, vista por j
   const behind=8-j,q=Math.pow(.955,behind),dil=j===8?1:.94
   // call
   const c=r[1],[fc,gc]=post(s,c,2*o+dead,S-o,!g.ip,true),ej=[ones.map(()=>-jb),gc.map(x=>q*dil*x-o)],eiCall=fc.map(x=>x*(j===8?1:q*dil)-o)
   const wc=mul(W,c),eiR=new Float64Array(N);for(let h=0;h<N;h++)eiR[h]+=wc[h]/den[h]*eiCall[h]
   if(ix('3bet')>0){const b=r[ix('3bet')],T=g.three,v=g.v3.s,wb=mul(W,b),sc=times(s,v[1]),s4=times(s,v[2]),[f1,g1]=post(sc,b,2*T+dead,S-T,!g.ip,false)
    const F=g.four,b4=times(b,g.v4.s[1]),w4=mul(W,b4),wf=mul(W,times(b,g.v4.s[0]));let win,evj4c
    // resposta ao 4-bet: fold ou all-in/call
    let ev4i=new Float64Array(N)
    if(deep4){const k5=times(s4,g.v5.s[1]),w5=mul(W,k5),[a5,d5]=post(k5,b4,2*S+dead,0,false,true),m4=mul(W,s4),wfold=mul(W,times(s4,g.v5.s[0]));evj4c=d5.map((x,h)=>m4[h]?(w5[h]*(x-S)+wfold[h]*(F+dead))/m4[h]:0)
     const c5=a5.map(x=>x-S),f5=ones.map(()=>-F);g.v5.learn([f5,c5],w4.map((x,h)=>x/den[h]),t,0);for(let h=0;h<N;h++)ev4i[h]=wb[h]?(wf[h]*(T+dead)+w4[h]*(g.v5.s[0][h]*f5[h]+g.v5.s[1][h]*c5[h]))/wb[h]:0}
    else{const [a5,d5]=post(s4,b4,2*S+dead,0,false,true);evj4c=d5.map(x=>x-S);for(let h=0;h<N;h++)ev4i[h]=wb[h]?(wf[h]*(T+dead)+w4[h]*(a5[h]-S))/wb[h]:0}
    const m4=mul(W,s4),mc=mul(W,sc),mf=mul(W,times(s,v[0]));g.v4.learn([ones.map(()=>-T),evj4c],m4.map((x,h)=>x/den[h]),t,1)
    const e3=[ones.map(()=>-o),f1.map(x=>x-T),ev4i];g.e3=e3;g.v3.learn(e3,wb.map((x,h)=>x/den[h]),t,0)
    for(let h=0;h<N;h++)eiR[h]+=wb[h]/den[h]*(v[0][h]*e3[0][h]+v[1][h]*e3[1][h]+v[2][h]*e3[2][h])
    ej.push(ones.map((_,h)=>mS[h]?(mf[h]*(o+dead)+mc[h]*(g1[h]-T)+m4[h]*(g.v4.s[0][h]*-T+g.v4.s[1][h]*evj4c[h]))/mS[h]:0))}
   if(ix('allin')>0){const b=r[ix('allin')],v=g.vj.s,sc=times(s,v[1]),wb=mul(W,b),[a,d]=post(sc,b,2*S+dead,0,false,false),e=[ones.map(()=>-o),a.map(x=>x-S)];g.ej2=e;g.vj.learn(e,wb.map((x,h)=>x/den[h]),t,0);const mc=mul(W,sc),mf=mul(W,times(s,v[0]))
    for(let h=0;h<N;h++)eiR[h]+=wb[h]/den[h]*(v[0][h]*e[0][h]+v[1][h]*e[1][h]);ej.push(ones.map((_,h)=>mS[h]?(mf[h]*(o+dead)+mc[h]*(d[h]-S))/mS[h]:0))}
   g.evj=ej;foldP[k]=mul(W,r[0]).map((x,h)=>x/den[h]);evOpen[k]=eiR;g.r.learn(ej,mS.map((x,h)=>x/den[h]),t,1)}
  for(let i=0;i<8;i++){const ev=new Float64Array(N),reach=new Float64Array(N).fill(1);for(let j=i+1;j<9;j++){const k=i+'-'+j;for(let h=0;h<N;h++){ev[h]+=reach[h]*evOpen[k][h];reach[h]*=foldP[k][h]}}for(let h=0;h<N;h++)ev[h]+=reach[h]*(1.5-blind(i));O[i].ev=ev;O[i].learn([ones.map(()=>-blind(i)),ev],ones,t,0)}
 }
 const r3=x=>+(+x).toFixed(3),R=v=>Array.from(v,x=>{const y=Math.round(x*20)/20;return y<.05?0:y>.95?1:y}),out={S,open:[],resp:{}}
 const norm=a=>{const m=a.map(R);for(let h=0;h<N;h++){const z=m.reduce((q,x)=>q+x[h],0);m.forEach(x=>x[h]=z?Math.round(x[h]/z*20)/20:0);const big=m.reduce((q,x)=>x[h]>q[h]?x:q);big[h]=+(big[h]+1-m.reduce((q,x)=>q+x[h],0)).toFixed(2)}return m}
 for(let i=0;i<8;i++)out.open.push({size:i===7?sbOpen:open,r:R(O[i].avg()[1]),ev:Array.from(O[i].ev,(x)=>r3(x+blind(i)))})
 for(const k in P){const g=P[k];out.resp[k]={o:g.o,three:small3?g.three:0,four:small3?g.four:0,acts:g.acts,s:norm(g.r.avg()),ev:g.evj.map(e=>Array.from(e,x=>r3(x+blind(g.j)))),v3:g.v3&&norm(g.v3.avg()),e3:g.e3&&g.e3.map(e=>Array.from(e,x=>r3(x+g.o))),vj:g.vj&&norm(g.vj.avg()),ej:g.ej2&&g.ej2.map(e=>Array.from(e,x=>r3(x+g.o)))}}
 return out
}
// Quanto a estratégia ainda perde por não escolher sempre a melhor jogada (BB, média e pior caso das mãos com peso)
const erro=o=>{let s=0,z=0,m=0;for(const k in o.resp){const g=o.resp[k];for(let h=0;h<N;h++){const e=g.ev.map(x=>x[h]),l=Math.max(...e)-g.s.reduce((a,x,q)=>a+x[h]*e[q],0);s+=l*cnt[h];z+=cnt[h];m=Math.max(m,l)}}return 'perda média '+(s/z).toFixed(4)+' BB, pior '+m.toFixed(2)}
const pct=(w,b=null)=>{let s=0,z=0;for(let i=0;i<N;i++){const q=b?b[i]:1;s+=w[i]*q*cnt[i];z+=q*cnt[i]}return 100*s/z}
const pos=['UTG','UTG1','UTG2','LJ','HJ','CO','BTN','SB','BB'],out={}
for(const S of process.argv[5]?[+process.argv[5]]:[25,35,50,75]){const t=Date.now(),o=out[S]=solve(S,+process.argv[4]||600);console.log('\n== '+S+'BB',Date.now()-t,'ms',erro(o),'\nabre',o.open.map((x,i)=>pos[i]+' '+pct(x.r).toFixed(1)).join('  '));for(const k of ['0-8','3-8','5-8','6-8','7-8','3-6','5-6','6-7','0-3']){const g=o.resp[k],[i,j]=k.split('-');console.log(pos[j],'x',pos[i],g.acts.map((a,q)=>a+' '+pct(g.s[q]).toFixed(1)).join('  '),g.v3?'| contra 3-bet '+['fold','call','4bet'].map((a,q)=>a+' '+pct(g.v3[q],o.open[i].r).toFixed(0)).join(' '):'')}}
fs.writeFileSync(process.argv[3],JSON.stringify(out))
