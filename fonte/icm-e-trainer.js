const eqRaw=(()=>{const s=atob($('#eqdata').textContent.trim()),b=new Uint8Array(s.length);for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);return new Uint16Array(b.buffer)})()
let localEngine=null,worker=null,workerURL='',jobs=new Map(),jobId=0
const runLocal=(spot,it)=>new Promise(ok=>setTimeout(()=>{localEngine??=createEngine(eqRaw);ok(localEngine.solve(spot,it))},20))
function startWorker(){
 try{
  workerURL=URL.createObjectURL(new Blob([createEngine+';let e;onmessage=m=>{const d=m.data;if(d.raw)e=createEngine(d.raw);else postMessage({id:d.id,r:e.solve(d.spot,d.it)})}'],{type:'text/javascript'}));worker=new Worker(workerURL)
  worker.onmessage=m=>{const j=jobs.get(m.data.id);jobs.delete(m.data.id);j?.ok(m.data.r)}
  worker.onerror=()=>{worker=null;const old=[...jobs.values()];jobs.clear();old.forEach(j=>runLocal(j.spot,j.it).then(j.ok))}
  worker.postMessage({raw:eqRaw})
 }catch{worker=null}
}
const solveSpot=(spot,it)=>worker?new Promise(ok=>{const id=++jobId;jobs.set(id,{ok,spot,it});worker.postMessage({id,spot,it})}):runLocal(spot,it)
startWorker()
const seatNames=n=>n>9?['UTG','UTG+1','UTG+2','MP','LJ','HJ','CO','BTN','SB','BB']:['UTG','UTG+1','UTG+2','LJ','HJ','CO','BTN','SB','BB'].slice(9-n)
const presets=[
 {n:'SNG 9-max · 4 restantes, 3 pagos',stacks:[12,8,15,5],pay:'50/30/20',ante:'bb'},
 {n:'SNG 6-max · 3 restantes, 2 pagos',stacks:[11,7,12],pay:'65/35',ante:'0'},
 {n:'Mesa final · 6 jogadores',stacks:[20,14,9,11,16,10],pay:'35/24/17/11/8/5',ante:'bb'},
 {n:'Mesa final · 9 jogadores',stacks:[20,14,9,11,16,10,8,12,13],pay:'30/20/14/10.5/8/6/4.7/3.7/3.1',ante:'bb'},
 {n:'SNG 18 · 5 restantes, 4 pagos',stacks:[14,8,11,18,6],pay:'40/30/20/10',ante:'0.125'},
 {n:'SNG 45 · 8 restantes, 7 pagos',stacks:[16,9,12,6,20,8,11,14],pay:'31/21/17/12/9/6/4',ante:'0.125'},
 {n:'SNG 180 · mesa final',stacks:[18,10,14,7,22,9,12,16,11],pay:'30/20/11.9/8/6.5/5/3.5/2.6/1.7',ante:'0.125'},
 {n:'Satélite · 5 restantes, 3 vagas',stacks:[14,10,6,12,8],pay:'1/1/1',ante:'bb'},
 {n:'Heads-up · 10 BB',stacks:[10,10],pay:'65/35',ante:'0'}]
const lab={preset:0,stacks:[...presets[0].stacks],pay:presets[0].pay,ante:'bb',mode:'icm',sb:.5,sh:1,view:1,locks:{},res:null,chip:null,seq:0,busy:false,ev:false,edit:false,order:null,focus:0}
const parsePay=s=>s.split(/[\/;\s]+/).map(x=>+x.replace(',','.').replace('%','')).filter(x=>x>0)
const labSpot=mode=>({stacks:[...lab.stacks],sb:lab.sb,ante:lab.ante,payouts:parsePay(lab.pay),mode:mode||lab.mode,locks:lab.locks})
const num=(x,d=2)=>x.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d})
const sign=(x,d=2)=>{const r=num(Math.abs(x),d);return /[1-9]/.test(r)?(x>0?'+':'−')+r:r}
const unit=mode=>mode==='icm'?'% do prêmio':'BB',suffix=mode=>mode==='icm'?'% do prêmio':' BB'
const pctOf=r=>r.reduce((s,x,i)=>s+x*cells[i].n,0)/13.26
const viewOf=(res,p,v)=>{const g=res.games[p],j=g.seats.indexOf(v);return v===p?{range:g.shove,diff:g.push.map(x=>x-g.fold),ev:g.push,fold:g.push.map(()=>g.fold)}:{range:g.call[j],diff:g.callEV[j].map((x,i)=>x-g.callFold[j][i]),ev:g.callEV[j],fold:g.callFold[j],need:g.need[j]}}
const lockKey=()=>lab.sh+'-'+lab.view
async function compute(){
 const id=++lab.seq;lab.busy=true;paintLab()
 const res=await solveSpot(labSpot(),300);if(id!==lab.seq)return
 lab.res=res;lab.busy=false;lab.chip=null;paintLab()
 if(lab.mode==='icm'&&!Object.keys(lab.locks).length){const chip=await solveSpot(labSpot('chip'),200);if(id===lab.seq){lab.chip=chip;paintLab()}}
}
// Mudar o cenário invalida o resultado e os ranges travados.
function changeSpot(f){f();lab.locks={};lab.res=null;lab.chip=null;lab.edit=false;const n=lab.stacks.length;lab.sh=Math.min(lab.sh,n-2);lab.view=Math.min(Math.max(lab.view,lab.sh),n-1);icmLab()}
function loadPreset(i){changeSpot(()=>{const p=presets[i];lab.preset=i;lab.stacks=[...p.stacks];lab.pay=p.pay;lab.ante=p.ante;lab.sb=.5;lab.sh=lab.view=Math.max(0,p.stacks.length-3)})}
function setStack(i,v){v=+String(v).replace(',','.');changeSpot(()=>{lab.preset=-1;if(v>0)lab.stacks[i]=Math.min(100,Math.max(1,Math.round(v*100)/100))})}
function setPlayers(n){changeSpot(()=>{lab.preset=-1;while(lab.stacks.length>n)lab.stacks.shift();while(lab.stacks.length<n)lab.stacks.unshift(12)})}
function setPay(v){const p=parsePay(v);changeSpot(()=>{if(p.length){lab.pay=p.map(x=>String(x)).join('/');lab.preset=-1}})}
function pickSeat(i){const last=lab.stacks.length-1;if(i<lab.sh)lab.sh=i;lab.view=i;if(lab.sh>=last)lab.sh=last-1;lab.edit=false;paintLab()}
function pickShover(i){lab.sh=lab.view=i;lab.edit=false;paintLab()}
function icmLab(){
 const n=lab.stacks.length,names=seatNames(n)
 main.innerHTML=`<div class="row wrap"><h1>Laboratório ICM</h1><small id="quality"></small></div><p class="sub">Push/fold calculado no seu computador. Mude stacks, prêmios ou o range de um adversário e veja o equilíbrio mudar.</p>
 <section class="labbar"><label><small>Cenário</small><select onchange="this.value>=0&&loadPreset(+this.value)">${lab.preset<0?'<option value="-1">Personalizado</option>':''}${presets.map((p,i)=>`<option value="${i}" ${i===lab.preset?'selected':''}>${p.n}</option>`).join('')}</select></label>
 <label><small>Jogadores</small><select onchange="setPlayers(+this.value)">${[2,3,4,5,6,7,8,9,10].map(k=>`<option ${k===n?'selected':''}>${k}</option>`).join('')}</select></label>
 <label><small>Ante</small><select onchange="changeSpot(()=>{lab.ante=this.value;lab.preset=-1})">${[['0','Sem ante'],['bb','BB ante'],['0.125','0,125 por jogador'],...(['0','bb','0.125'].includes(lab.ante)?[]:[[lab.ante,num(+lab.ante,3)+' por jogador']])].map(([v,t])=>`<option value="${v}" ${v===lab.ante?'selected':''}>${t}</option>`).join('')}</select></label>
 <label><small>Prêmios (1º/2º/3º…)</small><input class="txt" value="${lab.pay}" onchange="setPay(this.value)"></label></section>
 <div class="oval ${n>6?'full':''}">${lab.stacks.map((s,i)=>{const a=Math.PI/2+2*Math.PI*(i+1)/n;return `<div class="seat" data-seat="${i}" role="button" tabindex="0" style="left:${50+43*Math.cos(a)}%;top:${50+41*Math.sin(a)}%" onclick="if(event.target.tagName!=='INPUT')pickSeat(${i})" onkeydown="if(event.key==='Enter'&&event.target===this)pickSeat(${i})"><b>${names[i]}</b><span class="st"><input class="txt" inputmode="decimal" aria-label="Stack de ${names[i]}" value="${String(s).replace('.',',')}" onchange="setStack(${i},this.value)"><small>BB</small></span><span class="act"></span></div>`}).join('')}<div class="mid"></div></div>
 <div class="row wrap"><div class="group wrap"><small>Primeiro all-in</small><span id="shovers" class="group wrap" style="gap:4px"></span></div><div class="group" style="gap:4px"><button data-m="icm" onclick="lab.mode='icm';lab.locks={};compute()">ICM</button><button data-m="chip" onclick="lab.mode='chip';lab.locks={};compute()">ChipEV</button></div></div>
 <div class="studio" style="margin-top:14px"><div><div class="matrix" id="grid">${cells.map((c,i)=>`<button data-i="${i}" onfocus="lab.focus=${i};labHand()" onclick="if(!event.detail&&lab.edit)toggleHand(${i})">${c.name}</button>`).join('')}</div><div class="row wrap bottom"><small id="hint"></small><button onclick="lab.res&&!lab.busy&&saveLabRange()">Salvar na biblioteca</button><button id="evbtn" onclick="lab.ev=!lab.ev;paintLab()">Ver EV em cada mão</button></div></div>
 <aside class="labside"><div id="summary"></div><div class="brush" id="editor"></div><div id="inspect"></div></aside></div>`
 const g=$('#grid');let on=false,to=0
 g.onpointerdown=e=>{const i=e.target.closest('[data-i]')?.dataset.i;if(i==null||e.button)return;lab.focus=+i;labHand();if(!lab.edit||!lab.res||lab.busy)return;e.preventDefault();g.setPointerCapture(e.pointerId);on=true;to=currentRange()[i]>.5?0:1;setHand(+i,to)}
 g.onpointermove=e=>{const i=document.elementFromPoint(e.clientX,e.clientY)?.closest('#grid [data-i]')?.dataset.i;if(i==null)return;if(on)setHand(+i,to);else if(+i!==lab.focus){lab.focus=+i;labHand()}}
 g.onlostpointercapture=()=>{if(on){on=false;compute()}}
 lab.res?paintLab():compute()
}
const currentRange=()=>lab.locks[lockKey()]||viewOf(lab.res,lab.sh,lab.view).range
function setHand(i,v){const r=[...currentRange()];if(r[i]===v)return;r[i]=v;lab.locks[lockKey()]=r;paintLab()}
function toggleHand(i){setHand(i,currentRange()[i]>.5?0:1);compute()}
function startEdit(){const v=viewOf(lab.res,lab.sh,lab.view);lab.edit=!lab.edit;if(lab.edit)lab.ev=false;lab.order=v.diff.map((d,i)=>[d,i]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);paintLab()}
function topRange(p){let left=p*13.26;const r=new Array(169).fill(0);for(const i of lab.order){r[i]=Math.min(1,left/cells[i].n);left-=r[i]*cells[i].n;if(left<=1e-9)break}lab.locks[lockKey()]=r;paintLab()}
function unlock(){delete lab.locks[lockKey()];lab.edit=false;compute()}
function paintLab(){
 if(!$('#grid'))return
 const names=seatNames(lab.stacks.length),n=names.length,r=lab.res
 document.querySelectorAll('[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===lab.mode))
 $('#shovers').innerHTML=names.slice(0,-1).map((x,i)=>`<button class="${i===lab.sh?'on':''}" onclick="pickShover(${i})">${x}${r?' '+num(pctOf(r.games[i].shove),0)+'%':''}</button>`).join('')
 document.querySelectorAll('.seat').forEach((el,i)=>{el.className='seat '+(i<lab.sh?'out':i===lab.sh?'push':'may')+(i===lab.view?' view':'')
  const k=lab.locks[lab.sh+'-'+i];el.querySelector('.act').innerHTML=i<lab.sh?'<span class="dim">fold</span>':!r?'…':(k?'<span class="lockdot" title="Range travado">● </span>':'')+(i===lab.sh?'All-in ':'Call ')+num(pctOf(k||viewOf(r,lab.sh,i).range),1)+'%'})
 $('.mid').innerHTML=r?`<small>${lab.mode==='icm'?'Valor do stack':'Stack'} · ${names[lab.view]}</small><b>${num(r.start[lab.view])}${suffix(lab.mode)}</b><small>${names[lab.sh]} é o primeiro a dar all-in</small>`:'<b>Calculando…</b>'
 $('#grid').classList.toggle('busy',lab.busy);$('#grid').classList.toggle('ev',lab.ev);$('#evbtn').textContent=lab.ev?'Ver frequências':'Ver EV em cada mão'
 $('#quality').textContent=lab.busy?'Recalculando…':r?'Erro máximo do equilíbrio: '+(r.gain<.001?'menos de 0,001':num(r.gain,3))+suffix(lab.mode):''
 if(!r)return
 const v=viewOf(r,lab.sh,lab.view),range=currentRange(),push=lab.sh===lab.view,hue=push?'#bf525d':'#23866b',lim=lab.mode==='icm'?1.5:1
 ;[...$('#grid').children].forEach((b,i)=>{const d=v.diff[i],f=range[i]*100
  b.style.background=lab.ev?`color-mix(in srgb,${d>0?'#1f9d78':'#c04a58'} ${Math.round(22+78*Math.min(1,Math.abs(d)/lim))}%,#20262e)`:`linear-gradient(90deg,${hue} ${f}%,#253d58 ${f}%)`
  b.innerHTML=cells[i].name+(lab.ev?'<small>'+sign(d,Math.abs(d)<1?2:1)+'</small>':'');b.setAttribute('aria-label',cells[i].name+': '+num(f,0)+'%, diferença de EV '+sign(d)+suffix(lab.mode))})
 const p=pctOf(range),cmp=lab.chip&&pctOf(viewOf(lab.chip,lab.sh,lab.view).range),deep=Math.min(lab.stacks[lab.sh],Math.max(...lab.stacks.slice(lab.sh+1)))
 $('#summary').innerHTML=`<div class="row"><h2>${names[lab.view]} · ${push?'all-in':'call vs '+names[lab.sh]}</h2><b class="green" style="font-size:18px">${num(p,1)}%</b></div><small>${num(p*13.26,0)} de 1.326 combos</small>${cmp!=null&&cmp!==false?`<div class="kv"><span class="dim">Sem ICM (ChipEV)</span><b>${num(cmp,1)}%</b></div>`:''}${v.need!=null&&isFinite(v.need)?`<div class="kv"><span class="dim">Equity mínima para call</span><b>${num(v.need,1)}%</b></div>`:''}${deep>15?'<div class="note">Com mais de 15 BB efetivos, abrir com raise menor costuma ser melhor. Este modelo só compara all-in e fold.</div>':''}`
 const locked=!!lab.locks[lockKey()]
 // Não redesenhar durante o arraste do slider, para não perder o foco.
 if(document.activeElement?.id!=='width'||!lab.edit)$('#editor').innerHTML=lab.edit?`<b>Range de ${names[lab.view]}</b><input id="width" type="range" min="0" max="100" step="1" value="${Math.round(p)}" aria-label="Tamanho do range" oninput="topRange(+this.value)" onchange="this.blur();compute()"><small>Arraste o controle ou pinte as mãos. Os outros jogadores se ajustam.</small><div class="tools" style="margin-bottom:0"><button onclick="startEdit()">Concluir</button><button onclick="unlock()">Voltar ao Nash</button></div>`:`<div class="group wrap"><button onclick="startEdit()" ${lab.busy?'disabled':''}>Editar este range</button>${locked?'<button onclick="unlock()">Voltar ao Nash</button>':''}</div>${locked?'<small style="display:block;margin-top:8px"><span class="lockdot">●</span> Range travado por você</small>':''}`
 $('#hint').textContent=lab.edit?'Clique ou arraste para incluir e tirar mãos.':lab.ev?'Diferença entre '+(push?'all-in':'call')+' e fold, em '+unit(lab.mode)+'.':'Passe o mouse ou toque em uma mão para ver o EV.'
 labHand()
}
function labHand(){
 if(!lab.res||!$('#inspect'))return
 const v=viewOf(lab.res,lab.sh,lab.view),i=lab.focus,d=v.diff[i],a=lab.sh===lab.view?'All-in':'Call',u=suffix(lab.mode),tie=Math.abs(d)<.005
 $('#inspect').innerHTML=`<div class="row"><strong>${cells[i].name}</strong><small>${cells[i].n} combos · ${num(currentRange()[i]*100,0)}%</small></div><div class="verdict ${d>0&&!tie?'green':''}">${tie?'Indiferente':d>0?a:'Fold'}</div><div class="kv"><span class="dim">EV ${a.toLowerCase()}</span><b>${num(v.ev[i])}</b></div><div class="kv"><span class="dim">EV fold</span><b>${num(v.fold[i])}</b></div><div class="kv"><span class="dim">Diferença</span><b>${sign(d)}${u}</b></div>`
}
// Trainer: mão e resposta saem do mesmo motor do laboratório.
let ahead=null,drillTab=0,spot=null,drillSeq=0,answered=null,stats={n:0,ok:0,loss:0}
try{stats=JSON.parse(localStorage.pokerlab_pushfold)||stats}catch{}
const formats=[{n:'SNG 9-max · 50/30/20',max:9,paid:3,pay:'50/30/20'},{n:'SNG 6-max · 65/35',max:6,paid:2,pay:'65/35'},{n:'3-max · vencedor leva tudo',max:3,paid:1,pay:'100'},{n:'SNG 18 · mesa final',max:9,paid:4,pay:'40/30/20/10'},{n:'SNG 27 · mesa final',max:9,paid:5,pay:'37/27/18/10/8'},{n:'SNG 45 · mesa final',max:9,paid:7,pay:'31/21/17/12/9/6/4'},{n:'SNG 180 · mesa final',max:9,paid:9,pay:'30/20/11.9/8/6.5/5/3.5/2.6/1.7'},{n:'Outro (você define os prêmios)',max:9,paid:3,pay:'50/30/20',custom:true}]
const phases=['Todas as fases','Antes da bolha','Bolha','No dinheiro'],setup={f:0,phase:0,ante:'0',mode:'adapt'}
try{Object.assign(setup,JSON.parse(localStorage.pokerlab_treino||'{}'))}catch{}
function applyCustom(v){const f=formats.at(-1),p=parsePay(v??setup.custom??'50/30/20').slice(0,9);if(p.length){f.pay=p.join('/');f.paid=p.length;setup.custom=f.pay}}
applyCustom();if(!formats[setup.f])setup.f=0
const phaseOf=(n,f)=>n>f.paid+1?1:n===f.paid+1?2:3
const phaseSizes=(f,ph)=>Array.from({length:f.max-1},(_,i)=>i+2).filter(n=>!ph||phaseOf(n,f)===ph)
function setDrill(k,v){if(k==='custom')applyCustom(v);ahead=null;drillQueue=[];fromErrors=false;setup[k]=v;if(!phaseSizes(formats[setup.f],setup.phase).length)setup.phase=0;try{localStorage.pokerlab_treino=JSON.stringify(setup)}catch{}newDrill()}
const drillBar=()=>`<section class="labbar" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))"><label><small>Modo</small><select onchange="setDrill('mode',this.value)"><option value="adapt" ${setup.mode==='adapt'?'selected':''}>Adaptativo</option><option value="free" ${setup.mode==='free'?'selected':''}>Livre</option></select></label><label><small>Formato</small><select onchange="setDrill('f',+this.value)">${formats.map((f,i)=>`<option value="${i}" ${i===setup.f?'selected':''}>${f.n}</option>`).join('')}</select></label>${formats[setup.f].custom?`<label><small>Prêmios (1º/2º/3º…)</small><input class="txt" value="${formats[setup.f].pay}" onchange="setDrill('custom',this.value)"></label>`:''}<label><small>Fase</small><select onchange="setDrill('phase',+this.value)">${phases.map((t,i)=>phaseSizes(formats[setup.f],i).length?`<option value="${i}" ${i===setup.phase?'selected':''}>${t}</option>`:'').join('')}</select></label><label><small>Ante</small><select onchange="setDrill('ante',this.value)">${[['0','Sem ante'],['0.125','0,125 por jogador'],['bb','BB ante']].map(([v,t])=>`<option value="${v}" ${v===setup.ante?'selected':''}>${t}</option>`).join('')}</select></label></section>`
const skillKeys=()=>{const f=formats[setup.f];return [1,2,3].filter(ph=>(!setup.phase||setup.phase===ph)&&phaseSizes(f,ph).length).flatMap(ph=>[ph+'p',ph+'c'])}
const realLoss=()=>{const o={};if(!review.demo)for(const s of review.spots)if(s.diff!=null){const x=o[skillOf(phaseFor(s),s.p===s.me)]??={n:0,loss:0};x.n++;x.loss+=s.go==null?0:lossOf(s)}return o}
function skillPanel(){
 const keys=skillKeys(),real=realLoss(),w=skillWeights(stats,keys,real),reps=(stats.reps||[]).length
 return `<section><div class="row wrap"><h2>Seu plano de treino</h2><small>${reps?reps+(reps===1?' erro':' erros')+' para rever':'Nenhum erro para rever'}</small></div><div class="skills"><small>Situação</small><small>Nível</small><small>Acertos</small><small>${setup.mode==='adapt'?'Próximas mãos':'EV perdido por mão'}</small>${keys.map((k,i)=>{const d=stats.cat?.[k],l=d?.lvl||2;return `<span>${skillName(k)}</span><span class="lvl" role="img" aria-label="Nível ${l} de 5">${[1,2,3,4,5].map(x=>`<i class="${x<=l?'on':''}"></i>`).join('')}</span><span>${d?.n?num(100*d.ok/d.n,0)+'% <small>em '+d.n+'</small>':'<small>sem mãos</small>'}</span>${setup.mode==='adapt'?`<span class="share"><i style="width:${Math.round(w[i]*100)}%"></i><b>${num(w[i]*100,0)}%</b></span>`:`<span>${num(skillLoss(stats,k,real))}%</span>`}`}).join('')}</div></section>`
}
const pickOne=a=>a[Math.floor(Math.random()*a.length)]
const trainerTabs=()=>`<div class="group wrap" style="gap:4px;margin-bottom:14px">${[[0,'Push/fold ICM'],[2,'Pré-flop'],[3,'Pós-flop'],[1,'Matemática']].map(([i,t])=>`<button class="${i===drillTab?'on':''}" ${i===drillTab?'aria-current="true"':''} onclick="drillTab=${i};show(3)">${t}</button>`).join('')}</div>`
function trainerHub(){if(drillTab===2)return drawPre();if(drillTab===3)return oh?drawPost():newPost();if(drillTab){mq?drawMath():(drawMath(),newMath())}else spot?drawDrill():newDrill()}
async function newDrill(){
 const id=++drillSeq,err=drillQueue.shift();spot=null;answered=null;if(!err)fromErrors=false
 main.innerHTML=trainerTabs()+'<h1>Trainer de SNG</h1><p class="sub">Preparando uma mão…</p>'+drillBar()
 const job=err?solveEntry(err):ahead||buildDrill();ahead=null
 const s=await job;if(id!==drillSeq)return
 spot=s;if(page===3&&!drillTab)drawDrill()
}
// Refaz o cálculo de uma decisão guardada: erro do Revisor ou repetição do Trainer.
async function solveEntry(e){
 const pay=e.pay||payOf(e),s={stacks:e.stacks,ante:e.ante,sb:e.sb,payouts:parsePay(pay),mode:'icm',from:e.p},[res,chip]=await Promise.all([solveSpot(s,200),solveSpot({...s,mode:'chip'},150)]),v=viewOf(res,e.p,e.me)
 return {stacks:e.stacks,ante:e.ante,sb:e.sb,pay,phase:phaseOf(e.stacks.length,{paid:parsePay(pay).length}),res,p:e.p,me:e.me,h:e.hand,cards:e.cards,diff:v.diff[e.hand],chip:viewOf(chip,e.p,e.me).diff[e.hand],v,rep:e.rep}
}
async function buildDrill(){
 const f=formats[setup.f],{ante,phase}=setup,adapt=setup.mode==='adapt',keys=skillKeys(),pay=f.pay
 const due=adapt&&dueRepeat({...stats,reps:(stats.reps||[]).filter(r=>r.pay===pay&&(!phase||phaseOf(r.stacks.length,f)===phase))});if(due)return solveEntry(due)
 for(let go=0;;go++){
  const k=adapt?pickSkill(stats,keys,realLoss()):pickOne(keys),n=pickOne(phaseSizes(f,+k[0])),push=k[1]==='p'
  // Reparte as fichas da mesa: média de 6 a 13 BB, mínimo de 2,5 BB por jogador.
  const avg=6+Math.random()*7,w=Array.from({length:n},()=>.25+Math.random()),sum=w.reduce((a,b)=>a+b,0),stacks=w.map(x=>Math.max(2.5,Math.round(2*x/sum*avg*n)/2))
  const p=Math.floor(Math.random()*(n-1)),me=push?p:p+1+Math.floor(Math.random()*(n-1-p)),s={stacks,ante,payouts:parsePay(pay),mode:'icm',from:p}
  const res=await solveSpot(s,200),v=viewOf(res,p,me),lvl=adapt?stats.cat?.[k]?.lvl||2:3
  const h=pickHand(v.diff,cells.map(c=>c.n),lvl)??(go>5?v.diff.map((d,i)=>[Math.abs(d),i]).sort((a,b)=>b[0]-a[0])[0][1]:null);if(h==null)continue
  const chip=await solveSpot({...s,mode:'chip'},150),c=cells[h],s1=Math.floor(Math.random()*4),s2=c.s?s1:(s1+1+Math.floor(Math.random()*3))%4
  return {stacks,pay,ante,phase:+k[0],res,p,me,h,cards:[ranks[c.l]+'shdc'[s1],ranks[c.h]+'shdc'[s2]],diff:v.diff[h],chip:viewOf(chip,p,me).diff[h],v}
 }
}
function drawDrill(){
 const {stacks,pay,p,me,cards:cs,res}=spot,names=seatNames(stacks.length),push=p===me
 main.innerHTML=trainerTabs()+`<div class="row wrap"><div><h1>Trainer de SNG</h1><p class="sub">${stacks.length} restantes · ${phases[spot.phase]}${fromErrors?' · Dos seus erros, '+(drillQueue.length?drillQueue.length+' na fila':'última da fila'):''}</p></div><div class="stat"><span><b>${stats.n}</b>mãos</span><span><b>${stats.n?num(100*stats.ok/stats.n,0):0}%</b>acertos</span><span><b>${num(stats.loss,1)}%</b>EV perdido</span></div></div>${fromErrors?`<section class="row wrap" style="padding:11px 16px"><small>Prêmios ${pay} · ${spot.ante==='bb'?'BB ante':+spot.ante?'ante de '+num(+spot.ante,2)+' BB por jogador':'sem ante'}</small><button onclick="drillQueue=[];newDrill()">Voltar ao treino normal</button></section>`:drillBar()}
 <div class="oval ${stacks.length>6?'full':''}">${stacks.map((s,i)=>{const a=Math.PI/2+2*Math.PI*(i-me)/stacks.length;return `<div class="seat ${i===me?'view':''} ${i===p&&!push?'push':''} ${i<p||i>p&&i<me?'out':''}" style="cursor:default;left:${50+43*Math.cos(a)}%;top:${50+41*Math.sin(a)}%"><b>${names[i]}${i===me?' · você':''}</b><span class="st">${num(s,1)} BB</span><span class="act dim">${i===me?'decide':i<p?'fold':i===p?'<b style="color:#ff8b98">all-in</b>':i<me?'fold':'ainda joga'}</span></div>`}).join('')}<div class="mid mine"><b>Suas cartas</b>${cards(cs)}</div></div>
 <p class="center">${push?'Todos deram fold até você. All-in ou fold?':names[p]+' deu all-in com '+num(pctOf(res.games[p].shove),1)+'% das mãos. Você paga?'}</p>
 <div class="actions tools"><button onclick="answerDrill(false)" ${answered!=null?'disabled':''}>Fold</button><button class="primary" onclick="answerDrill(true)" ${answered!=null?'disabled':''}>${push?'All-in':'Call'}</button></div>${answered==null&&!spot.hint?'<div class="center"><button onclick="showHint()">Me ajude a pensar</button></div>':''}<div id="hintbox">${answered==null&&spot.hint?hintBox():''}</div><div id="result" aria-live="polite"></div>${skillPanel()}`
 if(answered!=null)drillFeedback()
}
function answerDrill(go){if(answered!=null)return;answered=go;const loss=go===spot.diff>0||Math.abs(spot.diff)<.005?0:Math.abs(spot.diff);stats.n++;stats.loss+=loss;if(!loss)stats.ok++;const b=(stats.by??={})[spot.phase]??={n:0,ok:0,loss:0};b.n++;b.loss+=loss;if(!loss)b.ok++;const k=skillOf(spot.phase,spot.p===spot.me),was=skillData(stats,k).lvl;gradeSkill(stats,k,loss,spot.rep!=null,go);logDay(!loss,loss);gradeRepeat(stats,spot,loss);spot.level=[was,stats.cat[k].lvl];try{localStorage.pokerlab_pushfold=JSON.stringify(stats)}catch{}ahead=drillQueue.length?null:buildDrill();drawDrill()}
function drillFeedback(){
 const {diff,chip,p,me,h,v,rep,level:[was,now]}=spot,skill=skillName(skillOf(spot.phase,p===me)),a=p===me?'all-in':'call',ok=answered===diff>0,best=diff>0?a:'fold'
 $('#result').innerHTML=`<section><h2 class="${ok?'green':''}">${ok?'Boa decisão!':'O melhor era '+best+'.'}</h2><p style="margin-top:6px"><b style="color:white">${cells[h].name}</b>: ${a} vale ${sign(diff)}% do prêmio em relação ao fold. O range correto aqui é ${num(pctOf(v.range),1)}%.${ok?'':' O erro custou '+num(Math.abs(diff))+'% do prêmio.'}</p>${chip>0!==diff>0?`<div class="note">O ICM muda esta decisão: só pelas fichas, ${chip>0?a:'fold'} seria melhor (${sign(chip)} BB para ${a}).</div>`:''}${now!==was?`<p style="margin-top:10px"><b class="${now>was?'green':''}">${skill}: ${now>was?'subiu':'voltou'} para o nível ${now}.</b></p>`:''}${rep!=null?`<p style="margin-top:10px">Você já tinha errado esta mão antes. ${!ok?'Ela volta depois de 4 mãos.':stats.reps.some(r=>r.rep===rep)?'Ela aparece mais uma vez depois de 12 mãos.':'Ela saiu da sua lista de erros.'}</p>`:!ok?'<p style="margin-top:10px">Esta mão volta depois de outras 4.</p>':''}<div class="tools" style="margin-bottom:0"><button class="primary" onclick="newDrill()">Próxima mão →</button><button onclick="openInLab()">Abrir no laboratório</button>${askBtn('drill')}</div></section>${mathBox()}`
 $('#result').scrollIntoView({block:'nearest'})
}
function openInLab(){Object.assign(lab,{preset:-1,stacks:[...spot.stacks],pay:spot.pay,ante:spot.ante,sb:spot.sb||.5,mode:'icm',sh:spot.p,view:spot.me,locks:{},res:null,chip:null,edit:false,focus:spot.h});show(1)}
