// Perguntar ao Claude: copia a decisão aberta, com os números já calculados, para colar em uma conversa. O app não envia nada.
const plain=h=>{const t=document.createElement('template');t.innerHTML=h.replace(/<\/(p|div|li)>/g,' ');return t.content.textContent.replace(/\s+/g,' ').trim()}
const hand2=cs=>cs.map(pretty).join(' '),bb1=x=>num(x,1)+' BB',anteText=a=>a==='bb'?'BB ante':+a?'ante de '+num(+a,3)+' BB por jogador':'sem ante'
const stackList=(st,me)=>{const n=seatNames(st.length);return st.map((x,i)=>`${n[i]}${i===me?' (eu)':''} ${bb1(x)}`).join(', ')}
const askIntro='Estou estudando poker (No-Limit Hold\'em) e quero entender a decisão abaixo.'
const askRules=`Explique em português, para quem ainda está aprendendo:
1. Por que a melhor jogada é essa, usando os números acima.
2. Se eu errei, qual raciocínio costuma levar a esse erro.
3. Uma regra prática para eu reconhecer situações parecidas.
No fim, faça uma pergunta curta para testar se entendi.
Os números vieram do Poker Lab, o app em que treino. Use esses valores e, se faltar algum dado, diga o que falta em vez de supor.`
const askText=lines=>[askIntro,'',...lines.filter(x=>x||x===''),'',askRules].join('\n')
function drillLines(){
 const {stacks,pay,ante,sb,p,me,cards:cs,h,diff,chip,v,res}=spot,m=handMath(spot),n=seatNames(stacks.length),a=p===me?'all-in':'call',P=x=>num(100*x,0)+'%'
 return [`Torneio Sit & Go, ${stacks.length} jogadores restantes, fase: ${phases[spot.phase]}. Prêmios em %: ${pay}. Small blind de ${num(sb||.5)} BB, ${anteText(ante)}.`,
  'Stacks antes dos blinds: '+stackList(stacks,me)+'.',`Minha mão: ${hand2(cs)} (${cells[h].name}).`,
  p===me?'Todos deram fold até mim. Opções: all-in ou fold.':`${n[p]} deu all-in com ${num(pctOf(res.games[p].shove),1)}% das mãos. Opções: call ou fold.`,'',
  `Minha resposta: ${answered?a:'fold'}. Melhor jogada: ${diff>0?a:'fold'}.`,
  `${a} vale ${sign(diff)}% do total de prêmios em relação ao fold, com ICM. Só em fichas: ${sign(chip)} BB.`,`Range correto de ${a}: ${num(pctOf(v.range),1)}% das mãos.`,
  m.push?`Todos desistem em ${P(m.steal)} das vezes. Quando alguém paga, minha mão vence ${P(m.eq)}.`:`Preciso vencer ${P(m.need)} com ICM. Só pelas fichas seriam ${P(chipPrice(spot))}. Minha mão vence ${P(m.eq)} contra o range dele.`]
}
function preLines(q,h,did,best){
 const t=preTable(q)
 return [`Pré-flop, mesa de 9, stacks iguais de ${q.S} BB, sem ante, valor em fichas (sem ICM).`,`Situação: ${preTitle(q)}. Eu sou ${pos9[q.k==='resp'?q.j:q.i]}.`,`Minha mão: ${hand2(q.cards)} (${cells[h].name}).`,'',
  `Minha resposta: ${did}. Melhor jogada: ${best}.`,'Estratégia calculada para esta mão: '+t.acts.map((a,k)=>`${preBtn(q,a)} ${num(100*t.s[k][h],0)}%${a==='fold'?'':` (${sign(t.ev[k][h])} BB)`}`).join(', ')+'.',
  'Range inteiro nesta situação: '+t.acts.map((a,k)=>`${preNames[a]} ${num(prePct(t,k),0)}%`).join(', ')+'.','Conta do app: '+plain(preWhy({...q,h},t)),'Os ranges pré-flop do app são aproximados.','Quando duas jogadas dividem a frequência, explique por que mais de uma serve.']
}
function postLines(){
 const o=oh,a=o.ans,s=o.s,me=o.hero,n=a.n,f=x=>num(x/100,1),verb=x=>['desiste','dá check','paga','aposta '+f(x[1])+' BB','aumenta para '+f(x[1])+' BB','vai all-in ('+f(x[1])+' BB)'][x[0]]
 return [`Pós-flop entre dois jogadores, valor em fichas (sem ICM). ${pos9[s.i]} abriu, ${pos9[s.j]} pagou. Stacks de ${s.S} BB antes do flop.`,`Eu sou ${seatOf(s,me)}, ${me?'em posição':'fora de posição'}. Minha mão: ${hand2(comboCards[o.hc].map(cardS))}.`,`Mesa: ${hand2(a.board)}. Pote agora: ${f(a.pot)} BB. Stacks que restam: eu ${f(o.st[me])} BB, ele ${f(o.st[1-me])} BB.`,
  ...['Flop','Turn','River'].map((t,q)=>{const l=o.log.filter(x=>x[0]===q);return l.length?t+': '+l.map(x=>(x[1]===me?'eu: ':seatOf(s,x[1])+': ')+verb(x[2])).join(', ')+'.':null}),'',
  `Minha resposta: ${actName(n.a[a.k]).toLowerCase()}. Jogada mais usada pelo solver: ${actName(n.a[a.best]).toLowerCase()}.`,'Estratégia do solver para esta mão: '+n.a.map((x,k)=>`${actName(x)} ${num(100*a.f[k],0)}% (perde ${num(Math.max(0,a.l[k]),1)}% do pote)`).join(', ')+'.','Conta do app: '+plain(postWhy(o,a)),'Quando duas jogadas dividem a frequência, explique por que mais de uma serve.']
}
function mathLines(){const q=mq;return [`Exercício: ${mathKinds[q.kind]}`,q.cards&&'Minhas cartas: '+hand2(q.cards)+'.',q.board&&'Mesa: '+hand2(q.board)+'.',plain(q.q),'',`Minha resposta: ${q.opts[mpick]}. Resposta certa: ${q.a}.`,'Conta do app: '+plain(q.why),q.extra&&plain(q.extra)]}
// Ações antes do flop até a minha decisão. O resultado da mão fica de fora para não influenciar a explicação.
function lineUntil(h,k){const n=seatsOf(h),v={f:'fold',x:'check',c:'paga',b:'aposta',r:'aumenta para'};return h.line.slice(0,k+1).filter(a=>a[0]===0).map(a=>`${a[1]===h.me?'eu':n[a[1]]}: ${v[a[2]]}${'cbr'.includes(a[2])?' '+bb1(a[3]/h.bb):''}${a[4]?' (all-in)':''}`).join(', ')}
function spotLines(s){
 const h=pool().find(x=>x.id===s.id),n=h?seatsOf(h):seatNames(s.stacks.length),a=s.p===s.me?'all-in':'call',did={fold:'fold',call:'call',limp:'limp',raise:'raise para '+num(s.to,1)+' BB',allin:'all-in'}[s.what]||(s.go?a:'fold'),tie=Math.abs(s.diff)<TIE,play=s.go==null&&s.alt!=null,gr=play?playGrade(s):null,better=s.diff>0?'all-in':'fold'
 return [`Mão que joguei em um torneio. ${s.stacks.length} jogadores restantes, fase: ${phases[phaseFor(s)]}. Prêmios em %: ${payOf(s)}. Small blind de ${num(s.sb||.5)} BB, ${anteText(s.ante)}.`,'Stacks antes dos blinds: '+stackList(s.stacks,s.me)+'.',`Minha mão: ${hand2(s.cards)} (${cells[s.hand].name}).`,
  h&&s.k!=null?'Ações: '+lineUntil(h,s.k)+'.':s.p===s.me?'Ninguém entrou antes de mim.':`${n[s.p]} deu all-in.`,'',
  play?`Minha jogada: ${did}. ${gr===2?'Ela ficou certa ou praticamente empatada com a melhor opção.':s.sure===false?'A resposta depende do adversário.':(gr?'Por pouco, o melhor era ':'O melhor era ')+better+'.'}`:`Minha jogada: ${did}. ${tie?`Entre ${a} e fold, a diferença é quase zero.`:`Entre ${a} e fold, o melhor é ${s.diff>0?a:'fold'}.`}`,play&&`Meu ${s.what} vale ${sign(s.alt)}% do total de prêmios em relação ao fold, com ICM. É uma estimativa: no máximo um adversário continua e o flop usa a média de soluções do solver.`,`${a} vale ${sign(s.diff)}% do total de prêmios em relação ao fold, com ICM.`,s.range!=null&&`Range correto de ${a}: ${num(s.range,0)}% das mãos.`,
  s.bets&&'O range de quem já tinha entrado no pote é uma estimativa pela posição.',s.sure===false&&'Com um range mais fechado ou mais largo de quem entrou, a melhor jogada muda.',s.go==null&&!play&&'O app compara aqui só all-in e fold. A jogada que eu fiz ficou sem nota.']
}
function replayLines(){
 const h=pool()[rp.i],s=review.spots.find(x=>x.id===h.id&&x.k===rp.dk);if(s)return spotLines(s)
 const p=preReview(h),did=p.limp?'limp':preNames[p.what].toLowerCase()
 return ['Mão que joguei em um torneio. Stacks: '+stackList(h.st.map(x=>x/h.bb),h.me)+'.','Ações: '+lineUntil(h,h.line.findIndex(a=>a[0]===0&&a[1]===h.me))+'.','Tabela do app mais próxima dessa situação:',...preLines({...p.q,cards:h.c},p.hi,did,preNames[p.t.acts[p.best]].toLowerCase())]
}
const askKinds={drill:drillLines,pre:()=>preLines(pq,pq.h,preBtn(pq,preTable(pq).acts[ppick]),preBtn(pq,preTable(pq).acts[pq.best])),post:postLines,math:mathLines,list:i=>spotLines(review.list[i]),replay:replayLines}
const askBtn=(k,i=0)=>`<button class="ask-claude" onclick="askClaude(this,'${k}',${i})">Perguntar ao Claude</button>`
// Cópia síncrona primeiro: funciona no navegador e na janela do app de Mac.
async function copyText(t){
 const a=document.createElement('textarea');a.value=t;a.readOnly=true;a.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.append(a);a.focus({preventScroll:true});a.select()
 let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();if(ok)return true
 try{await navigator.clipboard.writeText(t);return true}catch{return false}
}
async function askClaude(b,kind,i){
 const text=askText(askKinds[kind](i)),ok=await copyText(text);b.focus({preventScroll:true})
 const host=b.closest('.err')||b.parentElement;host.parentElement.querySelectorAll('.asked').forEach(x=>x.remove())
 const d=document.createElement('div');d.className='note asked';d.setAttribute('role','status');d.textContent=ok?'Mão copiada. Abra o Claude e cole em uma conversa nova.':'Não consegui copiar sozinho. Selecione o texto abaixo, copie e cole no Claude.'
 if(!ok){const t=document.createElement('textarea');t.className='txt wide';t.rows=8;t.readOnly=true;t.value=text;t.setAttribute('aria-label','Texto para o Claude');t.onfocus=()=>t.select();d.append(t)}
 host.after(d)
}
