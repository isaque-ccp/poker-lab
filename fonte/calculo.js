// Núcleo de cálculo: avaliador de 5 a 7 cartas, equity mão/range, notação de ranges e contas de EV.
// Função única para rodar igual na página, no worker e nos testes.
function createCalc(){
 const R='AKQJT98765432',S='shdc',M=Math
 const bits=new Uint8Array(8192),hi1=new Uint16Array(8192),str=new Uint8Array(8192);for(let i=1;i<8192;i++){bits[i]=bits[i>>1]+(i&1);hi1[i]=1<<(31-M.clz32(i));let m=i<<1|i>>12&1;for(let k=9;k>=0;k--)if((m>>k&31)===31){str[i]=k+1;break}}
 const top=(m,n)=>{let o=0;while(n--&&m){const b=hi1[m];o|=b;m&=~b}return o}
 // carta = naipe*13 + valor (0=2 … 12=A)
 const card=c=>S.indexOf(c[1])*13+12-R.indexOf(c[0]),name=c=>R[12-c%13]+S[c/13|0]
 function rank(a,b,c,d){
  const all=a|b|c|d,f=bits[a]>4?a:bits[b]>4?b:bits[c]>4?c:bits[d]>4?d:0
  if(f&&str[f])return 8*2**26+str[f]
  const q=a&b&c&d;if(q)return 7*2**26+q*8192+top(all&~q,1)
  const two=a&b|a&c|a&d|b&c|b&d|c&d,odd=a^b^c^d,tr=two&odd,pr=two&~odd
  if(tr){const t=top(tr,1),r=tr&~t|pr;if(r)return 6*2**26+t*8192+top(r,1)}
  if(f)return 5*2**26+top(f,5);if(str[all])return 4*2**26+str[all]
  if(tr)return 3*2**26+tr*8192+top(all&~tr,2)
  if(pr){if(pr&pr-1){const p=top(pr,2);return 2*2**26+p*8192+top(all&~p,1)}return 2**26+pr*8192+top(all&~pr,3)}
  return top(all,5)
 }
 const evalCards=cs=>{const m=[0,0,0,0];for(const c of cs)m[c/13|0]|=1<<c%13;return rank(...m)},catOf=r=>M.floor(r/2**26)
 const combos=[],byClass=Array.from({length:169},()=>[])
 for(let a=0;a<52;a++)for(let b=a+1;b<52;b++){const x=12-a%13,y=12-b%13,l=M.min(x,y),h=M.max(x,y),k=x===y||(a/13|0)===(b/13|0)?l*13+h:h*13+l;byClass[k].push(combos.length);combos.push([a,b,k])}
 const label=i=>{const a=i/13|0,b=i%13;return R[M.min(a,b)]+R[M.max(a,b)]+(a===b?'':a<b?'s':'o')}
 // side: {hand:['As','Kd']} ou {range:[169 pesos de 0 a 1]}
 function list(side,dead){
  const no=new Set(dead);if(side.hand){const [a,b]=side.hand.map(card);return no.has(a)||no.has(b)?[]:[[a,b,1]]}
  const o=[];for(const [a,b,k] of combos){const w=side.range[k];if(w>0&&!no.has(a)&&!no.has(b))o.push([a,b,w])}return o
 }
 function rng(seed){let s=seed>>>0||1;return ()=>{s=s+0x6D2B79F5|0;let t=M.imul(s^s>>>15,1|s);t=t+M.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
 function equity({a,b,board=[],samples=400000,seed=7}){
  const bd=board.map(card),A=list(a,[...bd,...(b.hand||[]).map(card)]),B=list(b,[...bd,...(a.hand||[]).map(card)]);if(!A.length||!B.length)return null
  const need=5-bd.length,left=48-bd.length,runs=need===0?1:need===1?left:need===2?left*(left-1)/2:need===5?1712304:1e12
  const bm=[0,0,0,0];for(const c of bd)bm[c/13|0]|=1<<c%13
  let w=0,t=0,n=0
  if(A.length*B.length*runs<=4e6){
   const m=[0,0,0,0]
   const go=(k,from,used,mask,x,y,wt)=>{
    if(!k){const A0=mask.slice(),B0=mask.slice();A0[x[0]/13|0]|=1<<x[0]%13;A0[x[1]/13|0]|=1<<x[1]%13;B0[y[0]/13|0]|=1<<y[0]%13;B0[y[1]/13|0]|=1<<y[1]%13;const p=rank(A0[0],A0[1],A0[2],A0[3]),q=rank(B0[0],B0[1],B0[2],B0[3]);n+=wt;if(p>q)w+=wt;else if(p===q)t+=wt;return}
    for(let c=from;c<=52-k;c++){if(used[c])continue;const s=c/13|0,v=1<<c%13;mask[s]|=v;go(k-1,c+1,used,mask,x,y,wt);mask[s]&=~v}
   }
   for(const x of A)for(const y of B){if(x[0]===y[0]||x[0]===y[1]||x[1]===y[0]||x[1]===y[1])continue;const used=new Uint8Array(52);for(const c of [...bd,x[0],x[1],y[0],y[1]])used[c]=1;go(need,0,used,bm.slice(),x,y,x[2]*y[2])}
   return n?{win:w/n,tie:t/n,eq:(w+t/2)/n,exact:true}:null
  }
  const rnd=rng(seed),cum=L=>{let s=0;const c=L.map(x=>s+=x[2]);return ()=>{const v=rnd()*s;let lo=0,hi=c.length-1;while(lo<hi){const k=lo+hi>>1;c[k]>v?hi=k:lo=k+1}return L[lo]}},pa=cum(A),pb=cum(B),used=new Uint8Array(52)
  let tries=0
  while(n<samples&&tries++<samples*20){
   const x=pa(),y=pb();if(x[0]===y[0]||x[0]===y[1]||x[1]===y[0]||x[1]===y[1])continue
   used.fill(0);for(const c of bd)used[c]=1;used[x[0]]=used[x[1]]=used[y[0]]=used[y[1]]=1
   const m=bm.slice();for(let k=need;k;){const c=rnd()*52|0;if(used[c])continue;used[c]=1;m[c/13|0]|=1<<c%13;k--}
   const p=m.slice(),q=m.slice();p[x[0]/13|0]|=1<<x[0]%13;p[x[1]/13|0]|=1<<x[1]%13;q[y[0]/13|0]|=1<<y[0]%13;q[y[1]/13|0]|=1<<y[1]%13
   const u=rank(p[0],p[1],p[2],p[3]),v=rank(q[0],q[1],q[2],q[3]);n++;if(u>v)w++;else if(u===v)t++
  }
  if(!n)return null;const e=(w+t/2)/n;return {win:w/n,tie:t/n,eq:e,exact:false,err:1.96*M.sqrt(e*(1-e)/n)}
 }
 // Notação: "22+, A9s+, KTo-K8o, 76s:0.5, 30%". Erros voltam em bad.
 function parseRange(text,order){
  const w=new Array(169).fill(0),bad=[],idx=(a,b,s)=>a===b?a*13+b:s==='s'?M.min(a,b)*13+M.max(a,b):M.max(a,b)*13+M.min(a,b)
  for(let raw of text.split(/[,;\s]+/).filter(Boolean)){
   const [,tok,wt]=raw.match(/^([^:]*)(?::([\d.]+))?$/)||[],v=wt==null?1:M.min(1,+wt),put=(a,b,s)=>{for(const x of a===b?['']:s?[s]:['s','o'])w[idx(a,b,x)]=v}
   let m;if(!tok||!isFinite(v)){bad.push(raw);continue}
   if(/^(random|100%)$/i.test(tok)){w.fill(v);continue}
   if((m=tok.match(/^([\d.]+)%$/))&&order){topPct(+m[1],order).forEach((x,i)=>{if(x)w[i]=x*v});continue}
   const u=tok.toUpperCase().replace(/10/g,'T').replace(/S/g,'s').replace(/O/g,'o')
   if(m=u.match(/^([AKQJT2-9])([AKQJT2-9])([so]?)(\+?)$/)){let [a,b]=[R.indexOf(m[1]),R.indexOf(m[2])].sort((x,y)=>x-y);if(a===b){if(m[3]){bad.push(raw);continue}for(let k=m[4]?0:a;k<=a;k++)put(k,k,'')}else for(let k=m[4]?a+1:b;k<=b;k++)put(a,k,m[3]);continue}
   if(m=u.match(/^([AKQJT2-9])([AKQJT2-9])([so]?)-([AKQJT2-9])([AKQJT2-9])([so]?)$/)){const p=[m[1],m[2],m[4],m[5]].map(c=>R.indexOf(c));if(p[0]===p[1]&&p[2]===p[3]&&!m[3]&&!m[6]){for(let k=M.min(p[0],p[2]);k<=M.max(p[0],p[2]);k++)put(k,k,'');continue}
    if(p[0]===p[2]&&p[0]<p[1]&&p[0]<p[3]&&m[3]===m[6]){for(let k=M.min(p[1],p[3]);k<=M.max(p[1],p[3]);k++)put(p[0],k,m[3]);continue}}
   bad.push(raw)
  }
  return {w,bad}
 }
 function formatRange(w){
  const out=[],r=x=>M.round(x*100)/100,runs=(cells,names,first)=>{for(let i=0;i<cells.length;i++){const v=r(w[cells[i]]);if(!v)continue;let j=i;while(j+1<cells.length&&r(w[cells[j+1]])===v)j++;const s=v===1?'':':'+v;out.push((i===j?names[i]:i===0?names[j]+'+':names[i]+'-'+names[j])+s);i=j}}
  runs(Array.from({length:13},(_,i)=>i*14),Array.from({length:13},(_,i)=>R[i]+R[i]))
  for(const s of ['s','o'])for(let a=0;a<12;a++){const ks=Array.from({length:12-a},(_,i)=>a+1+i);runs(ks.map(k=>s==='s'?a*13+k:k*13+a),ks.map(k=>R[a]+R[k]+s))}
  return out.join(', ')
 }
 const count=i=>byClass[i].length
 function topPct(p,order){let left=M.min(100,M.max(0,p))*13.26;const o=new Array(169).fill(0);for(const i of order){o[i]=M.min(1,left/count(i));left-=o[i]*count(i);if(left<=1e-9)break}return o}
 // Força das mãos feitas de um range em um board, sem contar o que é só da mesa.
 const kinds=['Straight flush','Quadra','Full house','Flush','Sequência','Trinca','Dois pares','Overpair','Top pair','Par médio ou baixo','Flush draw','Draw para sequência','Nada']
 function boardMix(w,board,known=[]){
  const bd=board.map(card),dead=new Set([...bd,...known.map(card)]),sum=new Array(kinds.length).fill(0),br=bd.map(c=>c%13),mx=M.max(...br),bc=bd.length>=5?catOf(evalCards(bd)):null;let total=0
  const bcount={};br.forEach(x=>bcount[x]=(bcount[x]||0)+1);const bpairs=Object.values(bcount).filter(x=>x>=2).length,bmax=M.max(...Object.values(bcount))
  const straightOf=ms=>str[ms]
  for(const [a,b,k] of combos){const v=w[k];if(!v||dead.has(a)||dead.has(b))continue;total+=v
   const all=[...bd,a,b],c=catOf(evalCards(all)),x=a%13,y=b%13;let i=12
   const boardOnly=bc!=null&&evalCards(all)===evalCards(bd)
   if(!boardOnly){
    if(c===8)i=0;else if(c===7&&bmax<4)i=1;else if(c===6)i=2;else if(c===5)i=3;else if(c===4)i=4;else if(c===3&&bmax<3)i=5
    else if(c===1||c===2||c===3){const hits=new Set([x,y].filter(r=>bcount[r]===1)).size;if(hits===2)i=6;else if(x===y)i=x>mx?7:9;else if(hits){i=[x,y].includes(mx)?8:9}}
   }
   if(i>=9&&bd.length<5){const m=[0,0,0,0];for(const q of all)m[q/13|0]|=1<<q%13;const hs=[a/13|0,b/13|0]
    const fd=m.some((z,s)=>bits[z]===4&&hs.includes(s));let sd=false;if(!str[m[0]|m[1]|m[2]|m[3]]){const u=m[0]|m[1]|m[2]|m[3],bu=br.reduce((o,r)=>o|1<<r,0);for(let r=0;r<13;r++)if(!(u>>r&1)&&straightOf(u|1<<r)&&!straightOf(bu|1<<r))sd=true}
    if(i===12)i=fd?10:sd?11:12}
   sum[i]+=v}
  return {total,rows:kinds.map((n,i)=>({n,v:sum[i],p:total?sum[i]/total:0}))}
 }
 const ev={
  need:(call,pot)=>call/(pot+call),
  call:(call,pot,eq)=>eq*(pot+call)-call,
  shove:(pot,risk,match,fold,eq)=>fold*pot+(1-fold)*(eq*(pot+risk+match)-risk),
  shoveNeed:(pot,risk,match,eq)=>{const c=eq*(pot+risk+match)-risk;return c>=0?0:-c/(pot-c)},
  bluff:(pot,bet)=>bet/(pot+bet),mdf:(pot,bet)=>pot/(pot+bet),
  outs:(n,cards)=>cards===2?1-(47-n)*(46-n)/(47*46):n/46
 }
 return {card,name,evalCards,catOf,combos,byClass,count,label,equity,parseRange,formatRange,topPct,boardMix,ev,list}
}
