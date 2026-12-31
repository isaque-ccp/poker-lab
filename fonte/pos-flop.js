// Pós-flop: flops já resolvidos (solver/biblioteca.js) e turn/river resolvidos na hora pelo mesmo solver.
let POS=null;const posIndex=()=>POS??=JSON.parse($('#posdata').textContent),b64=s=>{const t=atob(s),b=new Uint8Array(t.length);for(let i=0;i<b.length;i++)b[i]=t.charCodeAt(i);return b}
const rankS='23456789TJQKA',suitS='cdhs',cardS=n=>rankS[n>>2]+suitS[n&3],cardN=c=>4*rankS.indexOf(c[0])+suitS.indexOf(c[1])
const comboCards=[];for(let a=0;a<52;a++)for(let b=a+1;b<52;b++)comboCards.push([a,b])
const comboIx=(a,b)=>{if(a>b)[a,b]=[b,a];return a*(101-a)/2+b-1},comboClass=c=>handIndex(comboCards[c].map(cardS).sort((x,y)=>ranks.indexOf(x[0])-ranks.indexOf(y[0])))
async function loadFlop(k,perm=[0,1,2,3]){
 const [id,z]=posIndex()[k],buf=new Uint8Array(await new Response(new Blob([b64(z)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()),L=new DataView(buf.buffer).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(buf.subarray(4,4+L)));let q=4+L;const take=n=>buf.subarray(q,q+=n),pc=n=>(n>>2)*4+perm[n&3]
 const s={k,id,S:id[2],i:id[0],j:id[1],pot:h.pot,st:h.st,agg:h.ag,err:h.er,board:id[3].split(' ').map(c=>cardS(pc(cardN(c)))),c:h.p.map(x=>x.map(c=>comboIx(...comboCards[c].map(pc)))),n:{}}
 s.w=s.c.map(c=>Float32Array.from(take(c.length),x=>x/200));for(const [key,j,a] of h.n){const N=s.c[j].length;s.n[key]={j,a,eq:Float32Array.from(take(N),x=>x/200),s:a.map(()=>Float32Array.from(take(N),x=>x/200)),loss:a.map(()=>Float32Array.from(take(N),x=>x/4))}}
 return s
}
const seatOf=(s,p)=>pos9[(s.i===7)===(p===0)?s.i:s.j],isOpener=(s,p)=>(s.i===7)===(p===0)
// Flop só tem check para quem está fora de posição quando o outro abriu: essa jogada não vira nó.
const rootKey=s=>s.n['']?'':'0'
let postW=null,postLocal=null,postSeq=0;const postWait=new Map()
function postCall(op,arg){
 if(postW===null){try{postW=new Worker(URL.createObjectURL(new Blob([createPost+';let P;onmessage=async m=>{const d=m.data;if(d.wasm){P=createPost(d.wasm);return}try{const p=await P;postMessage({id:d.id,r:p[d.op](d.arg)})}catch(e){P=null;postMessage({id:d.id,e:String(e)})}}'],{type:'text/javascript'})));postW.onmessage=m=>{const j=postWait.get(m.data.id);postWait.delete(m.data.id);m.data.e?j?.no(Error(m.data.e)):j?.ok(m.data.r)};postW.postMessage({wasm:b64($('#wasmdata').textContent.trim())})}catch{postW=false}}
 if(postW)return new Promise((ok,no)=>{const id=++postSeq;postWait.set(id,{ok,no});postW.postMessage({id,op,arg})});return (postLocal??=createPost(b64($('#wasmdata').textContent.trim()))).then(p=>p[op](arg))
}
// O que a mão tem agora, em palavras
function describe(hc,board){
 const cs=[...hc,...board],ev=x=>calc.catOf(calc.evalCards(x.map(calc.card))),c=ev(cs),R=x=>12-ranks.indexOf(x[0]),b=board.map(R).sort((x,y)=>y-x),h=hc.map(R),onB=board.length>=5?ev(board):-1;let t=['Carta alta','Um par','Dois pares','Trinca','Sequência','Flush','Full house','Quadra','Straight flush'][c]
 if(c===1){if(h[0]===h[1])t=h[0]>b[0]?'Overpair':h[0]<b.at(-1)?'Par na mão, abaixo da mesa':'Par na mão, no meio da mesa';else{const m=h.find(x=>b.includes(x));t=m==null?'Só o par da mesa':m===b[0]?'Top pair':m===b.at(-1)?'Par mais baixo da mesa':'Par do meio'}}
 if(onB===c&&c>1)t+=' (da mesa)'
 let draw=0;const d=[];if(board.length<5&&c<5){if(suitKeys.split('').some(s=>cs.filter(x=>x[1]===s).length===4&&hc.some(x=>x[1]===s))){d.push('flush draw');draw+=9}
  if(c<4){const set=new Set(cs.map(R)),has=(s,n)=>[0,1,2,3,4].every(k=>{const v=n-k;return s.has(v<0?12:v)}),made=s=>[3,4,5,6,7,8,9,10,11,12].some(n=>has(s,n)),bs=new Set(b),o=[...Array(13).keys()].filter(r=>!set.has(r)&&made(new Set([...set,r]))&&!made(new Set([...bs,r])));if(o.length>1){d.push('sequência aberta');draw+=8}else if(o.length){d.push('sequência com uma carta no meio');draw+=4}}}
 return {t:t+(d.length?' + '+d.join(' e '):''),c,draw}
}
const actName=(a,s)=>{const x=num(a[1]/100,a[1]%100?1:0)+' BB',p=s?` (${num(100*a[1]/s,0)}% do pote)`:'';return ['Fold','Check','Call','Apostar '+x+p,'Aumentar para '+x,'All-in '+x][a[0]]},actCol=a=>a[0]===0?'#365471':a[0]<=2?'#20866a':a[0]===5?'#8d3aa8':null
const actColors=as=>{let k=0;return as.map(a=>actCol(a)??['#e08a5b','#ce5465','#a63a5b'][k++])}
// Treino: jogar a mão até o fim
const oset={cena:'',S:0,side:'',k:null},ostats=store.get('posflop',{n:0,ok:0,loss:0,by:{}});let oh=null,oseq=0
const cenas=()=>[...new Set(posIndex().map(x=>x[0][0]+'-'+x[0][1]))],cenaName=c=>{const [i,j]=c.split('-');return `${pos9[i]} abre, ${pos9[j]} paga`}
const draw1=(w,ok=()=>true)=>{let z=0;for(let i=0;i<w.length;i++)if(ok(i))z+=w[i];let r=Math.random()*z;for(let i=0;i<w.length;i++)if(ok(i)&&w[i]>0&&(r-=w[i])<=0)return i;return -1}
const clash=(a,b)=>a.some(x=>b.includes(x))
async function newPost(){
 const id=++oseq;oh=null;drawPost();const I=posIndex(),list=I.map((x,k)=>k).filter(k=>oset.k!=null?k===oset.k:(!oset.cena||I[k][0][0]+'-'+I[k][0][1]===oset.cena)&&(!oset.S||I[k][0][2]===oset.S)),p=[0,1,2,3].sort(()=>Math.random()-.5),s=await loadFlop(list[Math.floor(Math.random()*list.length)],p);if(id!==oseq)return
 const hero=oset.side==='open'?(isOpener(s,0)?0:1):oset.side==='call'?(isOpener(s,0)?1:0):+(Math.random()<.5),hi=draw1(s.w[hero]),hc=s.c[hero][hi],vi=draw1(s.w[1-hero],i=>!clash(comboCards[s.c[1-hero][i]],comboCards[hc]))
 oh={s,hero,hi,hc,vc:s.c[1-hero][vi],vi,street:0,h:rootKey(s),line:[],board:[...s.board],pot:s.pot,st:[s.st,s.st],bet:[0,0],reach:s.w.map(w=>Float32Array.from(w)),log:[],dec:[],agg:null,wait:null,node:null,ans:null,end:null,busy:false}
 if(rootKey(s)==='0')oh.log.push([0,0,[1,0]]);oh.node=s.n[oh.h];await flow(id)
}
const myIx=()=>oh.street?oh.node.ids.indexOf(oh.hc):oh.hi
// Avança até a próxima decisão sua ou o fim da mão
async function flow(id=oseq){
 for(;;){if(id!==oseq||!oh||oh.end)break;const n=oh.node;if(!n){break}
  if(n.j===oh.hero){oh.ans=null;break}
  const i=oh.street?n.ids.indexOf(oh.vc):oh.vi,a=draw1(n.s.map(x=>Math.max(0,x[i])));await act(a<0?0:a,id)}
 if(id===oseq&&page===3&&drillTab===3)drawPost()
}
async function act(k,id=oseq){
 const n=oh.node,j=n.j,a=n.a[k],b=oh.bet;oh.log.push([oh.street,j,a]);if(!oh.street)for(let i=0;i<oh.reach[j].length;i++)oh.reach[j][i]*=n.s[k][i]
 const add=a[0]===2?Math.min(oh.st[j],b[1-j]-b[j]):a[0]>=3?a[1]-b[j]:0;oh.st[j]-=add;b[j]+=add;oh.pot+=add;if(a[0]>=3)oh.agg=j;oh.line.push(k);oh.h+=k
 if(a[0]===0)return finish(1-j)
 const closed=a[0]===2||a[0]===1&&j===1;if(!closed){oh.node=oh.street?await deep(oh.line):oh.s.n[oh.h];if(id===oseq&&!oh.node)finish(null);return}
 oh.bet=[0,0];if(oh.board.length===5)return finish(null);const dead=[...comboCards[oh.hc],...comboCards[oh.vc]].map(cardS),deal=()=>{const d=deck.filter(c=>!dead.includes(c)&&!oh.board.includes(c)),c=d[Math.floor(Math.random()*d.length)];oh.board.push(c);return c}
 if(Math.min(...oh.st)<1){while(oh.board.length<5)deal();return finish(null)}
 const c=deal(),first=oh.street===0;oh.street++
 if(first){oh.line=[];oh.node=null;oh.busy=true;if(page===3&&drillTab===3)drawPost()
  const full=p=>{const o=new Float32Array(1326);let m=0;oh.reach[p].forEach((w,i)=>{o[oh.s.c[p][i]]=w;m=Math.max(m,w)});for(let i=0;i<1326;i++)o[i]=o[i]/m<.002?0:o[i]/m;const own=p===oh.hero?oh.hc:oh.vc;o[own]=Math.max(o[own],.02);return o}
  const err=await postCall('solve',{board:oh.board,pot:Math.round(oh.pot),stack:Math.round(Math.min(...oh.st)),agg:oh.agg==null?0:oh.agg,oop:full(0),ip:full(1),iter:160,target:.006});if(id!==oseq)return;oh.busy=false;if(err<0){oh.failed=true;return finish(null)}
 }else oh.line.push(cardN(c))
 oh.agg=null;oh.node=await deep(oh.line);await skip(id)
}
async function deep(line){const n=await postCall('node',line);return n.end||n.chance?null:{...n,loss:n.a.map((_,k)=>Float32Array.from(n.ev[k],(x,i)=>{let m=-1e9;for(const e of n.ev)m=Math.max(m,e[i]);return 100*(m-x)/oh.pot}))}}
// Nó com uma ação só (check obrigatório): anda sozinho
async function skip(id){while(id===oseq&&oh.node&&oh.node.a.length===1&&!oh.end)await act(0,id)}
function finish(w){
 const o=oh;o.node=null;if(w==null){while(o.board.length<5&&!o.failed)o.board.push(deck.find(c=>!o.board.includes(c)&&![...comboCards[o.hc],...comboCards[o.vc]].map(cardS).includes(c)));if(o.failed)o.end={failed:true};else{const v=[o.hc,o.vc].map(c=>calc.evalCards([...comboCards[c].map(cardS),...o.board].map(calc.card)));o.end={show:true,w:v[0]===v[1]?null:v[0]>v[1]?o.hero:1-o.hero}}}else o.end={w}
 const loss=o.dec.reduce((a,d)=>a+(d.g===2?0:d.bb),0);o.end.loss=loss
}
function answerPost(k){
 const o=oh;if(!o||o.ans||!o.node||o.node.j!==o.hero||o.busy)return;const n=o.node,i=myIx(),f=n.s.map(x=>x[i]),l=n.loss.map(x=>x[i]),g=f[k]>=.2||l[k]<=1?2:l[k]<=5?1:0,bb=l[k]/100*o.pot/100,best=f.indexOf(Math.max(...f))
 o.ans={k,f,l,g,bb,best,n,i,pot:o.pot,bet:[...o.bet],board:[...o.board],street:o.street};o.dec.push(o.ans);const t=['Flop','Turn','River'][o.street],s=ostats.by[t]??={n:0,ok:0,loss:0};for(const x of [ostats,s]){x.n++;x.ok+=g===2?1:0;x.loss+=g===2?0:bb}store.set('posflop',ostats);logDay(g===2);drawPost()
}
async function goPost(){const o=oh;if(!o?.ans||o.busy)return;const k=o.ans.k,id=oseq;o.ans=null;try{await act(k,id);await flow(id)}catch{if(id===oseq){oh.failed=true;oh.busy=false;finish(null);postW?.terminate?.();postW=null;drawPost()}}}
const mixOf=(n,w)=>{let z=0;const s=n.a.map(()=>0);for(let i=0;i<w.length;i++){z+=w[i];n.a.forEach((_,k)=>s[k]+=w[i]*n.s[k][i])}return s.map(x=>z?100*x/z:0)}
const nodeW=(o,a)=>a.street?a.n.w:o.reach[a.n.j]
function postWhy(o,a){
 const n=a.n,eq=n.eq[a.i],d=describe(comboCards[o.hc].map(cardS),a.board),best=n.a[a.best],face=n.a.some(x=>x[0]===0),e=num(100*eq,0)+'%',mix=mixOf(n,nodeW(o,a)),last=a.board.length===5;let t=`Você tem <b>${d.t.toLowerCase()}</b> e ${e} de chance contra o range dele neste momento. `
 if(face){const pay=Math.min(a.bet[1-o.hero]-a.bet[o.hero],o.st[o.hero]),need=pay/(a.pot+pay);t+=`Para pagar, precisa de <b>${num(100*need,0)}%</b> (${num(pay/100,1)} ÷ ${num((a.pot+pay)/100,1)}). `
  t+=best[0]===0?(eq>=need?last?'Fica perto do limite, e o fold rende um pouco mais.':'A conta parece dar, mas ele ainda pode apostar de novo, e sua mão perde parte dessa chance.':'Não chega ao preço: fold.'):best[0]===2?(eq>=need?'O preço compensa: call.':'Falta pouco agora, mas quando a mão melhora ela ganha mais: call.'):eq>.6?'Mão forte: aumente para o pote crescer.':'Aumentar aqui funciona como '+(d.draw&&!last?'semi-blefe: você ganha se ele desistir e ainda pode melhorar.':'blefe: faz mãos melhores desistirem.')
 }else if(best[0]>=3)t+=eq>=.6?'<b>Aposte por valor:</b> mãos piores ainda pagam.':d.draw&&!last?'<b>Semi-blefe:</b> você ganha se ele desistir e ainda pode melhorar se ele pagar.':eq<.42?'<b>Blefe:</b> no showdown ganharia pouco, e a aposta faz mãos melhores desistirem.':'<b>Aposta de proteção:</b> cobra mãos que ainda podem te passar.'
 else t+=eq>=.6?'Mesmo forte, o check rende mais: esconde sua força e deixa ele apostar.':eq>=.38?'<b>Valor de showdown:</b> se apostar, as piores desistem e as melhores pagam. Check.':'Mão fraca para este momento. Dê check e não coloque mais fichas.'
 const agg=n.a.map((x,k)=>x[0]>=3?mix[k]:0).reduce((x,y)=>x+y,0);return t+`</p><p style="margin-top:6px">Com o range todo, o solver ${face?`desiste ${num(mix[0],0)}%, paga ${num(mix[1],0)}%${agg>.5?' e aumenta '+num(agg,0)+'%':''}`:`aposta ${num(agg,0)}% e dá check ${num(100-agg,0)}%`} neste ponto.`
}
function classGrid(n,w,c){const g=Array.from({length:169},()=>({w:0,s:n.a.map(()=>0)}));for(let i=0;i<c.length;i++)if(w[i]>.001){const x=g[comboClass(c[i])];x.w+=w[i];n.a.forEach((_,k)=>x.s[k]+=w[i]*n.s[k][i])}return g}
function wirePost(id,n,w,c,box,h){
 const g=classGrid(n,w,c),cols=actColors(n.a),mx=Math.max(...g.map((x,i)=>x.w/cells[i].n)),paint=x=>{let p=0;return x.w?'linear-gradient(90deg,'+x.s.map((v,k)=>[cols[k],100*v/x.w]).reverse().map(([q,v])=>{const y=`${q} ${p}% ${p+v}%`;p+=v;return y}).join(',')+')':'#20262e'}
 ;[...$('#'+id).children].forEach((b,i)=>{b.style.background=paint(g[i]);b.style.opacity=g[i].w?Math.max(.45,Math.min(1,g[i].w/cells[i].n/mx)):.5;b.classList.toggle('mine',i===h);b.setAttribute('aria-label',cells[i].name+(g[i].w?': '+n.a.map((a,k)=>actName(a)+' '+num(100*g[i].s[k]/g[i].w,0)+'%').join(', '):': fora do range'))})
 const d=i=>{const list=[];for(let q=0;q<c.length;q++)if(w[q]>.001&&comboClass(c[q])===i)list.push(q);$(box).innerHTML=`<strong style="font-size:17px">${cells[i].name}</strong>${list.length?list.map(q=>{let p=0;return `<div class="combo">${minis(comboCards[c[q]].map(cardS).sort((x,y)=>ranks.indexOf(x[0])-ranks.indexOf(y[0]))).replace('"mini"','"mini inline"')}<span class="mix">${n.a.map((_,k)=>`<i style="width:${100*n.s[k][q]}%;background:${cols[k]}"></i>`).join('')}</span><small>${num(100*n.eq[q],0)}%</small></div>`}).join('')+'<small style="display:block;margin-top:8px">O número é a chance de vencer contra o range dele.</small>':'<p>Fora do range neste ponto.</p>'}`}
 const f=g.findIndex(x=>x.w);if(h!=null)d(h);else if(f<0)$(box).innerHTML='<p>O solver quase nunca chega a este ponto.</p>';else d(f);$('#'+id).onpointerover=e=>{const i=e.target.closest('[data-i]')?.dataset.i;if(i!=null)d(+i)};$('#'+id).onclick=e=>{const i=e.target.closest('[data-i]')?.dataset.i;if(i!=null)d(+i)}
}
const legendPost=(n,w,pot)=>{const m=mixOf(n,w),c=actColors(n.a);return `<div class="legend">${n.a.map((a,k)=>`<span><i style="background:${c[k]}"></i>${actName(a,pot)} <b>${num(m[k],0)}%</b></span>`).join('')}</div>`}
function drawPost(){
 const o=oh,st=ostats,sel=(l,k,x,f='')=>`<label><small>${l}</small><select onchange="oset.${k}=${f}this.value;oset.k=null;newPost()">${x.map(([v,n])=>`<option value="${v}" ${v===oset[k]?'selected':''}>${n}</option>`).join('')}</select></label>`
 const top=trainerTabs()+`<div class="row wrap"><h1>Pós-flop</h1><div class="stat"><span><b>${st.n}</b>decisões</span><span><b>${st.n?num(100*st.ok/st.n,0):0}%</b>certas</span><span><b>${num(st.n?st.loss/st.n:0)}</b>BB por decisão</span></div></div>
 <section class="labbar" style="grid-template-columns:1.4fr 1fr 1fr">${sel('Situação','cena',[['','Todas'],...cenas().map(c=>[c,cenaName(c)])])}${sel('Você é','side',[['','Qualquer um'],['open','Quem abriu'],['call','Quem pagou']])}${sel('Stacks','S',[[0,'Todos'],...[...new Set(posIndex().map(x=>x[0][2]))].sort((a,b)=>a-b).map(d=>[d,d+' BB'])],'+')}</section>`
 if(!o){main.innerHTML=top+'<section><p>Preparando a mão…</p></section>';return}
 const s=o.s,me=o.hero,a=o.ans,n=o.node,f=x=>num(x/100,1),nm=p=>p===me?'Você':seatOf(s,p),verb=x=>['desiste','dá check','paga','aposta '+f(x[1]),'aumenta para '+f(x[1]),'vai all-in ('+f(x[1])+')'][x[0]],end=o.end,[V,H]=[o.vc,o.hc].map(c=>comboCards[c].map(cardS).sort((x,y)=>ranks.indexOf(x[0])-ranks.indexOf(y[0])))
 const seat=(p,y)=>`<div class="seat ${n&&n.j===p?'view':''}" style="cursor:default;left:50%;top:${y}%;width:128px"><b>${seatOf(s,p)}${p===me?' · você':''}</b><span class="st">${f(o.st[p])} BB</span>${p!==me&&end&&!end.failed?minis(V):''}<span class="act dim">${o.bet[p]?'apostou '+f(o.bet[p]):(p?'em posição':'fala primeiro')}</span></div>`
 const last=o.log.filter(x=>x[1]!==me).at(-1),streets=['Flop','Turn','River']
 main.innerHTML=top+(oset.k!=null?`<div class="note">Treinando sempre este flop. <button style="padding:4px 9px" onclick="oset.k=null;newPost()">Voltar aos variados</button></div>`:'')+`
 <p class="sub" style="margin-top:12px">${pos9[s.i]} abriu, ${pos9[s.j]} pagou. Stacks de ${s.S} BB.</p>
 <div class="oval hu">${seat(1-me,13)}<div class="mid"><small>Pote ${f(o.pot)} BB</small>${cards(o.board)}<b style="font-size:13px">${o.busy?'Calculando o turn…':end?(end.failed?'Não consegui calcular esta mão.':end.w==null?'Pote dividido':end.w===me?'Você leva o pote':seatOf(s,1-me)+' leva o pote'):last?seatOf(s,1-me)+' '+verb(last[2]):''}</b></div>${seat(me,87)}</div>
 <div class="heroine"><small>Suas cartas</small>${cards(H)}</div>
 ${!end&&n&&n.j===me&&!o.busy?`<div class="acts">${n.a.map((x,k)=>`<button class="${a?(k===a.best?'right':k===a.k?'wrong':''):x[0]?'':'alt'}" ${a?'disabled':''} onclick="answerPost(${k})">${actName(x,x[0]===3?o.pot:0)}${a?`<small>${num(100*a.f[k],0)}%</small>`:''}</button>`).join('')}</div>`:''}
 ${a?`<section aria-live="polite"><h2 class="${a.g===2?'green':a.g?'':'neg'}">${a.g===2?(a.k===a.best?'Certo!':'Certo, o solver também joga assim.'):a.g?'Quase. O solver prefere '+actName(n.a[a.best]).toLowerCase()+'.':'O melhor era '+actName(n.a[a.best]).toLowerCase()+'.'}</h2><p style="margin-top:6px">${postWhy(o,a)}</p>${a.g<2?`<p style="margin-top:6px">Sua escolha custou cerca de ${num(a.bb)} BB.</p>`:''}<div class="tools"><button class="primary" onclick="goPost()">Continuar a mão →</button>${askBtn('post')}</div>
 <details><summary>Ver a estratégia do range inteiro</summary><div class="studio" style="margin-top:12px"><div>${legendPost(n,nodeW(o,a),o.pot)}${gridHTML('postgrid')}</div><aside class="labside" id="posthand"></aside></div></details></section>`:''}
 ${end?`<section aria-live="polite"><h2>Fim da mão</h2>${end.failed?'':`<p style="margin-top:6px">${seatOf(s,1-me)} tinha ${minis(V).replace('"mini"','"mini inline"')} ${end.show?describe(V,o.board).t.toLowerCase()+'. Você: '+describe(H,o.board).t.toLowerCase()+'.':''}</p>`}${o.dec.map(d=>`<div class="kv"><span>${streets[d.street]}: ${actName(d.n.a[d.k]).toLowerCase()}</span><b class="${d.g===2?'green':d.g?'':'neg'}">${d.g===2?'certo':(d.g?'quase':'erro')+' · −'+num(d.bb)+' BB'}</b></div>`).join('')||'<p>Você não teve decisão nesta mão.</p>'}<button class="primary" style="margin-top:14px" onclick="newPost()">Nova mão →</button></section>`:''}
 <section><h2>Ações</h2><ol class="log">${streets.map((t,q)=>{const l=o.log.filter(x=>x[0]===q);return l.length?`<li class="st">${t}</li>`+l.map(x=>`<li><span class="chip">${nm(x[1])} ${verb(x[2])}</span></li>`).join(''):''}).join('')}</ol></section>
 <p class="fine">Resposta do solver com os tamanhos de aposta mostrados, em fichas, dois jogadores. A cor do resultado vem da decisão, não de quem ganhou o pote.</p>`
 if(a){const w=nodeW(o,a),c=o.street?n.ids:s.c[me];wirePost('postgrid',n,w,c,'#posthand',comboClass(o.hc))}
}
// Explorador de flops
const fv={cena:'',S:50,k:null,h:null};let fsol=null
async function flopPage(){
 const I=posIndex();fv.cena||=cenas()[0];if(!I.some(x=>x[0][2]===fv.S&&x[0][0]+'-'+x[0][1]===fv.cena))fv.S=I.find(x=>x[0][0]+'-'+x[0][1]===fv.cena)[0][2];const list=I.map((x,k)=>k).filter(k=>I[k][0][0]+'-'+I[k][0][1]===fv.cena&&I[k][0][2]===fv.S);if(!list.includes(fv.k)){const old=fv.k!=null&&I[fv.k][0][3];fv.k=list.find(k=>I[k][0][3]===old)??list[0];fv.h=null}
 if(fsol?.k!==fv.k){main.innerHTML=rangeTabs()+'<h1>Flops</h1><section><p>Abrindo…</p></section>';const k=fv.k,s=await loadFlop(k);if(fv.k!==k)return;fsol=s;if(page===2&&rangeTab===2)show(2);return}
 const s=fsol;if(fv.h==null||!s.n[fv.h])fv.h=rootKey(s);const n=s.n[fv.h],p=n.j,w=Float32Array.from(s.w[p]);let pot=s.pot,b=[0,0],crumbs=[];for(let q=0;q<fv.h.length;q++){const key=fv.h.slice(0,q),m=s.n[key];if(!m)continue;const k=+fv.h[q],a=m.a[k];if(m.j===p)for(let i=0;i<w.length;i++)w[i]*=m.s[k][i];if(a[0]>=3){pot+=a[1]-b[m.j];b[m.j]=a[1]}crumbs.push([key,seatOf(s,m.j)+': '+actName(a)])}
 const sel=(l,k,o,f='')=>`<label><small>${l}</small><select onchange="fv.${k}=${f}this.value;flopPage2()">${o.map(([v,t])=>`<option value="${v}" ${v===fv[k]?'selected':''}>${t}</option>`).join('')}</select></label>`
 main.innerHTML=rangeTabs()+`<h1>Flops</h1><p class="sub">Escolha uma mesa e veja o que o solver faz com cada mão.</p><div class="labbar" style="padding:0;grid-template-columns:2fr 1fr">${sel('Situação','cena',cenas().map(c=>[c,cenaName(c)]))}${sel('Stacks','S',[...new Set(I.map(x=>x[0][2]))].sort((x,y)=>x-y).map(d=>[d,d+' BB']),'+')}</div>
 <div class="floplist">${list.map(k=>`<button class="${k===fv.k?'on':''}" aria-label="Flop ${I[k][0][3]}" onclick="fv.k=${k};fv.h=null;flopPage2()">${minis(I[k][0][3].split(' '))}</button>`).join('')}</div>
 <section><div class="group wrap" style="gap:4px;margin-bottom:10px">${rootKey(s)==='0'?`<small>${seatOf(s,0)} dá check ›</small>`:''}${crumbs.map(([k,t])=>`<button style="padding:6px 9px" onclick="fv.h='${k}';flopPage2()">${t}</button><small>›</small>`).join('')}<b>${seatOf(s,p)} decide</b></div>
 ${legendPost(n,w,b[0]||b[1]?0:pot)}<div class="studio" style="margin-top:10px"><div>${gridHTML('flopgrid')}</div><aside class="labside"><div class="kv" style="margin-top:0"><span class="dim">Pote</span><b>${num(pot/100,1)} BB</b></div><div class="kv"><span class="dim">Chance média do range</span><b>${num(100*w.reduce((t,x,i)=>t+x*n.eq[i],0)/(w.reduce((t,x)=>t+x,0)||1),0)}%</b></div><div class="brush" id="flophand"></div><div class="brush"><small>Se ${seatOf(s,p)} fizer:</small><div class="group wrap" style="gap:5px;margin-top:7px">${n.a.map((a,k)=>s.n[fv.h+k]?`<button style="padding:7px 10px" onclick="fv.h='${fv.h+k}';flopPage2()">${actName(a)}</button>`:'').join('')||'<small>A mão acaba ou vai para o turn.</small>'}</div></div><div class="brush"><button class="primary" onclick="oset.k=${fv.k};drillTab=3;newPost();show(3)">Treinar este flop</button></div></aside></div>
 <p class="fine">Mãos mais apagadas aparecem menos no range. Erro da solução: ${num(s.err,1)}% do pote.</p></section>`
 wirePost('flopgrid',n,w,s.c[p],'#flophand')
}
const flopPage2=()=>{const y=scrollY,m=main.scrollTop;show(2);scrollTo(0,y);main.scrollTop=m}
