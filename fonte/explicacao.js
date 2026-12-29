// Explica a decisão com os mesmos números do motor, na escala de $100 em prêmios.
const cash=x=>'$'+num(x)
function handMath(s){
 const g=s.res.games[s.p],h=s.h
 if(s.p===s.me){const x=g.parts,steal=x.steal[h],win=x.win[h]+x.tie[h]/2,called=1-steal;return {push:true,fold:g.fold,steal,called,won:g.won,eq:called>1e-6?win/called:0,avgCall:called>1e-6?(g.push[h]-steal*g.won)/called:0,ev:g.push[h]}}
 const j=s.me-s.p-1,[lose,,win]=g.out[j],fold=g.callFold[j][h];return {push:false,fold,win,lose,risk:fold-lose,gain:win-fold,need:(fold-lose)/(win-lose),eq:(g.callEV[j][h]-lose)/(win-lose),raw:g.callEq[j][h],ev:g.callEV[j][h],range:pctOf(g.shove)}
}
// Preço só em fichas: quanto falta pagar dividido pelo pote final.
function chipPrice(s){
 const n=s.stacks.length,sb=s.sb||.5,ante=i=>Math.min(s.stacks[i],s.ante==='bb'?(i===n-1?1:0):+s.ante||0),live=i=>s.stacks[i]-ante(i),blind=i=>Math.min(live(i),i===n-1?1:i===n-2?sb:0),bet=Math.min(live(s.p),live(s.me));let pot=2*bet
 for(let i=0;i<n;i++){pot+=ante(i);if(i!==s.p&&i!==s.me)pot+=blind(i)}return (bet-blind(s.me))/pot
}
const p0=x=>num(100*x,0)+'%'
function hintBox(){
 const m=handMath(spot),name=cells[spot.h].name
 return `<section><h2>Como pensar nesta mão</h2>${m.push?`<ol class="steps"><li>Se der fold, seu stack continua valendo <b>${cash(m.fold)}</b> de cada $100 em prêmios.</li><li>Se der all-in, todos desistem em <b>${p0(m.steal)}</b> das vezes. Você leva os blinds e passa a valer <b>${cash(m.won)}</b>.</li><li>Nos outros <b>${p0(m.called)}</b>, alguém paga, com uma mão forte.</li></ol><p><b class="ask">Pergunta:</b> quando pagam, ${name} ganha o bastante para o all-in compensar?</p>`:`<ol class="steps"><li>Se der fold, seu stack vale <b>${cash(m.fold)}</b> de cada $100 em prêmios.</li><li>Se pagar e perder, cai para <b>${cash(m.lose)}</b>: você arrisca <b>${cash(m.risk)}</b>.</li><li>Se pagar e ganhar, vai para <b>${cash(m.win)}</b>: você ganha só <b>${cash(m.gain)}</b>.</li><li>Então precisa vencer <b>${p0(m.need)}</b> das vezes.</li></ol><p><b class="ask">Pergunta:</b> ${name} vence ${p0(m.need)} das vezes contra as ${num(m.range,0)}% melhores mãos dele, aproximadamente?</p>`}</section>`
}
function mathBox(){
 const m=handMath(spot),name=cells[spot.h].name,d=m.ev-m.fold
 if(!m.push){const price=chipPrice(spot),p0=x=>num(100*x,Math.round(100*m.eq)===Math.round(100*m.need)?1:0)+'%';return `<section><h2>A conta desta mão</h2><small>Em um SNG com $100 em prêmios</small>
 <div class="outs"><span><small>Fold</small><b>${cash(m.fold)}</b></span><span><small>Call e perde</small><b class="neg">${cash(m.lose)}</b></span><span><small>Call e ganha</small><b class="green">${cash(m.win)}</b></span></div>
 <ol class="steps"><li><b>Quanto preciso vencer?</b> Arrisco ${cash(m.risk)} para ganhar ${cash(m.gain)}.<span class="calc">${num(m.risk)} ÷ (${num(m.risk)} + ${num(m.gain)}) = ${p0(m.need)}</span></li><li><b>Quanto eu venço?</b> ${name} vence cerca de ${p0(m.eq)} contra o range dele (${num(m.range,0)}% das mãos), já contando empates.</li><li><b>Comparo:</b> ${p0(m.eq)} é ${d>0?'mais':'menos'} que ${p0(m.need)}, então o certo é <b class="green">${d>0?'call':'fold'}</b>.</li></ol>
 <div class="meter" role="img" aria-label="Você vence ${p0(m.eq)} e precisa de ${p0(m.need)}"><i class="${d>0?'':'low'}" style="width:${100*m.eq}%"></i><u style="left:${100*m.need}%"></u></div><div class="row"><small>Você vence ${p0(m.eq)}</small><small>Precisa de ${p0(m.need)}</small></div>
 <p class="tip">${m.need-price>.02?`Só pelas fichas bastaria vencer ${p0(price)}. O ICM sobe para ${p0(m.need)} porque perder o stack custa mais do que dobrar rende.`:`Só pelas fichas seria ${p0(price)}. Aqui o ICM quase não muda o preço.`}</p></section>`}
 return `<section><h2>A conta desta mão</h2><small>Em um SNG com $100 em prêmios</small>
 <div class="outs"><span><small>Fold</small><b>${cash(m.fold)}</b></span><span><small>All-in e todos desistem</small><b class="green">${cash(m.won)}</b></span><span><small>All-in e alguém paga</small><b class="${m.avgCall<m.fold?'neg':'green'}">${m.called>.001?cash(m.avgCall):'–'}</b></span></div>
 <ol class="steps"><li><b>Quantas vezes todos desistem?</b> Cerca de ${p0(m.steal)}.</li><li><b>E quando pagam?</b> ${name} vence ${p0(m.eq)}. Na média, meu stack fica valendo ${cash(m.avgCall)}.</li><li><b>Junto os dois casos:</b><span class="calc">${p0(m.steal)} × ${num(m.won)} + ${p0(m.called)} × ${num(m.avgCall)} ≈ ${cash(m.ev)}</span></li><li><b>Comparo:</b> ${cash(m.ev)} é ${d>0?'mais':'menos'} que os ${cash(m.fold)} do fold, então o certo é <b class="green">${d>0?'all-in':'fold'}</b>.</li></ol>
 <p class="tip">${d>0?(m.avgCall<m.fold?'O lucro vem das vezes em que todos desistem. Quando pagam, você sai perdendo na média.':'Esta mão lucra mesmo quando pagam.'):'Todos desistirem não acontece o bastante para cobrir o que você perde quando pagam.'}</p></section>`
}
function showHint(){spot.hint=true;drawDrill();$('#hintbox').scrollIntoView({block:'nearest'})}
