// Aprende quanto do pote cada mão leva e resume isso para o pré-flop. Uso: node ajustar.js solucoes.jsonl equidades.jsonl calibracao.json
// 1) Nos flops resolvidos: fração do pote em função da equity e do que a mão tem no flop, por SPR, posição e iniciativa.
// 2) Aplica a função em 60 flops equilibrados e tira a média por classe, para o resultado não depender dos poucos flops resolvidos.
// 3) Junta as cenas (ranges largos e apertados) para saber como o valor muda quando a equity muda.
const fs=require('fs'),{C,classe}=require('./comum'),{basis,FE}=require('./preflop'),ler=f=>fs.readFileSync(f,'utf8').trim().split('\n').flatMap(l=>{try{return [JSON.parse(l)]}catch{return []}})
const nos=[.2,.35,.5,.65,.8,.9],R='23456789TJQKA'
// O que a mão tem no flop: duas mãos com a mesma equity rendem diferente se uma é trinca, par ou draw.
const pares52=[];for(let a=0;a<52;a++)for(let b=a+1;b<52;b++)pares52.push([a,b])
const cache={};function tipos(m){return cache[m]??=(()=>{const f=m.split(' ').map(x=>[R.indexOf(x[0]),x[1]]),b=f.map(x=>x[0]).sort((x,y)=>y-x),texto=n=>R[n>>2]+'cdhs'[n&3];return i=>{const h=pares52[i].map(n=>[n>>2,'cdhs'[n&3]]),cs=[...h,...f],cat=C.catOf(C.evalCards([...pares52[i].map(texto),...m.split(' ')].map(C.card))),pp=h[0][0]===h[1][0],mesaPar=b[0]===b[1]||b[1]===b[2]
 const top=!pp&&cat===1&&h.some(x=>x[0]===b[0]),over=pp&&cat===1&&h[0][0]>b[0],par=cat===1&&!top&&!over&&(pp||h.some(x=>b.includes(x[0]))),set=pp&&cat===3,forte=cat>=2&&!set&&!(cat===2&&mesaPar)&&cat<4,feita=cat>=4
 const ns=Math.max(...h.map(x=>cs.filter(y=>y[1]===x[1]).length)),fd=cat<5&&ns===4,bd=cat<5&&ns===3&&h[0][1]===h[1][1],seq=new Set(cs.flatMap(x=>x[0]===12?[12,-1]:[x[0]]));let o=0;if(cat<4)for(let r=0;r<13;r++){if(seq.has(r))continue;const t=new Set(seq);t.add(r);if(r===12)t.add(-1);for(let k=-1;k<=8;k++)if([0,1,2,3,4].every(q=>t.has(k+q))&&h.some(x=>x[0]>=k&&x[0]<=k+4||x[0]===12&&k===-1)){o++;break}}
 return [top,over,par,set,forte,feita,fd,bd,o>=2,o===1].map(Number)}})()}
const loc=(e,t)=>[1,e,...nos.map(k=>Math.max(0,e-k)),...t,...t.map(x=>x*e)]
const gauss=(A,b)=>{const n=b.length;for(let i=0;i<n;i++){let p=i;for(let r=i;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];for(let r=0;r<n;r++)if(r!==i){const f=A[r][i]/A[i][i];for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}return b.map((x,i)=>x/A[i][i])}
function reg(L,ridge){const m=L[0][0].length,A=Array.from({length:m},()=>Array(m).fill(0)),b=Array(m).fill(0);let W=0;for(const [x,y,w] of L){W+=w;for(let i=0;i<m;i++){b[i]+=w*x[i]*y;for(let j=0;j<m;j++)A[i][j]+=w*x[i]*x[j]}}for(let i=1;i<m;i++)A[i][i]+=ridge*W;return gauss(A,b)}
const dot=(x,c)=>x.reduce((s,v,i)=>s+v*c[i],0),sol=ler(process.argv[2]),eqs=ler(process.argv[3]),lados=[['oop',0],['ip',1]],G={}
for(const o of sol){const [k,s,ag,m]=o.id;for(const [q,ip] of lados){const g=G[[s,ip,ag===ip?1:0]]??={},c=g[k]??={},x=o[q];c[m]=x.c.map((c,i)=>[loc(x.eq[i],tipos(m)(c)),x.ev[i]/600,Math.max(x.w[i],.3),classe[c],x.w[i]])}}
const fit={},sprs=new Set,erro=(L,c)=>Math.sqrt(L.reduce((s,[x,y,w])=>s+w*(dot(x,c)-y)**2,0)/L.reduce((s,l)=>s+l[2],0)),lab=n=>[...Array(169).keys()].find(i=>C.label(i)===n)
const jeito=h=>{const a=h/13|0,b=h%13,alta=12-Math.min(a,b),baixa=12-Math.max(a,b),par=a===b?1:0,s=a<b?1:0;return [1,alta/12,baixa/12,s,s*alta/12,par,par*alta/12,FE[h].con,(alta/12)**2]}
for(const k in G){const [s,ip,ag]=k.split(',').map(Number),lado=ip?'ip':'oop',L=[],txt=[];sprs.add(s)
 for(const cena in G[k]){const D=G[k][cena],ms=Object.keys(D),tudo=ms.flatMap(m=>D[m]),g=reg(tudo,1e-4)
  let fora=0;for(const m of ms.slice(0,6))fora+=erro(D[m],reg(ms.filter(x=>x!==m).flatMap(x=>D[x]),1e-4))/6
  // Sobra média por classe, alisada pelo formato da mão para não copiar o acaso de poucos flops.
  const sob=Array.from({length:169},()=>[0,0]);for(const [x,y,,h] of tudo){sob[h][0]+=y-dot(x,g);sob[h][1]++}const tem=[...Array(169).keys()].filter(h=>sob[h][1]),cs=reg(tem.map(h=>[jeito(h),sob[h][0]/sob[h][1],C.count(h)]),1e-3)
  const t=Array.from({length:169},()=>[0,0,0]);let z=0,zy=0;for(const o of eqs){if(o.id[0]!==+cena)continue;const x=o[lado];x.c.forEach((c,i)=>{const h=classe[c],r=t[h],y=dot(loc(x.eq[i],tipos(o.id[3])(c)),g)+dot(jeito(h),cs);r[0]++;r[1]+=x.eq[i];r[2]+=y;z+=x.w[i];zy+=x.w[i]*y})}
  t.forEach((r,h)=>r[0]&&L.push([basis(r[1]/r[0],FE[h]),r[2]/r[0],C.count(h),h]))
  txt.push(`  cena ${cena}: erro em flop não visto ${(100*fora).toFixed(1)}%, range leva ${(100*zy/z).toFixed(0)}% do pote | `+['AA','AKo','AJs','A2s','T9s','72s','K9o','98o','TT','55'].filter(n=>t[lab(n)][0]).map(n=>{const r=t[lab(n)];return n+' '+(r[2]/r[1]).toFixed(2)}).join(' '))}
 const c=reg(L,1e-5),d=Array(169).fill(0),z=Array(169).fill(0);for(const [x,y,,h] of L){d[h]+=y-dot(x,c);z[h]++}
 // Correção por classe também alisada: vizinhas como T7o e J7o não podem pular só porque saíram menos dez nos flops.
 // Classes que nenhuma cena mede são lixo para esta situação: ficam abaixo da curva.
 const forma=h=>{const a=h/13|0,b=h%13,u=(12-Math.min(a,b))/12,v=(12-Math.max(a,b))/12,p=a===b?1:0,s=a<b?1:0,k=FE[h].con;return [1,u,v,u*u,v*v,u*v,s,s*u,s*v,p,p*u,p*u*u,k,k*v,k*s]},cd=reg([...Array(169).keys()].filter(h=>z[h]).map(h=>[forma(h),d[h]/z[h],C.count(h)]),1e-3)
 // Ajuste manual: a árvore de calibração tem poucos tamanhos de aposta e trata bem demais as mãos de cartas baixas. O desconto cresce conforme as duas cartas ficam menores.
 const baixa=h=>{const a=h/13|0,b=h%13,m=(.65*(12-Math.min(a,b))+.35*(12-Math.max(a,b)))/12;return a===b?0:.5*Math.max(0,.6-m)*(a<b?.6:1)*(1-.5*FE[h].con)}
 fit[k]={c,d:d.map((x,h)=>+(dot(forma(h),cd)-(z[h]?0:.06)-baixa(h)).toFixed(4))};console.log('spr,ip,ag',k,'resumo',(100*Math.sqrt(L.reduce((s,[x,y,w,h])=>s+w*(dot(x,c)+fit[k].d[h]-y)**2,0)/L.reduce((s,l)=>s+l[2],0))).toFixed(1)+'%\n'+txt.join('\n'))}
fs.writeFileSync(process.argv[4],JSON.stringify({sprs:[...sprs].sort((a,b)=>a-b),fit}))
