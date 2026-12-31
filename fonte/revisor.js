// Revisor: avalia as decisões importadas em workers próprios, sem travar o laboratório.
let revTab=0,myHands=store.get('maos',[]),rp={i:-1,k:0,filter:'all'}
const review={seen:[],spots:[],info:null,pay:'auto',limit:20,done:0,run:0,filter:-1,show:15,demo:false,msg:'',texts:[]}
try{const o=JSON.parse(localStorage.pokerlab_revisor||'{}');Object.assign(review,o)
 // Versão antiga: refaz as decisões a partir das mãos guardadas, agora com todas as situações.
 if(o.spots&&o.v!==2){review.limit=20;for(const h of myHands)if(!h.tour){const s=o.spots.find(s=>s.tid===h.tid);if(s)h.tour={auto:s.auto,max:s.max,pool:s.pool,cur:s.cur}}rebuild(myHands);store.set('maos',myHands)}
 // Raise pequeno, limp e call para ver o flop não tinham nota: calcula de novo só essas.
 for(const s of review.spots)if(s.go==null&&s.alt===undefined)delete s.diff
 review.done=review.spots.filter(s=>s.diff!=null).length}catch{}
const reviewPays=[['auto','Automático pelo tamanho da mesa'],['50/30/20','50/30/20'],['65/35','65/35'],['100','Vencedor leva tudo'],['1/1/1/1/1','Double or Nothing · 5 pagos'],['1/1/1','Double or Nothing · 3 pagos']]
const TIE=.05,kinds=['Fold quando era all-in','All-in largo demais','Fold quando era call','Call largo demais','Raise pequeno errado','Limp errado','Call errado para ver o flop']
const payOf=s=>review.pay==='auto'?s.auto:review.pay,judged=s=>s.diff!=null&&(s.go!=null||s.alt!=null),lossOf=s=>!judged(s)||s.sure===false?0:s.go==null?playGrade(s)?0:playCost(s.diff,s.alt):s.go===s.diff>0||Math.abs(s.diff)<TIE?0:Math.abs(s.diff)
const kindOf=s=>s.go==null?{raise:4,limp:5,call:6}[s.what]:(s.p===s.me?0:2)+(s.go?1:0),phaseFor=s=>phaseOf(s.stacks.length,{paid:parsePay(payOf(s)).length})
const saveReview=()=>{if(review.demo)return;try{localStorage.pokerlab_revisor=JSON.stringify({v:2,seen:review.seen,spots:review.spots,info:review.info,pay:review.pay,limit:review.limit})}catch{}}
function rebuild(hands){const ids=new Set(hands.map(h=>h.id)),skips={},old=review.spots.filter(s=>!ids.has(s.id)),fresh=[];for(const h of hands){const d=decide(h,review.limit);fresh.push(...d.spots);if(d.skip)skips[d.skip]=(skips[d.skip]||0)+1}review.spots=[...old,...fresh];if(review.info)review.info.skips=skips}
const readFile=async f=>decodeHistory(new Uint8Array(await f.arrayBuffer()))
function decodeHistory(b){if(b[0]===255&&b[1]===254)return new TextDecoder('utf-16le').decode(b);try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('windows-1252').decode(b)}}
async function importFiles(files){try{const t=await Promise.all([...files].filter(f=>f.size<5e7).map(readFile));if(t.length)importTexts(t)}catch{review.msg='Não consegui ler um dos arquivos. Confira se ele ainda está na pasta e tente de novo.';paintReview()}}
function importTexts(texts,demo=false){
 const r=readStars(texts,review.limit);review.msg=''
 if(!r.hands){const cash=r.skips['Cash game'];review.msg=cash?'Esse arquivo só tem cash game. O revisor avalia torneios.':/PokerStars/.test(texts.join('').slice(0,5000))?'Não reconheci as mãos. No PokerStars, deixe o histórico em inglês e exporte de novo.':'Não encontrei mãos do PokerStars nesse conteúdo.';return paintReview()}
 const compact=[...new Map(texts.flatMap(parseStars).filter(h=>h.tid).map(h=>compactHand(h,true)).filter(Boolean).map(h=>[h.id,{...h,tour:r.meta[h.tid]}])).values()]
 rp={i:-1,k:0,filter:'all'}
 if(demo){Object.assign(review,{texts,demo,spots:[],info:{hands:r.hands,tours:r.tours,skips:{}},filter:-1,show:15,demoHands:compact});rebuild(compact);return evaluate()}
 // Importações se somam. Mãos já lidas são ignoradas.
 if(review.demo){const old=store.get('revisor',{});Object.assign(review,{demo:false,spots:old.spots||[],info:old.info||null,seen:old.seen||[]})}
 const seen=new Set(review.seen),fresh=r.ids.filter(id=>!seen.has(id)),known=new Set(myHands.map(h=>h.id)),merged=[...myHands,...compact.filter(h=>!known.has(h.id))],had=new Map(review.spots.map(s=>[s.id+'-'+s.k,s]))
 review.seen=[...seen,...fresh];Object.assign(review,{texts:[],info:{hands:review.seen.length,skips:{}},filter:-1,show:15});if(!fresh.length)review.msg='Essas mãos já tinham sido importadas.'
 myHands=merged.sort((a,b)=>b.id.length-a.id.length||(a.id<b.id?1:-1)).slice(0,2000);rebuild(merged)
 // O que já estava calculado não é refeito.
 const lost=fresh.length-fresh.filter(id=>merged.some(h=>h.id===id)).length;if(lost)review.info.skips['Mão incompleta ou outra modalidade']=lost
 review.spots=review.spots.map(s=>{const o=had.get(s.id+'-'+s.k);return o?.diff!=null?o:s});if(r.skips['Cash game'])review.info.skips['Cash game']=r.skips['Cash game']
 if(!store.set('maos',myHands))review.msg='As mãos foram avaliadas, mas não couberam no armazenamento para a análise mão a mão.'
 evaluate(false)
}
function clearHands(){if(!confirm('Apagar todas as mãos importadas e suas avaliações?'))return;Object.assign(review,{spots:[],info:null,seen:[],texts:[],demo:false,done:0});review.run++;myHands=[];delete localStorage.pokerlab_maos;delete localStorage.pokerlab_revisor;show(5)}
async function evaluate(all=true){
 const run=++review.run;if(all)review.spots.forEach(s=>delete s.diff);review.done=review.spots.filter(s=>s.diff!=null).length;paintReview()
 const todo=review.spots.filter(s=>s.diff==null&&phaseSizesOk(s)),size=Math.min(3,Math.max(1,(navigator.hardwareConcurrency||4)-2),todo.length);let next=0
 const pool=worker?Array.from({length:size},()=>makeWorker()):[null]
 await Promise.all(pool.map(async w=>{while(next<todo.length&&run===review.run){const s=todo[next++],go=(job,it=200)=>w?w.solve(job,it):runLocal(job,it),res=await go(jobOf(s)),v=viewOf(res,s.p,s.me);if(run!==review.run)break;s.diff=v.diff[s.hand];s.range=pctOf(v.range);delete s.sure
  if(s.go==null){s.alt=altOf(s,res);if(s.alt!=null&&playGrade(s)<2){const t=[];for(const f of [.6,1.6]){const r=await go(jobOf(s,{scale:f}),80);t.push(playGrade(s,viewOf(r,s.p,s.me).diff[s.hand],altOf(s,r)))}if(run!==review.run)break;s.sure=t.every(g=>g<2)}}
  // Situações que dependem do range de quem entrou: só vira erro se a resposta não muda com ele mais fechado e mais largo.
  if(s.go!=null&&s.bets&&s.go!==s.diff>0){const pct=s.p===s.me||s.lock?null:pctOf(viewOf(res,s.p,s.p).range),t=[];for(const f of [.6,1.6]){t.push(viewOf(await go(jobOf(s,pct?{pct:Math.min(95,pct*f)}:{scale:f}),80),s.p,s.me).diff[s.hand])}if(run!==review.run)break;s.sure=t.every(d=>d>0===s.diff>0)}
  review.done++;paintReview(true)}w?.stop()}))
 if(run===review.run){saveReview();if(page===5&&revTab===1)replayPage2();else paintReview()}
}
// Com prêmios iguais e todos já pagos não há decisão a avaliar.
const phaseSizesOk=s=>{const p=parsePay(payOf(s));return !(p.length>=s.stacks.length&&p.every(x=>x===p[0]))}
function makeWorker(){const w=new Worker(workerURL),wait=[];w.onmessage=m=>wait.shift()(m.data.r);w.postMessage({raw:eqRaw});return {solve:(spot,it)=>new Promise(ok=>{wait.push(ok);w.postMessage({id:0,spot,it})}),stop:()=>w.terminate()}}
let resumed=false
function reviewer(){
 // Cálculo interrompido ou dados de uma versão anterior: retoma uma vez por abertura do app.
 if(!resumed&&!review.run&&review.spots.some(s=>s.diff==null&&phaseSizesOk(s))){resumed=true;setTimeout(()=>evaluate(false))}
 if(revTab)return revTab===1?replayPage():statsPage()
 main.innerHTML=tabs(revTabs,0,'setRev')+`<div class="row wrap"><h1>Revisor de SNG</h1><small>Os arquivos são lidos só neste Mac</small></div><p class="sub">Importe seu histórico do PokerStars e veja quais decisões de push/fold custaram mais.</p>${folderBox()}
 <section id="drop" class="drop"><div class="group wrap" style="justify-content:center"><label class="filebtn primary">Escolher arquivos<input type="file" multiple accept=".txt,text/plain" onchange="importFiles(this.files);this.value=''"></label><button onclick="$('#paste').hidden=!$('#paste').hidden">Colar texto</button><button onclick="importTexts([demoHH],true)">Ver com um exemplo</button>${review.seen.length?'<button onclick="clearHands()">Apagar mãos importadas</button>':''}</div><small>Ou arraste os arquivos .txt para cá.</small><div id="paste" hidden><textarea class="txt" rows="6" aria-label="Histórico de mãos" placeholder="PokerStars Hand #…"></textarea><button onclick="importTexts([$('#paste textarea').value])">Analisar texto</button></div><details><summary>Onde encontro meu histórico?</summary><p>No PokerStars, abra as configurações de histórico de mãos, ative a opção de salvar no computador e escolha inglês como idioma do histórico. A mesma tela mostra a pasta dos arquivos. Só entram as mãos jogadas depois de ativar.</p></details></section>
 <div class="labbar" style="grid-template-columns:2fr 1fr;padding:0"><label><small>Prêmios</small><select onchange="review.pay=this.value;evaluate()">${reviewPays.map(([v,t])=>`<option value="${v}" ${v===review.pay?'selected':''}>${t}</option>`).join('')}</select></label><label><small>Avaliar até</small><select onchange="setLimit(+this.value)">${[10,12,15,20,25].map(v=>`<option value="${v}" ${v===review.limit?'selected':''}>${v} BB efetivos</option>`).join('')}</select></label></div>
 <div id="rev" aria-live="polite"></div>`
 paintFolder();const d=$('#drop');d.ondragover=e=>{e.preventDefault();d.classList.add('over')};d.ondragleave=()=>d.classList.remove('over');d.ondrop=e=>{e.preventDefault();d.classList.remove('over');importFiles(e.dataTransfer.files)}
 paintReview()
}
function setLimit(v){review.limit=v;rebuild(pool());evaluate()}
const money=(x,s)=>s.cur+num(x*s.pool/100)
function paintReview(progress){
 const box=$('#rev');if(!box)return
 if(progress&&review.done<review.spots.length&&$('#revbar')){$('#revbar').style.width=100*review.done/review.spots.length+'%';$('#revcount').textContent=review.done+' de '+review.spots.length;return}
 const msg=review.msg?`<div class="note">${review.msg}</div>`:'';if(!review.info){box.innerHTML=msg;return}
 const ok=review.spots.filter(judged),bad=ok.filter(s=>lossOf(s)).sort((a,b)=>lossOf(b)-lossOf(a)),total=bad.reduce((a,s)=>a+lossOf(s),0),paid=ok.filter(s=>s.pool),currencies=new Set(paid.map(s=>s.cur)),running=review.done<review.spots.filter(phaseSizesOk).length,drillable=bad.filter(s=>!s.bets&&s.go!=null&&(review.filter<0||kindOf(s)===review.filter)).length
 const skips=Object.entries(review.info.skips).sort((a,b)=>b[1]-a[1]),list=bad.filter(s=>review.filter<0||kindOf(s)===review.filter)
 review.list=list
 box.innerHTML=msg+(review.demo?'<div class="note">Exemplo fictício. Importe seus arquivos para ver suas mãos.</div>':'')+(running?`<section><div class="row"><h2>Calculando decisões</h2><small id="revcount">${review.done} de ${review.spots.length}</small></div><div class="bar" style="margin-bottom:0"><i id="revbar" style="width:${100*review.done/review.spots.length}%"></i></div></section>`:`
 <section><div class="stat wrap"><span><b>${review.info.hands}</b>${review.info.hands===1?'mão lida':'mãos lidas'}</span><span><b>${ok.length}</b>decisões avaliadas</span><span><b>${ok.length?num(100*(ok.length-bad.length)/ok.length,0)+'%':'–'}</b>corretas ou limítrofes</span><span><b>${num(total,1)}%</b>EV perdido, em prêmios</span>${paid.length&&currencies.size===1?`<span><b>${paid[0].cur}${num(bad.filter(s=>s.pool).reduce((a,s)=>a+lossOf(s)*s.pool/100,0))}</b>custo estimado</span>`:''}</div>
 ${skips.length?`<details><summary>Mãos fora da avaliação: ${skips.reduce((a,x)=>a+x[1],0)}</summary>${skips.map(([k,v])=>`<div class="kv"><span class="dim">${k}</span><b>${v}</b></div>`).join('')}</details>`:''}${ok.length||review.spots.length?`<div style="margin-top:14px"><button class="primary" onclick="setRev(1)">Ver o range de cada mão</button></div>`:''}</section>
 ${bad.length?`<div class="leaks">${kinds.map((k,i)=>{const x=bad.filter(s=>kindOf(s)===i);return `<button class="${review.filter===i?'on':''}" aria-pressed="${review.filter===i}" ${x.length?'':'disabled'} onclick="review.filter=review.filter===${i}?-1:${i};review.show=15;paintReview()"><span>${k}</span><b>${num(x.reduce((a,s)=>a+lossOf(s),0),1)}%</b><small>${x.length} ${x.length===1?'erro':'erros'}</small></button>`}).join('')}</div>
 <div class="row wrap" style="margin-top:18px"><h2>Do mais caro ao mais barato</h2>${drillable?`<button onclick="trainErrors()">Treinar ${drillable===1?'1 erro':drillable+' erros'}</button>`:''}</div>
 ${list.slice(0,review.show).map((s,i)=>{const names=seatNames(s.stacks.length),a=s.p===s.me?'all-in':'call';return `<div class="err"><span class="mini">${s.cards.map(c=>`<i style="color:${colors['shdc'.indexOf(c[1])]}">${c[0]}${suits['shdc'.indexOf(c[1])]}</i>`).join('')}</span><div><b>${s.go==null?'Você '+didWhat(s):s.go?'Você deu '+a:'Você deu fold'}. Melhor: ${s.go==null?s.diff>0?a:'fold':s.go?'fold':a}.</b><small>${names[s.me]} com ${num(s.stacks[s.me],1)} BB${s.p===s.me?'':', contra all-in de '+names[s.p]} · ${s.stacks.length} restantes · ${phases[phaseFor(s)]}</small><small>${s.go==null?'Range de all-in':'Range correto'}: ${num(s.range,0)}%${s.bets?' (estimado)':''} · Mão #${s.id}${s.date?' · '+s.date:''}</small></div><span class="cost"><b>−${num(lossOf(s))}%</b>${s.pool?`<small>${money(lossOf(s),s)}</small>`:''}</span><span class="group wrap"><button onclick="replayHand('${s.id}',${s.k})">Ver o range</button>${s.bets?'':`<button onclick="reviewInLab(${i})">Abrir no ICM</button>`}${askBtn('list',i)}</span></div>`}).join('')}
 ${list.length>review.show?`<div class="center" style="margin-top:12px"><button onclick="review.show+=15;paintReview()">Mostrar mais</button></div>`:''}`:ok.length?'<p class="center" style="margin-top:18px">Nenhum erro acima de 0,05% do prêmio.</p>':'<p class="center" style="margin-top:18px">Nenhuma decisão de push/fold para avaliar aqui.</p>'}
 <p class="fine">O adversário é tratado como se jogasse o equilíbrio. Quando alguém já entrou no pote, o range dele é estimado pela posição, e só conta como erro o que continua errado com esse range mais fechado e mais largo. Diferenças abaixo de 0,05% do prêmio contam como limítrofes. Raise pequeno, limp e call para ver o flop são comparados com fold e all-in; o valor deles é uma estimativa, então só vira erro o que custa mais de um quarto de blind.</p>`)
}
function reviewInLab(i){const s=review.list[i];spot={...s,pay:payOf(s),h:s.hand};openInLab();spot=null}
let drillQueue=[],fromErrors=false
function trainErrors(){ahead=null;drillQueue=review.list.filter(s=>!s.bets&&s.go!=null).slice(0,30).sort(()=>Math.random()-.5);fromErrors=true;drillTab=0;spot=null;show(3)}

const revTabs=['Importar e erros','Mão a mão','Estatísticas'],pool=()=>review.demo?review.demoHands||[]:myHands
function setRev(i){revTab=i;show(5)}
function replayHand(id,k){const i=pool().findIndex(h=>h.id===id);if(i<0)return alert('Esta mão não está mais guardada.');rp={i,k:k??0,filter:'all',dk:k};setRev(1)}
const won=h=>!h.won.length?0:handState(h,1e9).st[h.me]-h.st[h.me]
const handFilters={all:['Todas',()=>true],played:['Joguei',h=>h.line.some(a=>a[0]===0&&a[1]===h.me&&'cr'.includes(a[2]))],show:['Foram ao showdown',h=>h.shown.length>0],bad:['Com erro',h=>review.spots.some(s=>s.id===h.id&&lossOf(s))],calc:['Com range calculado',h=>review.spots.some(s=>s.id===h.id)],big:['Perdi mais de 5 BB',h=>won(h)<-5*h.bb]}
const noHands=()=>tabs(revTabs,revTab,'setRev')+`<h1>${revTabs[revTab]}</h1><section><p>Importe um histórico para usar esta tela.</p><div class="group" style="margin-top:12px"><button class="primary" onclick="setRev(0)">Importar mãos</button><button onclick="importTexts([demoHH],true);show(5)">Ver com um exemplo</button></div></section>`
function statsPage(){
 const hs=pool();if(!hs.length){main.innerHTML=noHands();return}
 const s=handStats(hs),p=(a,b)=>b?num(100*a/b,0)+'%':'–',row=(k,x)=>`<tr><th>${k}</th><td>${x.n}</td><td>${p(x.vpip,x.n)}</td><td>${p(x.pfr,x.n)}</td><td>${p(x.tb,x.tbo)}</td><td>${p(x.limp,x.n)}</td></tr>`,head='<thead><tr><th></th><th>Mãos</th><th>VPIP</th><th>PFR</th><th>3-bet</th><th>Limp</th></tr></thead>',po=['EP','MP','LJ','HJ','CO','BTN','SB','BB','Sem SB'].filter(k=>s.pos[k]),dp=['Até 10 BB','10 a 20 BB','20 a 40 BB','Mais de 40 BB'].filter(k=>s.depth[k])
 main.innerHTML=tabs(revTabs,2,'setRev')+`<h1>Estatísticas</h1>${review.demo?'<div class="note">Exemplo fictício.</div>':''}<section><div class="stat wrap"><span><b>${s.all.n}</b>mãos com decisão</span><span><b>${p(s.all.vpip,s.all.n)}</b>VPIP</span><span><b>${p(s.all.pfr,s.all.n)}</b>PFR</span><span><b>${p(s.all.tb,s.all.tbo)}</b>3-bet</span><span><b>${p(s.all.limp,s.all.n)}</b>limp</span></div>${s.all.n<300?'<div class="note">Com menos de 300 mãos, estes números ainda variam muito.</div>':''}</section>
 <section><h2>Por posição</h2><div class="tbl"><table>${head}<tbody>${po.map(k=>row(k,s.pos[k])).join('')}</tbody></table></div></section><section><h2>Por stack efetivo</h2><div class="tbl"><table>${head}<tbody>${dp.map(k=>row(k,s.depth[k])).join('')}</tbody></table></div></section><p class="fine">VPIP: mãos em que você colocou fichas por vontade própria. PFR: mãos com raise antes do flop. 3-bet: aumentos quando havia exatamente um raise antes. EP são as primeiras posições.</p>`
}
