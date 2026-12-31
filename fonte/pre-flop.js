// Pré-flop com 20 BB ou mais: tabelas, treino e apoio ao Revisor. Dados de solver/preflop.js.
const PRE=JSON.parse($('#predata').textContent),preDepths=Object.keys(PRE).map(Number).sort((a,b)=>a-b),pos9=seatNames(9)
const preColors={fold:'#365471',call:'#20866a',raise:'#ce5465','3bet':'#ce5465','4bet':'#ce5465',allin:'#8d3aa8'},preNames={fold:'Fold',call:'Call',raise:'Raise','3bet':'3-bet','4bet':'4-bet',allin:'All-in'}
const pv={k:'open',S:50,i:6,j:8,h:0},nearDepth=bb=>preDepths.reduce((a,b)=>Math.abs(Math.log(b/bb))<Math.abs(Math.log(a/bb))?b:a)
// k: open (abrir), resp (responder a um raise), v3 (seu raise levou 3-bet), vj (seu raise levou all-in)
function preTable({k,S,i,j}){
 const T=PRE[S],o=T.open[i];if(k==='open')return {acts:['fold','raise'],s:[o.r.map(x=>1-x),o.r],ev:[o.r.map(()=>0),o.ev],reach:null,size:o.size}
 const g=T.resp[i+'-'+j];if(k==='resp')return {acts:g.acts,s:g.s,ev:g.ev,reach:null,g};const v=k==='v3'?g.v3:g.vj;if(!v)return null
 return {acts:k==='v3'?['fold','call',S>=75?'4bet':'allin']:['fold','call'],s:v,ev:k==='v3'?g.e3:g.ej,reach:o.r,g}
}
const preSize=(q,a)=>{const t=preTable(q);return a==='raise'?t.size:a==='3bet'?t.g.three:a==='4bet'?t.g.four:a==='allin'?q.S:0}
const preBtn=(q,a)=>preNames[a]+(['raise','3bet','4bet'].includes(a)?' para '+num(preSize(q,a),preSize(q,a)%1?1:0)+' BB':'')
const preTitle=q=>q.k==='open'?`${pos9[q.i]} abre o pote`:q.k==='resp'?`${pos9[q.j]} contra raise de ${pos9[q.i]}`:`${pos9[q.i]} abriu e ${pos9[q.j]} ${q.k==='v3'?'deu 3-bet':'foi all-in'}`
const mixPaint=(t,h)=>{let x=0;const s=t.reach&&!t.reach[h]?null:t.acts.map((a,k)=>[preColors[a],100*t.s[k][h]]);if(!s)return '#20262e';return 'linear-gradient(90deg,'+s.slice().reverse().map(([c,w])=>{const y=`${c} ${x}% ${x+w}%`;x+=w;return y}).join(',')+')'}
const prePct=(t,k)=>{let s=0,z=0;for(let h=0;h<169;h++){const r=(t.reach?t.reach[h]:1)*cells[h].n;s+=r*t.s[k][h];z+=r}return z?100*s/z:0}
const legend=t=>`<div class="legend">${t.acts.map((a,k)=>`<span><i style="background:${preColors[a]}"></i>${preNames[a]} <b>${num(prePct(t,k),0)}%</b></span>`).join('')}</div>`
function preDetail(t,h){return `<div class="row"><strong style="font-size:17px">${cells[h].name}</strong>${t.reach&&!t.reach[h]?'<small>não abre</small>':''}</div>${t.acts.map((a,k)=>`<div class="kv"><span class="dim">${preNames[a]}</span><b>${num(100*t.s[k][h],0)}%${a==='fold'?'':` · ${sign(t.ev[k][h])} BB`}</b></div>`).join('')}`}
function wirePre(id,t,box,h){[...$('#'+id).children].forEach((b,i)=>{b.style.background=mixPaint(t,i);b.classList.toggle('mine',i===h);b.setAttribute('aria-label',cells[i].name+': '+t.acts.map((a,k)=>preNames[a]+' '+num(100*t.s[k][i],0)+'%').join(', '))});const d=i=>{$(box).innerHTML=preDetail(t,i)};d(h??0);$('#'+id).onpointerover=e=>{const i=e.target.closest('[data-i]')?.dataset.i;if(i!=null)d(+i)};$('#'+id).onclick=e=>{const i=e.target.closest('[data-i]')?.dataset.i;if(i!=null)d(+i)}}
const preNote='Calculado para mesa de 9, sem ante, em fichas, com stacks iguais. Ranges aproximados: depois do flop, o valor de cada mão vem de uma média de soluções do solver. Perto da bolha, jogue mais fechado.'
let rangeTab=0
const rangeTabs=()=>tabs(['Minha biblioteca','Pré-flop','Flops'],rangeTab,'setRangeTab'),setRangeTab=i=>{rangeTab=i;show(2)}
function prePage(){
 if(pv.k==='v3'&&!PRE[pv.S].resp['0-8'].v3)pv.k='vj';if(pv.k==='vj'&&!PRE[pv.S].resp['0-8'].vj)pv.k='v3'
 pv.i=Math.min(pv.i,7);if(pv.k!=='open'&&pv.j<=pv.i)pv.j=8;const t=preTable(pv),sel=(l,k,o)=>`<label><small>${l}</small><select onchange="pv.${k}=${k==='k'?'this.value':'+this.value'};prePage2()">${o.map(([v,n])=>`<option value="${v}" ${v===pv[k]?'selected':''}>${n}</option>`).join('')}</select></label>`
 const has=PRE[pv.S].resp['0-8'],ks=[['open','Abrir o pote'],['resp','Responder a um raise'],...(has.v3?[['v3','Abri e levei 3-bet']]:[]),...(has.vj?[['vj','Abri e levei all-in']]:[])]
 main.innerHTML=rangeTabs()+`<h1>Pré-flop</h1><div class="labbar" style="padding:0;margin-top:12px">${sel('Situação','k',ks)}${sel('Stacks','S',preDepths.map(d=>[d,d+' BB']))}${sel(pv.k==='open'?'Sua posição':'Quem abriu','i',pos9.slice(0,8).map((p,i)=>[i,p]))}${pv.k==='open'?'':sel(pv.k==='resp'?'Sua posição':'Quem respondeu','j',pos9.map((p,i)=>[i,p]).slice(pv.i+1))}</div>
 <section><h2>${preTitle(pv)}</h2>${rare(pv)?`<p>${pos9[pv.j]} quase nunca faz isso no equilíbrio, então use esta tabela só como ideia geral.</p>`:''}${legend(t)}<div class="studio" style="margin-top:12px"><div>${gridHTML('pregrid')}</div><aside class="labside"><div id="prehand"></div><div class="brush">${t.acts.filter(a=>a!=='fold'&&a!=='call').map(a=>`<div class="kv"><span class="dim">${preNames[a]}</span><b>${num(preSize(pv,a),1)} BB</b></div>`).join('')}</div><div class="brush group wrap"><button class="primary" onclick="trainPre()">Treinar esta situação</button><button onclick="savePre()">Salvar na biblioteca</button></div></aside></div><p class="fine">${preNote}</p></section>`
 wirePre('pregrid',t,'#prehand',pv.h)
}
const prePage2=()=>show(2)
function savePre(){const t=preTable(pv),k=t.acts.indexOf('call');addRange(preTitle(pv)+' · '+pv.S+' BB',cells.map((_,h)=>{const c=k<0?0:Math.round(100*t.s[k][h]),f=Math.round(100*t.s[0][h]);return [Math.max(0,100-f-c),c]}),preNote);rangeTab=0;show(2)}
// Treino
const preKinds={open:'Abrir o pote',late:'Responder a um raise',bb:'Defender o BB',v3:'Levei 3-bet ou all-in'},pstats=store.get('preflop',{}),pset={kind:'',S:0,fix:null};let pq=null,ppick=null
const boundary=(t,h)=>{const e=t.ev.map(x=>x[h]).sort((a,b)=>b-a);return e[0]-e[1]}
function trainPre(){pset.fix={...pv};pq=null;drillTab=2;show(3)}
// Com que frequência o adversário faz a jogada que você enfrenta. Linhas quase inexistentes não têm resposta confiável.
const rare=q=>q.k==='open'||q.k==='resp'?false:pctOf(PRE[q.S].resp[q.i+'-'+q.j].s[PRE[q.S].resp[q.i+'-'+q.j].acts.indexOf(q.k==='v3'?'3bet':'allin')])<1.5
function makePre(){
 const w=k=>{const s=pstats[k];return s&&s.n>4?.5+2*(1-s.ok/s.n):1},pick=(xs,f)=>{let r=Math.random()*xs.reduce((a,x)=>a+f(x),0);return xs.find(x=>(r-=f(x))<=0)??xs.at(-1)},rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1))
 const cat=pset.kind||pick(Object.keys(preKinds),w),S=pset.S||pick(preDepths,()=>1);let q
 if(pset.fix)q={...pset.fix};else if(cat==='open')q={k:'open',S,i:rnd(0,7)};else if(cat==='late'){const j=rnd(2,7);q={k:'resp',S,i:rnd(0,j-1),j}}else if(cat==='bb')q={k:'resp',S,i:rnd(0,7),j:8};else{const j=rnd(3,8),r=PRE[S].resp['0-8'];q={k:r.v3&&(!r.vj||Math.random()<.5)?'v3':'vj',S,i:rnd(0,Math.min(j-1,7)),j}}
 if(!pset.fix&&rare(q))return makePre();const t=preTable(q)
 // Mãos perto da fronteira aparecem mais: AA e 72o ensinam pouco.
 const h=pick(cells.map((_,i)=>i),i=>(t.reach?t.reach[i]:1)*cells[i].n*(1/(.12+Math.max(0,boundary(t,i)))))
 const c=cells[h],a=rnd(0,3),b=c.s?a:(a+rnd(1,3))%4;return {...q,h,cat:q.k==='open'?'open':q.k==='resp'?(q.j===8?'bb':'late'):'v3',cards:[ranks[c.l]+suitKeys[a],ranks[c.h]+suitKeys[b]]}
}
function newPre(){ppick=null;pq=makePre();drawPre()}
const seatsLeft=i=>8-i
function preWhy(q,t){
 const h=q.h,fq=t.s.map(x=>x[h]),best=fq.indexOf(Math.max(...fq)),nm=cells[h].name
 if(q.k==='open')return `Do ${pos9[q.i]} com ${q.S} BB, abre-se ${num(prePct(t,1),0)}% das mãos: ainda ${seatsLeft(q.i)===1?'falta 1 jogador':'faltam '+seatsLeft(q.i)+' jogadores'} falar. ${best?`${nm} rende ${sign(t.ev[1][h])} BB em média.`:`Abrir ${nm} daqui custa ${num(Math.abs(t.ev[1][h]))} BB em média.`}`
 const g=t.g,mine=q.k==='resp'?(q.j===8?1:q.j===7?.5:0):g.o,his=q.k==='resp'?g.o:q.k==='v3'?g.three:q.S,dead=1.5-(q.i===7?.5:0)-(q.j===8?1:q.j===7?.5:0),pay=his-mine,pot=his+mine+dead,need=100*pay/(pot+pay)
 const rg=q.k==='resp'?PRE[q.S].open[q.i].r:PRE[q.S].resp[q.i+'-'+q.j].s[g.acts.indexOf(q.k==='v3'?'3bet':'allin')];localEngine??=createEngine(eqRaw);const eq=100*localEngine.versus(h,rg),post=q.k!=='vj'
 return `Para pagar, faltam ${num(pay,1)} BB em um pote de ${num(pot,1)}. Você precisa de ${num(need,0)}%, e ${nm} tem ${num(eq,0)}% contra o range dele (${num(pctOf(rg),0)}% das mãos).${!post?'':eq>=need&&best===0?` Parece dar, mas ${q.k==='resp'&&q.j!==8?'ainda há gente para falar e ':''}a mão não chega ao showdown vezes suficientes: parte dessa equity se perde depois do flop.`:best===1&&eq>=need?' O preço compensa.':best>1?' Atacar rende mais do que só pagar: você também ganha quando ele desiste.':''}`
}
function gradeOf(freq,loss,unit){return freq>=.2||loss<=.04*unit?2:loss<=.25*unit?1:0}
function drawPre(){
 const q=pq;if(!q)return newPre();const t=preTable(q),done=ppick!=null,all=Object.values(pstats).reduce((a,x)=>({n:a.n+x.n,ok:a.ok+x.ok}),{n:0,ok:0}),me=q.k==='resp'?q.j:q.i
 const bet=pos9.map((_,i)=>i===8?1:i===7?.5:0),out=pos9.map((_,i)=>i<(q.k==='open'?q.i:q.i));if(q.k!=='open'){const g=t.g;bet[q.i]=g.o;for(let i=q.i+1;i<9;i++)if(i!==q.j&&(q.k!=='resp'||i<q.j))out[i]=true;if(q.k==='v3')bet[q.j]=g.three;if(q.k==='vj')bet[q.j]=q.S}
 const gr=done?q.grade:0,bestK=done?t.acts[q.best]:'',sel=(l,k,o)=>`<label><small>${l}</small><select onchange="pset.${k}=${k==='S'?'+':''}this.value;pset.fix=null;newPre()">${o.map(([v,n])=>`<option value="${v}" ${v===pset[k]?'selected':''}>${n}</option>`).join('')}</select></label>`
 main.innerHTML=trainerTabs()+`<div class="row wrap"><h1>Pré-flop</h1><div class="stat"><span><b>${all.n}</b>mãos</span><span><b>${all.n?num(100*all.ok/all.n,0):0}%</b>certas</span></div></div>
 <section class="labbar" style="grid-template-columns:1fr 1fr">${sel('Situação','kind',[['','Misturado, com mais peso no que você erra'],...Object.entries(preKinds)])}${sel('Stacks','S',[[0,'Todos'],...preDepths.map(d=>[d,d+' BB'])])}</section>
 ${pset.fix?`<div class="note">Treinando só: ${preTitle(q)}, ${q.S} BB. <button style="padding:4px 9px" onclick="pset.fix=null;newPre()">Voltar ao misturado</button></div>`:''}
 <div class="oval" style="margin-top:14px">${pos9.map((p,i)=>{const a=Math.PI/2+2*Math.PI*(i-me)/9;return `<div class="seat ${i===me?'view':''} ${out[i]?'out':''}" style="cursor:default;left:${50+43*Math.cos(a)}%;top:${50+41*Math.sin(a)}%"><b>${p}${i===me?' · você':''}</b><span class="st">${num(q.S-bet[i],bet[i]%1?1:0)} BB</span><span class="act dim">${bet[i]?'na mesa: '+num(bet[i],bet[i]%1?1:0):out[i]?'fold':'&nbsp;'}</span></div>`}).join('')}<div class="mid mine"><b>Suas cartas</b>${cards(q.cards)}</div></div>
 <p class="center">${q.k==='open'?'Todos deram fold até você.':q.k==='resp'?`${pos9[q.i]} abriu para ${num(t.g.o,1)} BB.`:`Você abriu e ${pos9[q.j]} ${q.k==='v3'?'aumentou para '+num(t.g.three,1)+' BB':'foi all-in'}.`} O que você faz?</p>
 <div class="acts">${t.acts.map((a,k)=>`<button class="${done?(k===q.best?'right':k===ppick?'wrong':''):k?'':'alt'}" ${done?'disabled':''} onclick="answerPre(${k})">${preBtn(q,a)}</button>`).join('')}</div>
 ${done?`<section aria-live="polite"><h2 class="${gr===2?'green':gr?'':'neg'}">${gr===2?'Certo!':gr?'Quase. O melhor é '+preNames[bestK].toLowerCase()+'.':'O melhor é '+preNames[bestK].toLowerCase()+'.'}</h2><p style="margin-top:6px">${preWhy(q,t)}</p>${q.loss>.005&&gr<2?`<p style="margin-top:6px">Sua escolha custou cerca de ${num(q.loss)} BB.</p>`:''}<div class="tools"><button class="primary" onclick="newPre()">Próxima mão →</button>${askBtn('pre')}</div>
 <div class="studio" style="margin-top:16px"><div>${legend(t)}${gridHTML('pregrid')}</div><aside class="labside"><div id="prehand"></div></aside></div><p class="fine">${preNote}</p></section>`:''}
 <section><h2>Seu desempenho</h2><div class="weak">${Object.entries(preKinds).map(([k,n])=>{const s=pstats[k];return `<span>${n}</span><span class="share"><i style="width:${s?Math.max(2,100*s.ok/s.n):2}px"></i><b>${s?num(100*s.ok/s.n,0)+'%':'–'}</b></span><small>${s?s.n+(s.n===1?' mão':' mãos')+' · '+num(s.loss/s.n)+' BB perdidos por mão':'sem mãos'}</small>`}).join('')}</div></section>`
 if(done)wirePre('pregrid',t,'#prehand',q.h)
}
function answerPre(k){if(ppick!=null||!pq)return;const t=preTable(pq),e=t.ev.map(x=>x[pq.h]),b=Math.max(...e),f=t.s.map(x=>x[pq.h]);ppick=k;pq.best=f.indexOf(Math.max(...f));pq.loss=Math.max(0,b-e[k]);pq.grade=gradeOf(f[k],pq.loss,1);const s=pstats[pq.cat]??={n:0,ok:0,loss:0};s.n++;s.ok+=pq.grade===2?1:0;s.loss+=pq.grade===2?0:pq.loss;store.set('preflop',pstats);logDay(pq.grade===2);drawPre()}
// Revisor: decisões acima do push/fold. Mesa menor que 9 usa as posições contadas a partir do botão.
function preReview(h){
 const n=h.st.length,me=h.me,off=9-n;if(h.dead||n<4||n>9)return null;const line=h.line.filter(a=>a[0]===0),k=line.findIndex(a=>a[1]===me);if(k<0)return null
 const before=line.slice(0,k).filter(a=>a[2]!=='f'),a=line[k],alive=h.st.map((_,i)=>i).filter(i=>i!==me&&!line.slice(0,k).some(x=>x[1]===i&&x[2]==='f')),eff=Math.min(h.st[me],Math.max(...alive.map(i=>h.st[i])))/h.bb,S=nearDepth(eff),hi=cells.findIndex((_,i)=>i===handIndex(h.c))
 let q;if(!before.length){if(me===n-1)return null;q={k:'open',S,i:me+off}}else if(before.length===1&&before[0][2]==='r'&&!before[0][4]&&before[0][3]<=5*h.bb)q={k:'resp',S,i:before[0][1]+off,j:me+off};else return {why:before.some(x=>x[2]==='r')?'Mais de um jogador já estava no pote':'Alguém entrou de limp antes'}
 if(q.i<0||q.i>7||q.k!=='open'&&(q.j<=q.i||q.j>8))return null
 const t=preTable(q),what=a[2]==='f'?'fold':a[2]==='c'?'call':q.k==='open'?'raise':a[4]&&t.acts.includes('allin')?'allin':t.acts.includes('3bet')?'3bet':'allin',f=t.acts.indexOf(what),fr=t.s.map(x=>x[hi]),e=t.ev.map(x=>x[hi]),best=fr.indexOf(Math.max(...fr)),loss=f<0?Math.max(...e)-0:Math.max(0,Math.max(...e)-e[f]);return {q,t,hi,eff,what,limp:f<0,best,loss,grade:f<0?1:gradeOf(fr[f],loss,1)}
}
const handIndex=c=>{const [x,y]=c.map(z=>ranks.indexOf(z[0])),l=Math.min(x,y),g=Math.max(x,y);return x===y||c[0][1]===c[1][1]?l*13+g:g*13+l}
