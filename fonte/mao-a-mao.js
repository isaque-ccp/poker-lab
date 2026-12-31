// Mão a mão: lista do torneio, range certo em cada decisão pré-flop e a mesa para rever a mão.
const topRangeOf=p=>calc.topPct(Math.max(1,Math.min(100,p)),strongOrder())
// o.pct troca o range estimado do adversário; o.scale estreita ou alarga todos os ranges de quem entrou.
function jobOf(s,o={}){
 const job={stacks:s.stacks,ante:s.ante,sb:s.sb,payouts:parsePay(payOf(s)),mode:'icm',from:s.p,p:s.p},f=o.scale||1,over=s.bets&&s.p===s.me
 if(s.bets){Object.assign(job,{bets:s.bets,who:s.who,heir:s.heir,prior:Object.fromEntries(Object.entries(s.prior).map(([i,p])=>[i,topRangeOf(over&&o.pct?o.pct:p*f)]))})}
 const lock=s.p===s.me?0:o.pct||s.lock*f;if(lock)job.locks={[s.p+'-'+s.p]:topRangeOf(lock)}
 if(s.go==null){const p=playPct(s);if(p)job.play={what:s.what,to:s.to,range:topRangeOf(p*f),cal:CAL}}
 return job
}
// Raise pequeno, limp e call para ver o flop: o range com que os outros imaginam você. Abrir e entrar de limp usam a mesma estimativa por posição dos adversários.
// Contra um raise, vale a frequência das tabelas do app: 3-bet na de 35 BB, a mais curta que tem 3-bet pequeno, e call na de 25 BB.
const CAL=JSON.parse($('#caldata').textContent)
function playPct(s){
 const n=s.stacks.length,own=s.prior?.[s.me];if(!s.bets||Math.max(...s.bets)<=1.001)return openPct(s.me,n,s.what==='raise'?'r':'l')
 if(own)return s.what==='call'?own:0
 const off=9-n,g=k=>PRE[k].resp[Math.max(0,s.heir[0]+off)+'-'+Math.max(1,s.me+off)],sum=(t,acts)=>t?Math.max(3,acts.reduce((a,x)=>a+(t.acts.includes(x)?pctOf(t.s[t.acts.indexOf(x)]):0),0)):0
 return s.what==='call'?sum(g(25),['call']):sum(g(35),['3bet','allin'])
}
// Custo da entrada contra a melhor entre fold e all-in. Nota com as mesmas faixas do pré-flop (gradeOf), trocando 1 BB pela fatia média do prêmio que ele vale.
const playCost=(diff,alt)=>Math.max(0,diff)-alt,playGrade=(s,diff=s.diff,alt=s.alt)=>{const c=playCost(diff,alt);return c<TIE?2:gradeOf(0,c,100/s.stacks.reduce((a,b)=>a+b,0))}
const altOf=(s,r)=>r.play?r.play[s.hand]-r.games[s.p].fold:null
const didWhat=s=>({fold:'deu fold',call:s.go?'pagou o all-in':'pagou para ver o flop',limp:'entrou de limp',raise:'aumentou para '+num(s.to,1)+' BB',allin:'foi all-in'}[s.what])
const solved=new Map()
function solveView(s,pct){const key=[s.id,s.k,payOf(s),pct||''].join('|');if(!solved.has(key)){if(solved.size>150)solved.delete(solved.keys().next().value);solved.set(key,null);solveSpot(jobOf(s,{pct}),200).then(r=>{solved.set(key,r);paintAnswer()})}return solved.get(key)}
const verdictOf=s=>s.diff==null?'':s.go==null?s.alt!=null?s.sure===false?'warn':['bad','warn','ok'][playGrade(s)]:(s.diff<-TIE&&s.sure!==false?'warn':'info'):lossOf(s)?'bad':s.sure===false&&s.go!==s.diff>0&&Math.abs(s.diff)>=TIE?'warn':'ok'
const preMarks=new Map(),preMark=id=>{if(!preMarks.has(id)){const h=pool().find(x=>x.id===id),p=h&&/acima/.test(decide(h,review.limit).skip)&&preReview(h);preMarks.set(id,p?.q?['bad','warn','ok'][p.grade]:'')}return preMarks.get(id)}
const handMark=id=>{const v=review.spots.filter(s=>s.id===id).map(verdictOf);if(!v.length)return preMark(id);return ['bad','warn','ok','info'].find(x=>v.includes(x))||''}
const markText={bad:'com erro',warn:'atenção',ok:'certa',info:'range disponível','':'sem cálculo'}
const seatsOf=h=>h.dead?h.st.map((_,i)=>i===h.st.length-1?'BB':'P'+(i+1)):seatNames(h.st.length)
function ordered(all){const last=new Map(),cmp=(a,b)=>a.length-b.length||(a<b?-1:a>b?1:0);for(const h of all){const x=last.get(h.tid);if(!x||cmp(x,h.id)<0)last.set(h.tid,h.id)}return all.map((h,i)=>i).sort((x,y)=>{const a=all[x],b=all[y];return a.tid===b.tid?cmp(a.id,b.id):cmp(last.get(b.tid),last.get(a.tid))})}
function goHand(i){Object.assign(rp,{i,k:0,dk:null,seat:null,pct:0,focus:null});replayPage2()}
function goDecision(k){Object.assign(rp,{dk:k,k,seat:null,pct:0,focus:null});replayPage2()}
function replayPage(){
 const all=pool();if(!all.length){main.innerHTML=noHands();return}
 const list=ordered(all).filter(i=>handFilters[rp.filter][1](all[i]));if(!list.includes(rp.i))rp={i:list[0]??0,k:0,filter:rp.filter}
 const h=all[rp.i],n=h.st.length,names=seatsOf(h),pos=list.indexOf(rp.i),spots=review.spots.filter(s=>s.id===h.id)
 if(rp.dk==null||!spots.some(s=>s.k===rp.dk)){rp.dk=(spots.find(s=>lossOf(s))||spots.at(-1))?.k??null;rp.seat=null;if(!rp.k&&rp.dk!=null)rp.k=rp.dk}
 const s=handState(h,rp.k),end=h.line.length+1,f=x=>num(x/h.bb,1),verb={f:'desiste',x:'passa',c:'paga',b:'aposta',r:'aumenta para'},say=a=>`${a[1]===h.me?'Você':names[a[1]]} ${verb[a[2]]}${'cbr'.includes(a[2])?' '+f(a[3])+' BB':''}${a[4]?' (all-in)':''}`
 let tid=null
 main.innerHTML=tabs(revTabs,1,'setRev')+`<div class="row wrap"><h1>Mão a mão</h1><label class="group"><small>Mostrar</small><select onchange="rp={i:-1,k:0,filter:this.value};replayPage2()">${Object.entries(handFilters).map(([k,[t]])=>`<option value="${k}" ${k===rp.filter?'selected':''}>${t}</option>`).join('')}</select></label></div>${review.demo?'<div class="note">Exemplo fictício.</div>':''}
 ${list.length?`<div class="hands2"><div class="handlist" id="handlist">${list.map((i,k)=>{const x=all[i],m=handMark(x.id),w=won(x)/x.bb,hd=x.tid!==tid?`<small>Torneio ${esc(x.tid||'')}${x.date?' · '+x.date:''}</small>`:'';tid=x.tid;return hd+`<button class="${i===rp.i?'on':''}" ${i===rp.i?'aria-current="true"':''} title="${markText[m]}" onclick="goHand(${i})"><i class="dot ${m}" aria-label="${markText[m]}"></i>${minis(x.c)}<span>${seatsOf(x)[x.me]}<small>${num(x.st[x.me]/x.bb,0)} BB</small></span><b class="${w>0?'green':w<0?'neg':'dim'}">${Math.abs(w)<.05?'0':sign(w,1)}</b></button>`}).join('')}</div>
 <div class="handmain"><div class="row handnav"><button ${pos<=0?'disabled':''} onclick="goHand(${list[pos-1]})">← Mão</button><small>${pos+1} de ${list.length} · #${h.id} · blinds ${h.sb}/${h.bb}</small><button ${pos>=list.length-1?'disabled':''} onclick="goHand(${list[pos+1]})">Mão →</button></div>
 <div id="answer"></div>
 <div class="oval full">${h.st.map((_,i)=>{const a=Math.PI/2+2*Math.PI*(i-h.me)/n,sh=rp.k>=end&&h.shown.find(x=>x[0]===i),turn=s.last?.[1]===i&&rp.k<end;return `<div class="seat ${turn?'view':''} ${s.out[i]?'out':''}" style="cursor:default;left:${50+43*Math.cos(a)}%;top:${50+41*Math.sin(a)}%"><b>${names[i]}${i===h.me?' · você':''}</b><span class="st">${f(s.st[i])} BB</span>${i===h.me?minis(h.c):sh?minis(sh[1]):''}<span class="act dim">${s.bet[i]?'na mesa: '+f(s.bet[i]):s.out[i]?'fold':'&nbsp;'}</span></div>`}).join('')}<div class="mid"><small>Pote ${f(s.pot+s.bet.reduce((a,b)=>a+b,0))} BB</small>${s.board.length?cards(s.board):''}<b style="font-size:14px">${rp.k===0?'Blinds postos':rp.k>=end?!h.won.length?'O histórico não traz o resultado':h.won.map(w=>(w[0]===h.me?'Você leva ':names[w[0]]+' leva ')+f(w[1])+' BB').join(' · '):say(s.last)}</b></div></div>
 <div class="row" style="justify-content:center;gap:8px"><button aria-label="Início da mão" onclick="stepTo(0)">⏮</button><button ${rp.k?'':'disabled'} onclick="stepTo(rp.k-1)">Voltar</button><button class="primary" ${rp.k>=end?'disabled':''} onclick="stepTo(rp.k+1)">Avançar</button><button aria-label="Fim da mão" onclick="stepTo(${end})">⏭</button></div>
 <section><div class="row wrap"><h2>Ações</h2><b class="${won(h)>0?'green':won(h)<0?'neg':''}">${sign(won(h)/h.bb,1)} BB</b></div><ol class="log">${h.line.map((a,i)=>`${!i||h.line[i-1][0]!==a[0]?`<li class="st">${['Pré-flop','Flop','Turn','River'][a[0]]}</li>`:''}<li><button class="${rp.k===i+1?'on':''}" onclick="stepTo(${i+1})">${say(a)}</button></li>`).join('')}</ol></section></div></div>`:'<p style="margin-top:14px">Nenhuma mão nesse filtro.</p>'}`
 if(list.length){const b=$('#handlist .on'),l=$('#handlist');if(b){l.scrollTop=b.offsetTop-l.clientHeight/2;l.scrollLeft=b.offsetLeft-l.clientWidth/2}paintAnswer()}
}
const stepTo=k=>{rp.k=k;replayPage2(true)}
const replayPage2=()=>{const y=scrollY,m=main.scrollTop;show(5);scrollTo(0,y);main.scrollTop=m}
function paintAnswer(){
 const box=$('#answer');if(!box||page!==5||revTab!==1)return
 const h=pool()[rp.i],spots=review.spots.filter(s=>s.id===h.id),s=spots.find(x=>x.k===rp.dk)
 if(!s){const why=decide(h,review.limit).skip,pr=/acima/.test(why)&&preReview(h);if(pr?.q){paintPreAnswer(box,h,pr);return}if(pr?.why){box.innerHTML=`<section><h2>Sem range para esta mão</h2><p style="margin-top:6px">${pr.why}. As tabelas de pré-flop cobrem potes com um raise só.</p></section>`;return}
 box.innerHTML=`<section><h2>Sem range para esta mão</h2><p style="margin-top:6px">${esc(why)}.</p></section>`;return}
 if(!phaseSizesOk(s)){box.innerHTML='<section><p>Todos já estavam premiados com valores iguais. Não há decisão a avaliar.</p></section>';return}
 const names=seatsOf(h),push=s.p===s.me,r=solveView(s,rp.pct);if(!r&&box.querySelector('#ansgrid')){box.classList.add('busy');return}
 box.classList.remove('busy')
 if(!r){box.innerHTML='<section><h2>Calculando o range…</h2></section>';return}
 const g=r.games[s.p],mine=viewOf(r,s.p,s.me),d=mine.diff[s.hand],act=push?'all-in':'call',inR=mine.range[s.hand],tie=Math.abs(d)<TIE,seat=rp.seat??s.me
 const seen=v=>{const x=viewOf(r,s.p,v).range,pr=s.prior?.[v];if(pr==null||v===s.me)return x;const w=jobOf(s,{pct:rp.pct}).prior[v];return x.map((q,i)=>q*w[i])}
 const range=seen(seat),hue=seat===s.p?'#bf525d':'#23866b',did=didWhat(s),alt=s.go==null?altOf(s,r):null,gr=alt==null?null:playGrade(s,d,alt)
 const best=tie?'As duas opções valem quase o mesmo.':`O melhor era ${d>0?act:'fold'}.`,unsure=s.sure===false&&!rp.pct
 const right=s.go!=null&&(tie||s.go===d>0),better=d>0?'all-in':'fold',title=s.go==null?`Você ${did}${gr==null?'':gr===2?'. Certo.':unsure?'. Depende do adversário.':gr?'. Por pouco: o melhor era '+better+'.':'. O melhor era '+better+'.'}`:right?`Você ${did}. ${tie?'Decisão indiferente.':'Certo.'}`:`Você ${did}. ${unsure?'Depende do adversário.':best}`
 const tone=s.go==null?gr===2?'green':gr===0&&!unsure?'neg':'':right?'green':unsure?'':'neg'
 const extra=gr!=null?`Contra dar fold, ${{raise:'esse raise',limp:'esse limp',call:'esse call'}[s.what]} vale ${sign(alt)}% do prêmio e o all-in vale ${sign(d)}%.${gr<2&&unsure?' Com um range mais fechado ou mais largo de quem está na mão, a resposta muda.':''}`:s.go==null?`${tie?'Entre all-in e fold, a mão é indiferente.':d>0?'Entre all-in e fold, o melhor é all-in.':'Entre all-in e fold, o melhor é fold.'} ${s.what==='raise'?'Este raise não recebe nota: você já tinha entrado no pote antes dele.':'Esta jogada não recebe nota: o cálculo do flop só vale contra um adversário, e aqui haveria dois ou mais.'}`:unsure?'Com um range mais fechado ou mais largo de quem entrou, a resposta muda. Ajuste abaixo e compare.':''
 const j=g.seats.indexOf(s.me),out=push?null:g.out[j],fold=push?0:g.callFold[j][s.hand],need=push?0:100*(fold-out[0])/(out[2]-out[0]),eq=push?0:100*g.callEq[j][s.hand]
 const main2=s.p!==s.me?s.p:s.heir?.length===1?s.heir[0]:Object.keys(s.prior||{})[0],now=rp.pct||(push?s.prior?.[main2]:pctOf(viewOf(r,s.p,s.p).range)),others=push?g.seats:[s.p]
 box.innerHTML=`<section>${spots.length>1?`<div class="group wrap" style="gap:4px;margin-bottom:12px">${spots.map((x,i)=>`<button class="${x===s?'on':''}" onclick="goDecision(${x.k})">Decisão ${i+1}</button>`).join('')}</div>`:''}
 <h2 class="${tone}" style="font-size:18px">${title}</h2><p style="margin-top:5px">${minis(s.cards).replace('class="mini"','class="mini inline"')} ${names[s.me]} com ${num(s.stacks[s.me],1)} BB${push?s.bets?', depois de '+Object.keys(s.prior).map(i=>names[i]).join(' e ')+' entrar no pote':', ninguém entrou antes':(s.lock?', contra a aposta de ':', contra all-in de ')+names[s.p]} · ${s.stacks.length} restantes · ${phases[phaseFor(s)]}</p>${extra?`<p style="margin-top:6px">${extra}</p>`:''}<div class="tools">${askBtn('replay')}</div>
 <div class="studio" style="margin-top:14px"><div>${gridHTML('ansgrid')}<small id="anshint" style="display:block;margin-top:8px">Passe o mouse ou toque em uma mão para ver o EV. A sua está com borda branca.</small></div>
 <aside class="labside"><div class="row"><h2>${seat===s.me?'Seu range certo':names[seat]}</h2><b class="green" style="font-size:18px">${num(pctOf(range),1)}%</b></div><small>${seat===s.p?'All-in':'Call'} · ${num(pctOf(range)*13.26,0)} de 1.326 combos</small>
 <div class="group wrap" style="gap:4px;margin-top:10px">${[s.me,...others].map(v=>`<button class="${v===seat?'on':''}" style="padding:6px 9px" onclick="rp.seat=${v};paintAnswer()">${v===s.me?'Você':names[v]}</button>`).join('')}</div>
 <div class="brush" id="anshand"></div>
 ${push?'':`<div class="brush"><div class="kv"><span class="dim">Precisa vencer</span><b>${num(need,0)}%</b></div><div class="kv"><span class="dim">${cells[s.hand].name} vence</span><b class="${eq<need?'neg':'green'}">${num(eq,0)}%</b></div></div>`}
 ${now?`<div class="brush"><label><span class="row"><small>${push?'E se quem entrou joga':`E se ${names[s.p]} ${s.lock?'aposta':'dá all-in'} com`}</small><b id="ansp">${num(now,0)}%</b></span><input type="range" min="3" max="100" value="${Math.round(now)}" aria-label="Range do adversário" oninput="$('#ansp').textContent=this.value+'%'" onchange="rp.pct=+this.value;paintAnswer()"></label>${rp.pct?'<button onclick="rp.pct=0;paintAnswer()">Voltar ao cálculo</button>':''}</div>`:''}
 ${s.bets?'':'<div class="brush"><button onclick="answerInLab()">Abrir no ICM</button></div>'}</aside></div>${s.bets?`<p class="fine">O range de quem já tinha entrado é uma estimativa pela posição. Use o controle para testar outro.</p>`:''}${gr!=null?'<p class="fine">A tabela mostra o range de all-in. O valor da sua jogada é uma estimativa: no máximo um adversário continua, ele responde a um range típico da sua posição, quem ataca vai all-in, e o flop vale o que mãos assim levam, em média, nas soluções do solver.</p>':''}</section>`
 const cellsEl=[...$('#ansgrid').children];cellsEl.forEach((b,i)=>{const q=range[i]*100;b.style.background=`linear-gradient(90deg,${hue} ${q}%,#253d58 ${q}%)`;b.classList.toggle('mine',i===s.hand);b.setAttribute('aria-label',cells[i].name+': '+num(q,0)+'%')})
 const detail=i=>{const x=viewOf(r,s.p,seat),e=x.diff[i],same=Math.abs(e)<.005,a=seat===s.p?'All-in':'Call';$('#anshand').innerHTML=`<div class="row"><strong style="font-size:17px">${cells[i].name}</strong><small>${num(range[i]*100,0)}% do range</small></div><div class="verdict ${e>0&&!same?'green':''}">${same?'Indiferente':e>0?a:'Fold'}</div><div class="kv"><span class="dim">${a} contra fold</span><b class="${e<0?'neg':''}">${sign(e)}% do prêmio</b></div>`}
 detail(rp.focus??s.hand);$('#ansgrid').onpointerover=e=>{const i=e.target.closest('[data-i]')?.dataset.i;if(i!=null)detail(+i)};$('#ansgrid').onpointerleave=()=>detail(rp.focus??s.hand);$('#ansgrid').onclick=e=>{const i=e.target.closest('[data-i]')?.dataset.i;if(i!=null){rp.focus=+i;detail(+i)}}
}
function answerInLab(){const s=review.spots.find(x=>x.id===pool()[rp.i].id&&x.k===rp.dk);spot={...s,pay:payOf(s),h:s.hand};openInLab();spot=null}
function paintPreAnswer(box,h,p){
 const {q,t,hi,what,limp,best,grade,loss,eff}=p,b=preNames[t.acts[best]].toLowerCase(),did=limp?'entrou de limp':{fold:'deu fold',call:'pagou',raise:'abriu com raise','3bet':'deu 3-bet',allin:'foi all-in'}[what]
 box.classList.remove('busy');box.innerHTML=`<section><h2 class="${grade===2?'green':grade?'':'neg'}" style="font-size:18px">Você ${did}. ${limp?'O modelo só abre com raise ou desiste.':grade===2?'Certo.':grade?'Por pouco: o melhor é '+b+'.':'O melhor é '+b+'.'}</h2><p style="margin-top:5px">${minis(h.c).replace('"mini"','"mini inline"')} ${preTitle(q)} · ${num(eff,0)} BB efetivos, tabela de ${q.S} BB</p><p style="margin-top:6px">${preWhy({...q,h:hi},t)}</p><div class="tools">${askBtn('replay')}</div>${legend(t)}<div class="studio" style="margin-top:10px"><div>${gridHTML('ansgrid')}</div><aside class="labside"><div id="anshand"></div><div class="brush"><button onclick='pset.fix=${JSON.stringify({k:q.k,S:q.S,i:q.i,j:q.j??8})};pq=null;drillTab=2;show(3)'>Treinar esta situação</button></div></aside></div><p class="fine">${preNote}</p></section>`
 wirePre('ansgrid',t,'#anshand',hi)
}
