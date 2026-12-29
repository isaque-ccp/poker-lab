const eqs=Object.assign({tab:0,active:'h0-0',sides:[{mode:'hand',hand:['As','Kd'],text:'20%'},{mode:'range',hand:['Qh','Qc'],text:'20%'}],board:[]},store.get('equity',{})),evf=Object.assign({pot:12,call:8,eq:35,spot:3,risk:10,match:10,fold:55,eqc:35,bpot:10,bet:5,outs:9,cards:2},store.get('ev',{})),icf=Object.assign({stacks:'5000 3000 2000 1500',pay:'50/30/20',total:100},store.get('icmcalc',{}))
let eqSeq=0,strength=null
const strongOrder=()=>strength??=(()=>{const v=cells.map((_,i)=>{let s=0,t=0;for(let j=0;j<169;j++){s+=(eqRaw[2*(i*169+j)]+eqRaw[2*(i*169+j)+1]/2)*cells[j].n;t+=cells[j].n}return s/t});return cells.map((_,i)=>i).sort((a,b)=>v[b]-v[a])})()
const readRange=t=>calc.parseRange(t,strongOrder())
function setCalc(i){eqs.tab=i;store.set('equity',eqs);show(4)}
function calcPage(){main.innerHTML='<h1 style="margin-bottom:14px">Calculadoras</h1>'+tabs(['Equity','Pot odds e EV','ICM em dinheiro'],eqs.tab,'setCalc')+'<div id="calc"></div>';[equityPage,evPage,icmPage][eqs.tab]()}
const usedCards=()=>[...eqs.sides.flatMap(s=>s.mode==='hand'?s.hand:[]),...eqs.board].filter(Boolean)
const slotBtn=(id,c)=>`<button class="slot ${eqs.active===id?'active':''}" style="--s:${c?suitColor(c):'#7b8791'}" aria-label="${c?pretty(c):'Vazio'}" onclick="eqs.active='${id}';equityPage()">${c?c[0]+'<br>'+suits[suitKeys.indexOf(c[1])]:'?<br>·'}</button>`
function equityPage(){
 $('#calc').innerHTML=`<div class="cols even">${eqs.sides.map((s,i)=>`<section><div class="row"><h2>${i?'Adversário':'Você'}</h2><div class="group" style="gap:4px">${[['hand','Mão'],['range','Range']].map(([m,t])=>`<button class="${s.mode===m?'on':''}" onclick="setSide(${i},'${m}')">${t}</button>`).join('')}</div></div>${s.mode==='hand'?`<div class="cards" style="margin-top:14px">${s.hand.map((c,k)=>slotBtn('h'+i+'-'+k,c)).join('')}</div>`:`<label><small style="display:block;margin:12px 0 6px">Escreva (22+, A9s+, KTo+) ou uma porcentagem (20%)</small><input class="txt wide" id="rt${i}" value="${esc(s.text)}" oninput="typeRange(${i},this.value)"></label><div class="row" style="margin:9px 0"><small id="rc${i}"></small>${lib.length?`<select aria-label="Usar range salvo" onchange="useSaved(${i},this.value)"><option value="">Usar range salvo</option>${lib.map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select>`:''}</div>${gridHTML('g'+i,'small')}`}</section>`).join('')}</div>
 <section><div class="row wrap"><h2>Mesa</h2><div class="group"><button onclick="eqs.board=[];eqs.active='b-0';equityPage()">Limpar mesa</button></div></div><div class="cards" style="margin:12px 0">${[0,1,2,3,4].map(k=>slotBtn('b-'+k,eqs.board[k])).join('')}</div><small>Clique em um espaço e depois em uma carta. Clique em uma carta já usada para tirá-la.</small><div class="deck" style="margin-top:12px">${deck.map(c=>`<button style="--s:${suitColor(c)}" class="${usedCards().includes(c)?'used':''}" onclick="putCard('${c}')">${pretty(c)}</button>`).join('')}</div></section>
 <section id="odds" aria-live="polite"></section>`
 eqs.sides.forEach((s,i)=>{if(s.mode!=='range')return;const get=()=>readRange(eqs.sides[i].text).w;let w=get();const paint=()=>paintMini(i,w)
  bindGrid('g'+i,{get:k=>w[k]>0,set:(k,v)=>{w[k]=v;paint()},done:()=>{eqs.sides[i].text=calc.formatRange(w);$('#rt'+i).value=eqs.sides[i].text;runEquity()}});eqs.sides[i].sync=()=>{w=get();paint()};paint()})
 runEquity()
}
function paintMini(i,w){[...$('#g'+i).children].forEach((b,k)=>{b.style.background=`linear-gradient(90deg,#23866b ${w[k]*100}%,#253d58 ${w[k]*100}%)`;b.setAttribute('aria-pressed',w[k]>0)});const bad=readRange(eqs.sides[i].text).bad;$('#rc'+i).innerHTML=num(pctOf(w),1)+'% das mãos'+(bad.length?` · <span class="neg">não entendi: ${esc(bad.join(', '))}</span>`:'')}
function setSide(i,m){eqs.sides[i].mode=m;if(m==='hand'){const u=[...eqs.sides[1-i].mode==='hand'?eqs.sides[1-i].hand:[],...eqs.board];eqs.sides[i].hand=eqs.sides[i].hand.map(c=>u.includes(c)?null:c);eqs.active='h'+i+'-0'}equityPage()}
function typeRange(i,v){eqs.sides[i].text=v;eqs.sides[i].sync();clearTimeout(typeRange.t);typeRange.t=setTimeout(runEquity,250)}
function useSaved(i,id){const r=lib.find(x=>x.id==id);if(!r)return;eqs.sides[i].text=calc.formatRange(r.w.map(x=>(x[0]+x[1])/100));equityPage()}
function putCard(c){
 for(const s of eqs.sides)if(s.mode==='hand'&&s.hand.includes(c)){s.hand[s.hand.indexOf(c)]=null;return equityPage()}
 if(eqs.board.includes(c)){eqs.board=eqs.board.filter(x=>x!==c);return equityPage()}
 const order=[...eqs.sides.flatMap((s,i)=>s.mode==='hand'?['h'+i+'-0','h'+i+'-1']:[]),'b-0','b-1','b-2','b-3','b-4'],a=order.includes(eqs.active)?eqs.active:order[0]
 if(a[0]==='h')eqs.sides[+a[1]].hand[+a[3]]=c;else{const k=Math.min(+a[2],eqs.board.length);eqs.board[k]=c;eqs.active='b-'+k}
 eqs.active=order[Math.min(order.length-1,order.indexOf(eqs.active)+1)];equityPage()
}
async function runEquity(){
 const id=++eqSeq,box=$('#odds');if(!box)return;store.set('equity',{...eqs,sides:eqs.sides.map(({mode,hand,text})=>({mode,hand,text}))})
 const miss=eqs.sides.some(s=>s.mode==='hand'&&s.hand.some(c=>!c))?'Complete as duas cartas de cada mão.':[1,2].includes(eqs.board.length)?'O flop tem três cartas. Complete ou limpe a mesa.':eqs.sides.some(s=>s.mode==='range'&&!readRange(s.text).w.some(x=>x))?'Um dos ranges está vazio.':''
 if(miss){box.innerHTML=`<p>${miss}</p>`;return}
 const side=s=>s.mode==='hand'?{hand:s.hand}:{range:readRange(s.text).w};box.classList.add('busy')
 const r=await equityJob({a:side(eqs.sides[0]),b:side(eqs.sides[1]),board:eqs.board});if(id!==eqSeq||!$('#odds'))return
 box.classList.remove('busy');box.innerHTML=r?`<div class="row"><h2 class="green">Você · ${num(100*r.eq,1)}%</h2><h2>Adversário · ${num(100-100*r.eq,1)}%</h2></div><div class="bar" style="background:#677eb9;height:10px"><i style="width:${100*r.eq}%"></i></div><small>Vence ${num(100*r.win,1)}% · Empata ${num(100*r.tie,1)}% · ${r.exact?'Cálculo exato':'Simulação, margem de ±'+num(100*r.err,2)+' ponto'}</small>`:'<p>Essas mãos usam as mesmas cartas. Troque uma delas.</p>'
}
const fld=(k,label,suf)=>`<label class="fld"><small>${label}</small><span><input class="txt" inputmode="decimal" value="${String(evf[k]).replace('.',',')}" oninput="setEv('${k}',this.value)"><small>${suf}</small></span></label>`
function setEv(k,v){const x=parseFloat(v.replace(',','.'));if(x>=0){evf[k]=['eq','fold','eqc'].includes(k)?Math.min(100,x):x;store.set('ev',evf);evResults()}}
function evPage(){
 $('#calc').innerHTML=`<div class="cols even"><section><h2>Vale pagar?</h2><div class="flds">${fld('pot','Pote com a aposta dele','BB')}${fld('call','Quanto falta pagar','BB')}${fld('eq','Sua chance de vencer','%')}</div><div id="r1"></div></section>
 <section><h2>All-in como blefe ou semi-blefe</h2><div class="flds">${fld('spot','Pote agora','BB')}${fld('risk','Quanto você arrisca','BB')}${fld('match','Quanto ele paga','BB')}${fld('fold','Ele desiste','%')}${fld('eqc','Você vence quando pagam','%')}</div><div id="r2"></div></section>
 <section><h2>Tamanho da aposta</h2><div class="flds">${fld('bpot','Pote','BB')}${fld('bet','Aposta','BB')}</div><div id="r3"></div></section>
 <section><h2>Outs</h2><div class="flds">${fld('outs','Cartas que melhoram você','outs')}<label class="fld"><small>Falta ver</small><select onchange="evf.cards=+this.value;store.set('ev',evf);evResults()"><option value="2" ${evf.cards===2?'selected':''}>Turn e river</option><option value="1" ${evf.cards===1?'selected':''}>Só o river</option></select></label></div><div id="r4"></div></section></div><p class="fine">Estas contas são em fichas. Perto da bolha, o ICM exige uma chance maior de vencer: use a aba ICM.</p>`;evResults()
}
function evResults(){
 const f=evf,e=calc.ev,need=e.need(f.call,f.pot)||0,v=e.call(f.call,f.pot,f.eq/100),s=e.shove(f.spot,f.risk,f.match,f.fold/100,f.eqc/100),sn=e.shoveNeed(f.spot,f.risk,f.match,f.eqc/100),o=Math.min(f.cards===2?45:46,f.outs),out=(big,cls,txt)=>`<div class="big ${cls}">${big}</div><p>${txt}</p>`
 $('#r1').innerHTML=out(sign(v)+' BB',v>0?'green':v<0?'neg':'',`Precisa vencer <b>${num(100*need,1)}%</b>: ${num(f.call)} ÷ (${num(f.pot)} + ${num(f.call)}). Com ${num(f.eq,0)}%, ${v>.005?'pagar dá lucro':v<-.005?'o certo é fold':'dá empate'}.`)
 $('#r2').innerHTML=out(sign(s)+' BB',s>0?'green':s<0?'neg':'',sn?`Para empatar, ele precisa desistir em <b>${num(100*sn,1)}%</b> das vezes.`:'Dá lucro mesmo se ele sempre pagar.')
 $('#r3').innerHTML=f.bpot+f.bet?out(num(100*e.bluff(f.bpot,f.bet),1)+'%','',`É quanto um blefe puro precisa funcionar. Do outro lado, quem enfrenta a aposta defende perto de <b>${num(100*e.mdf(f.bpot,f.bet),1)}%</b> das mãos para não ser explorado.`):''
 $('#r4').innerHTML=out(num(100*Math.max(0,e.outs(o,f.cards)),1)+'%','',`Atalho de mesa: ${o} × ${f.cards===2?4:2} = ${num(o*(f.cards===2?4:2),0)}%.${f.cards===2&&o>9?' Com muitos outs o atalho exagera.':''}`)
}
const numbers=t=>t.replace(/\.(?=\d{3}(\D|$))/g,'').split(/[\s;\/]+/).map(x=>+x.replace(',','.')).filter(x=>x>0)
function icmPage(){$('#calc').innerHTML=`<section><div class="flds three"><label class="fld"><small>Stacks em fichas (até 10, separados por espaço)</small><input class="txt wide" value="${esc(icf.stacks)}" oninput="icf.stacks=this.value;icmResults()"></label><label class="fld"><small>Prêmios em % (1º/2º/3º…)</small><input class="txt wide" value="${esc(icf.pay)}" oninput="icf.pay=this.value;icmResults()"></label><label class="fld"><small>Total em prêmios ($)</small><input class="txt wide" inputmode="decimal" value="${icf.total}" oninput="icf.total=parseFloat(this.value.replace(',','.'))||0;icmResults()"></label></div></section><div id="icr"></div>`;icmResults()}
function icmResults(){
 store.set('icmcalc',icf);const st=numbers(icf.stacks).slice(0,10),pay=parsePay(icf.pay),sum=pay.reduce((a,b)=>a+b,0),box=$('#icr');if(st.length<2||!sum){box.innerHTML='<div class="note">Informe ao menos dois stacks e um prêmio.</div>';return}
 localEngine??=createEngine(eqRaw);const P=pay.map(p=>p*icf.total/sum),v=localEngine.icm(st,P),all=st.reduce((a,b)=>a+b,0),got=v.reduce((a,b)=>a+b,0)
 const bf=(i,j)=>{const m=Math.min(st[i],st[j]),w=[...st],l=[...st];w[i]+=m;w[j]-=m;l[i]-=m;l[j]+=m;const g=localEngine.icm(w,P)[i]-v[i],d=v[i]-localEngine.icm(l,P)[i];return g>1e-9?d/g:Infinity}
 box.innerHTML=`<section><h2>Quanto vale cada stack</h2><div class="tbl"><table><thead><tr><th>Jogador</th><th>Fichas</th><th>% das fichas</th><th>Valor por ICM</th><th>Diferença</th></tr></thead><tbody>${st.map((s,i)=>{const d=v[i]-got*s/all;return `<tr><td>${i+1}</td><td>${s.toLocaleString('pt-BR')}</td><td>${num(100*s/all,1)}%</td><td><b>$${num(v[i])}</b></td><td class="${d>.005?'green':d<-.005?'neg':''}">${sign(d)}</td></tr>`}).join('')}</tbody></table></div><small>Diferença: valor por ICM menos a divisão proporcional às fichas. Stacks grandes valem menos do que parecem, e pequenos valem mais.</small></section>
 <section><h2>Chance mínima para jogar um all-in</h2><small>Linha: você. Coluna: contra quem. Considera um confronto direto, sem blinds no pote. Em fichas seria 50%.</small><div class="tbl"><table><thead><tr><th></th>${st.map((_,j)=>`<th>vs ${j+1}</th>`).join('')}</tr></thead><tbody>${st.map((_,i)=>`<tr><th>${i+1}</th>${st.map((_,j)=>{if(i===j)return '<td class="dim">–</td>';const b=bf(i,j),n=isFinite(b)?100*b/(1+b):100;return `<td title="Bubble factor ${isFinite(b)?num(b):'infinito'}" style="background:color-mix(in srgb,#c04a58 ${Math.max(0,Math.min(75,(n-50)*3))}%,transparent)">${num(n,0)}%</td>`}).join('')}</tr>`).join('')}</tbody></table></div><small>Quanto mais acima de 50%, maior a pressão do ICM. Esse excesso é o risk premium.</small></section>`
}
