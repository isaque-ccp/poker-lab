// Pedidos para medir quanto do pote cada mão leva. Uso: node calibrar.js solver > a.jsonl     node calibrar.js equidade > b.jsonl
// Cenas com ranges parecidos com os da mesa: [quem é o agressor (1 = em posição), % do fora de posição, % em posição, topo que não está no range de quem só pagou, SPRs]
const {C,E,combos}=require('./comum'),all=Array(169).fill(1)
const ord=[...Array(169).keys()].map(i=>[i,E.versus(i,all)+(C.label(i)[2]==='s'?.035:0)+(C.label(i).length===2?.05:0)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])
const top=p=>C.topPct(p,ord),menos=(a,b)=>a.map((x,i)=>x*(1-.85*b[i])),SRP=[4.5,11],T3=[1.5,3.5]
const cenas=[[1,45,45,10,SRP],[1,28,17,4,SRP],[0,27,13,5,SRP],[0,11,8,3,SRP],[0,52,60,10,SRP],[1,14,9,3,T3],[0,12,20,4,T3]]
const ranges=([ag,o,i,t])=>[ag?menos(top(o),top(t)):top(o),ag?top(i):menos(top(i),top(t))].map((w,k)=>{const perto=top(Math.min(100,1.5*[o,i][k]+18));return combos(w.map((x,h)=>Math.max(x,.02*perto[h])))}) // mãos um pouco fora do range entram com peso mínimo, só para serem medidas
// Flops: sorteia muitos conjuntos e fica com o que tem valores, naipes e pares mais perto do baralho real.
const N='23456789TJQKA',P='cdhs';let x=7;const rnd=n=>(x=(x*48271)%2147483647)%n
function flops(n){let melhor,nota=1e9;for(let t=0;t<30000;t++){const l=[];while(l.length<n){const s=new Set;while(s.size<3)s.add(rnd(52));l.push([...s])}
 const v=Array(13).fill(0);let mono=0,dois=0,par=0,con=0;for(const f of l){f.forEach(c=>v[c>>2]++);const q=new Set(f.map(c=>c&3)).size,r=new Set(f.map(c=>c>>2)).size;mono+=q===1;dois+=q===2;par+=r<3;const o=f.map(c=>c>>2).sort((a,b)=>a-b);con+=r===3&&o[2]-o[0]<5}
 const e=v.reduce((s,y)=>s+(y-3*n/13)**2,0)/n*2+(mono-.052*n)**2+(dois-.551*n)**2*.5+(par-.171*n)**2+(con-.145*n)**2;if(e<nota){nota=e;melhor=l}}return melhor.map(f=>f.map(c=>N[c>>2]+P[c&3]))}
const eq=process.argv[2]==='equidade',lista=flops(eq?60:16),pronto=cenas.map(ranges)
for(const m of lista)cenas.forEach(([ag,,,,sprs],k)=>{const [oop,ip]=pronto[k];for(const spr of eq?[0]:sprs)console.log(JSON.stringify({id:[k,spr,ag,m.join(' ')],mesa:m,pote:600,stack:eq?1:spr*600|0,oop,ip,agressor:ag,iter:eq?0:100,alvo:eq?9:.025}))})
