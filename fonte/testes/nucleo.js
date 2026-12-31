const fs=require('fs'),assert=require('assert'),path=require('path'),F=path.join(__dirname,'..');require('vm').runInThisContext(['motor.js','calculo.js','historico.js','adaptativo.js'].map(f=>fs.readFileSync(path.join(F,f),'utf8')).join('\n'))
const b=fs.readFileSync(path.join(F,'equities.bin')),E=createEngine(new Uint16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))),C=createCalc(),parte=process.argv[2]
const near=(a,b,e,m)=>assert(Math.abs(a-b)<e,(m||'')+' '+a+' x '+b),all=Array(169).fill(1)
if(parte==='equity'){
 // valores conhecidos, enumeração completa dos boards
 near(C.equity({a:{hand:['As','Ah']},b:{hand:['Kd','Kc']}}).eq,.8126,.0005,'AA KK');const q=C.equity({a:{hand:['As','Ks']},b:{hand:['Qh','Qd']}});assert(q.exact);near(q.eq,.4605,.004,'AKs QQ')
 // classe x classe contra a tabela exata feita em C++ (código independente)
 for(const [x,y] of [['AKo','QQ'],['JTs','22'],['A2o','KQs'],['77','A9s'],['T9s','AA']]){const h=[...Array(169).keys()],i=h.find(k=>C.label(k)===x),j=h.find(k=>C.label(k)===y),one=k=>h.map(z=>z===k?1:0),m=C.equity({a:{range:one(i)},b:{range:one(j)},samples:600000});near(m.eq,E.versus(i,one(j)),.004,x+y);assert(!m.exact&&m.err<.002)}
 // flop: conferir com contagem manual. Flush draw com 9 outs contra trinca/par
 const fd=C.equity({a:{hand:['Ah','2h']},b:{hand:['Ks','Kd']},board:['Kh','7h','3c','9s']});assert(fd.exact);near(fd.eq,7/44,1e-9,'flush draw no turn, 2 outs dobram a mesa')
 const r=C.equity({a:{hand:['Qs','Qd']},b:{range:all},board:['Qh','7c','2d']});assert(r.exact);assert(r.eq>.94)
 assert.equal(C.equity({a:{hand:['As','Kd']},b:{hand:['As','Qd']}}),null);near(C.equity({a:{range:all},b:{range:all}}).eq,.5,.003)
 const rv=C.equity({a:{hand:['As','Kd']},b:{hand:['Ah','Kc']},board:['Qs','Js','Ts','2d','3c']});assert.equal(rv.tie,1)
}
if(parte==='avaliador'){
 const cat=t=>C.catOf(C.evalCards(t.split(' ').map(C.card)));for(const [t,k] of [['As Ks Qs Js Ts 2d 3c',8],['Ah 2h 3h 4h 5h Kd Kc',8],['9s 9h 9d 9c 2s 3d 4c',7],['9s 9h 9d 2c 2s 3d 3c',6],['9s 9h 9d 2c 2s 2d 3c',6],['As 9s 7s 4s 2s Kd Kc',5],['Ah 2c 3d 4s 5h Kd Kc',4],['9s 9h 9d 2c 4s 7d Kc',3],['9s 9h 4d 4c 2s 2d Kc',2],['9s 9h 4d 3c 2s Jd Kc',1],['9s 7h 4d 3c 2s Jd Kc',0]])assert.equal(cat(t),k,t)
 // frequências oficiais das mãos de 5 cartas
 const f=Array(9).fill(0),m=[0,0,0,0];for(let a=0;a<48;a++)for(let b=a+1;b<49;b++)for(let c=b+1;c<50;c++)for(let d=c+1;d<51;d++)for(let e=d+1;e<52;e++)f[C.catOf(C.evalCards([a,b,c,d,e]))]++
 assert.deepEqual(f,[1302540,1098240,123552,54912,10200,5108,3744,624,40])
}
if(parte==='ranges'){
 const n=w=>w.reduce((s,x,i)=>s+x*C.count(i),0),p=t=>{const r=C.parseRange(t);assert.deepEqual(r.bad,[],t);return n(r.w)}
 for(const [t,v] of [['22+',78],['AKs',4],['AKo',12],['AK',16],['A2s+',48],['KTo+',36],['99-66',24],['A5s-A2s',16],['aks, 1010',10],['100%',1326],['AA:0.5',3],['KQ+',16]])near(p(t),v,1e-9,t)
 assert.deepEqual(C.parseRange('AK, xx, A9z').bad,['xx','A9z'])
 for(let k=0;k<400;k++){const w=Array.from({length:169},()=>Math.random()<.5?0:Math.random()<.8?1:Math.round(Math.random()*100)/100),r=C.parseRange(C.formatRange(w));assert.deepEqual(r.bad,[]);r.w.forEach((x,i)=>near(x,w[i],1e-9,C.label(i)))}
 const m=C.boardMix(all,['Ks','8h','3d']),g=Object.fromEntries(m.rows.map(x=>[x.n,x.v]));assert.equal(m.total,1176);assert.equal(g['Trinca'],9);assert.equal(g['Dois pares'],27);assert.equal(g['Overpair'],6);assert.equal(g['Top pair'],3*40);near(m.rows.reduce((s,x)=>s+x.v,0),1176,1e-9)
 const pr=Object.fromEntries(C.boardMix(all,['Ks','Kh','3d']).rows.map(x=>[x.n,x.v]));assert.equal(pr['Quadra'],1);assert.equal(pr['Full house'],2*3+3);assert.equal(pr['Trinca'],2*(49-2-3));assert.equal(pr['Dois pares'],0)
 const e=C.ev;near(e.need(5,15),.25,1e-9);near(e.call(5,15,.25),0,1e-9);near(e.bluff(10,5),1/3,1e-9);near(e.mdf(10,10),.5,1e-9);near(e.outs(9,2),.3497,1e-4);near(e.outs(9,1),9/46,1e-9);const f=e.shoveNeed(3,10,10,.35);near(e.shove(3,10,10,f,.35),0,1e-9)
 // Harville conferido à mão: 5000/3000/2000, 50/30/20
 const v=E.icm([5000,3000,2000],[50,30,20]);near(v[0],38.392857,1e-5);near(v.reduce((a,b)=>a+b),100,1e-9)
}
if(parte==='historico'){
 const D=process.argv[3];let hands=0,bad=0
 for(const f of fs.readdirSync(D))for(const h of parseStars(fs.readFileSync(path.join(D,f),'utf8'))){const c=compactHand(h);if(!c)continue;hands++;const s=handState(c,1e9),a=c.st.reduce((x,y)=>x+y,0),z=s.st.reduce((x,y)=>x+y,0);const okPot=Math.abs(s.pot)<.01,neg=s.st.some(x=>x<-.01);if(Math.abs(a-z)>.01||!okPot||neg){bad++;if(bad<9)console.log(f.slice(0,24),h.id,'antes',a,'depois',z,'pote',s.pot,neg)}for(let k=0;k<=c.line.length;k++){const q=handState(c,k);assert(Math.abs(q.st.reduce((x,y)=>x+y,0)+q.bet.reduce((x,y)=>x+y,0)+q.pot-a)<.01)}}
 console.log('mãos',hands,'que não fecham',bad);const don=parseStars(fs.readFileSync(path.join(D,'28.txt'),'utf8')).map(compactHand).filter(Boolean);console.log(JSON.stringify(handStats(don).all));assert(hands>600&&bad===0)
}
if(parte==='decisoes'){
 const D=process.argv[3],files=fs.readdirSync(D).map(f=>fs.readFileSync(path.join(D,f),'utf8')),L=h=>[...Array(169).keys()].find(k=>C.label(k)===h),order=[...Array(169).keys()].sort((a,b)=>E.versus(b,all)-E.versus(a,all))
 // 1. As decisões simples saem iguais às do leitor antigo, que usa outro caminho
 let same=0,extra=0;for(const t of files){const r=readStars([t],20),M=new Map(parseStars(t).filter(h=>h.tid).map(h=>compactHand(h,true)).filter(Boolean).map(h=>[h.id,{...h,tour:r.meta[h.tid]}]))
  const mine=new Map([...M.values()].flatMap(h=>decide(h,20).spots.map(s=>[s.id+'|'+s.k,s]))),first=new Map();for(const s of mine.values())if(!first.has(s.id))first.set(s.id,s)
  for(const o of r.spots){const s=first.get(o.id);assert(s&&!s.bets,o.id);for(const k of ['stacks','ante','sb','p','me','go','hand','cards','auto','pool'])assert.deepEqual(s[k],o[k],o.id+' '+k);same++}
  for(const s of [...M.values()].flatMap(h=>decide({...h,tour:undefined},25).spots))if(s.bets){extra++;assert(s.who.includes(s.p)===false&&(s.p===s.me||s.who.includes(s.me)));assert(s.bets.every((b,i)=>b<=s.stacks[i]+.01&&b>=0));assert(s.heir.length&&!s.heir.includes(s.p),s.id)}}
 console.log('iguais',same,'novas',extra);assert(same>30&&extra>50)
 // 2. SB contra BB pelo caminho novo dá o mesmo que o caminho antigo
 const base={stacks:[14,9,8,12],ante:'0',sb:.5,payouts:[50,30,20],mode:'icm'},a=E.solve({...base,from:2},300).games[2],b=E.solve({...base,p:2,bets:[0,0,.5,1],who:[3],heir:[3]},300).games[2]
 for(let h=0;h<169;h++){near(a.push[h],b.push[h],1e-9);near(a.callEV[0][h],b.callEV[0][h],1e-9)}near(a.fold,b.fold,1e-9)
 // 3. All-in depois de um raise, conferido com simulação independente
 const R=C.topPct(20,order),K=C.topPct(8,order),s={...base,stacks:[20,15,18,12],p:3,bets:[2,0,.5,1],who:[0],heir:[0],prior:{0:R},locks:{'3-0':K}},g=E.solve(s,50).games[3],I=x=>E.icm(x,[50,30,20]),lose=I([20+12+.5,15,17.5,0])[3],win=I([8,15,17.5,24.5])[3],tie=I([20.25,15,17.5,12.25])[3],won=I([18,15,17.5,14.5])[3]
 near(g.fold,I([21.5,15,17.5,11])[3],1e-9,'fold')
 for(const c of ['AKo','77','KTs','A5s','T9s']){const h=L(c),one=Array(169).fill(0);one[h]=1;const calls=K.map((x,i)=>x*R[i]),q=C.equity({a:{range:one},b:{range:calls},samples:500000})
  // chance de call com remoção de cartas, contada combo a combo
  const mineC=C.byClass[h],n=w=>{let z=0;for(const m of mineC)for(let k=0;k<169;k++)if(w[k])for(const o of C.byClass[k]){const x=C.combos[m].slice(0,2),y=C.combos[o].slice(0,2);if(!x.some(v=>y.includes(v)))z+=w[k]}return z},f=n(calls)/n(R)
  near(g.push[h],(1-f)*won+f*(q.win*win+q.tie*tie+(1-q.win-q.tie)*lose),.06,c)}
 // Raiser preso ao pote: J7s não pode virar all-in só porque os outros "isolariam" o raiser
 const jh=['Seat 1: a (1555 in chips)','Seat 2: b (3110 in chips)','Seat 3: Hero (676 in chips)','Seat 4: d (656 in chips)','Seat 5: e (1352 in chips)','Seat 6: f (1855 in chips)'],J=decide(compactHand(parseStars(`PokerStars Hand #1: Tournament #2, $1+$1 USD Hold'em No Limit - Level IV (50/100) - 2026/01/01 1:00:00 ET\nTable '2 1' 9-max Seat #4 is the button\n${jh.join('\n')}\ne: posts small blind 50\nf: posts big blind 100\n*** HOLE CARDS ***\nDealt to Hero [7c Jc]\na: calls 100\nb: raises 200 to 300\nHero: folds\nd: folds\ne: folds\nf: folds\na: folds\n*** SUMMARY ***`)[0],true)).spots[0],Jg=E.solve({...J,payouts:[50,30,20],mode:'icm',prior:Object.fromEntries(Object.entries(J.prior).map(([i,p])=>[i,C.topPct(p,order)]))},300).games[J.p];assert.equal(J.who[0],1);assert(Jg.push[J.hand]<Jg.fold,'J7s');const w=Jg.shove.reduce((a,x,i)=>a+x*C.count(i),0)/13.26;console.log('range por cima do raise',w.toFixed(1));assert(w<30)
 // 4. KTs que pagou o all-in do BB: preço por ICM feito à mão
 const kt={...base,stacks:[18.74,9.09,16.52,18.55,10.67,33.28,12.6,15.55],p:7,bets:[2,0,0,0,0,0,.5,1],who:[0],heir:[0],prior:{0:C.topPct(13,order)}},G=E.solve(kt,200).games[7],i=L('KTs'),need=100*(G.callFold[0][i]-G.out[0][0])/(G.out[0][2]-G.out[0][0]);near(need,48.1,.1,'KTs');console.log('KTs precisa',need.toFixed(1),'vence',(100*G.callEq[0][i]).toFixed(1),'diferença',(G.callEV[0][i]-G.callFold[0][i]).toFixed(2));assert(G.callEV[0][i]<G.callFold[0][i])
}
if(parte==='entrada'){
 // Raise pequeno, limp e call para ver o flop, contra as tabelas de 25 BB, que saem de outro programa (solver/preflop.js)
 const P=JSON.parse(fs.readFileSync(path.join(F,'dados/preflop.json'),'utf8'))[25],cal=JSON.parse(fs.readFileSync(path.join(F,'dados/calibracao.json'),'utf8')),L=n=>[...Array(169).keys()].find(i=>C.label(i)===n)
 const base={stacks:Array(9).fill(25),ante:'0',sb:.5,mode:'chip',payouts:[1]},blind=i=>i===8?1:i===7?.5:0,rms=(v,t,i)=>Math.sqrt(v.reduce((s,x,h)=>s+C.count(h)*(x-25+blind(i)-t[h])**2,0)/1326)
 const pay=(i,j,extra={})=>{const g=P.resp[i+'-'+j],bets=Array(9).fill(0).map((_,k)=>blind(k));bets[i]=g.o;return E.entry({...base,p:j,bets,who:[...Array(9).keys()].filter(x=>x===i||x>j),heir:[i],prior:{[i]:P.open[i].r},play:{what:'call',to:g.o,range:g.s[1],cal},...extra})}
 for(const i of [0,3,5,6,7]){const o=P.open[i],e=rms(E.entry({...base,p:i,play:{what:'raise',to:o.size,range:o.r,cal}}),o.ev,i);console.log('abrir da posição',i,'difere',e.toFixed(2),'BB');assert(e<.25)}
 // No BB o call fecha a ação: as duas contas têm que dar o mesmo
 for(const i of [0,3,6,7]){const e=rms(pay(i,8),P.resp[i+'-8'].ev[1],8);assert(e<.02,'call do BB '+i+' '+e)}
 // SB completa e o BB só pode dar check ou all-in: mão melhor vale mais, e nenhuma perde mais que o stack
 const limp=E.entry({...base,stacks:[12,12],p:0,play:{what:'limp',to:1,range:C.topPct(50,[...Array(169).keys()].sort((a,b)=>E.versus(b,all)-E.versus(a,all))),cal}});assert(limp.every(x=>x>10.5&&x<24));assert(limp[L('AA')]>limp[L('TT')]&&limp[L('TT')]>limp[L('T9s')]&&limp[L('T9s')]>limp[L('72o')])
 // Dois adversários no flop: sem nota
 const m=Array(9).fill(0).map((_,k)=>blind(k));m[2]=m[4]=2;assert.equal(E.entry({...base,p:8,bets:m,who:[2,4],heir:[2],prior:{2:all,4:all},play:{what:'call',to:2,range:all,cal}}),null)
}
process.on('exit',c=>console.log(parte,c?'FALHOU':'OK'))
if(parte==='preflop'){
 // Tabelas pré-flop: somas, ordem entre posições e estratégia coerente com o valor de cada jogada
 const P=JSON.parse(fs.readFileSync(path.join(F,'dados/preflop.json'),'utf8')),pc=w=>w.reduce((s,x,i)=>s+x*C.count(i),0)/13.26,ix=n=>[...Array(169).keys()].find(i=>C.label(i)===n)
 for(const S in P){const {open,resp}=P[S],ab=open.map(o=>pc(o.r));assert(ab[0]>6&&ab[0]<18&&ab[6]>30&&ab[6]<55,S+' '+ab);for(let i=1;i<7;i++)assert(ab[i]>ab[i-1]-.6,S+' ordem '+ab)
  for(const o of open){assert(o.r[ix('AA')]>.99);o.r.forEach((x,h)=>assert(x<.9||o.ev[h]>-.05,S+' abre com prejuízo '+C.label(h)))}assert(open[3].r[ix('72o')]===0)
  let perda=0,n=0;for(const k in resp){const g=resp[k];for(let h=0;h<169;h++){near(g.s.reduce((a,x)=>a+x[h],0),1,.011,S+k);const e=g.ev.map(x=>x[h]);perda+=C.count(h)*(Math.max(...e)-g.s.reduce((a,x,q)=>a+x[h]*e[q],0));n+=C.count(h)}assert(g.s[0][ix('AA')]<.01);for(const v of [g.v3,g.vj])if(v){for(let h=0;h<169;h++)near(v.reduce((a,x)=>a+x[h],0),1,.011,S+k+' v')}}assert(perda/n<.01,S+' perda '+perda/n)
  const paga=k=>100-pc(resp[k].s[0]);assert(paga('6-8')>paga('3-8')&&paga('3-8')>paga('0-8'),S+' defesa do BB');console.log(S+' BB',ab.map(x=>x.toFixed(0)).join(' '),'| BB x BTN defende',paga('6-8').toFixed(0)+'%, x UTG',paga('0-8').toFixed(0)+'%')}
}
if(parte==='posflop'){
 // O texto que diz o que a mão tem, e o solver do app contra uma conta feita à mão
 const base=fs.readFileSync(path.join(F,'pos-flop.js'),'utf8'),ini=base.slice(0,base.indexOf('const actName'));const ranks='AKQJT98765432',suitKeys='shdc',handIndex=()=>0,calc=C;const $=()=>({textContent:''})
 const describe=new Function('ranks','suitKeys','handIndex','calc','$','seatNames','pos9',ini.replace(/^let postW[\s\S]*?(?=^\/\/ O que a mão tem)/m,'')+';return describe')(ranks,suitKeys,handIndex,calc,$,()=>[],[])
 for(const [h,b,t] of [['As Kd','Kh 7c 2d','Top pair'],['Ah Ad','Kh 7c 2d','Overpair'],['7h 6h','Kh 7c 2d','Par do meio'],['Ah Kh','Qh 7h 2d','Carta alta + flush draw'],['9h 8d','7c 6s 2d','Carta alta + sequência aberta'],['9h 8d','7c 5s 2d','Carta alta + sequência com uma carta no meio'],['Ah 2d','Kh Kc 7d','Só o par da mesa'],['7h 7d','Kh 7c 2d','Trinca'],['5h 5d','Kh 7c 6d','Par na mão, abaixo da mesa'],['Ah Kd','Qs Js Td 4c 2c','Sequência'],['3h 2d','Qs Js Td 9c 8c','Sequência (da mesa)']]){assert.equal(describe(h.split(' '),b.split(' ')).t,t,h+' em '+b)}
 const createPost=new Function(fs.readFileSync(path.join(F,'motor-pos.js'),'utf8')+';return createPost')();(async()=>{const P=await createPost(fs.readFileSync(path.join(F,'solver/solver.wasm')))
  // River, pote 100, stack 100. Um lado tem nuts ou nada (metade cada); o outro, uma mão que só ganha do nada. Aposta de 66: blefe/valor = 66/166, paga 100/166.
  const n=P.num,cx=(a,b)=>{a=n(a);b=n(b);if(a>b)[a,b]=[b,a];return a*(101-a)/2+b-1},z=()=>new Float32Array(1326),oop=z(),ip=z();ip[cx('Ah','Kh')]=1;ip[cx('5c','4c')]=1;oop[cx('Jd','Jc')]=1
  const e=P.solve({board:['Qh','Jh','Th','2s','3d'],pot:1000,stack:660,agg:1,oop,ip,iter:1000,target:.0005});assert(e>=0&&e<=.01,'erro '+e)
  let r=P.node([]);const h=[];while(r.a.length===1||r.j===0&&r.a[0][0]===1){h.push(0);r=P.node(h)}const bet=r.a.findIndex(a=>a[0]>=3),v=r.ids.indexOf(cx('Ah','Kh')),b=r.ids.indexOf(cx('5c','4c'));near(r.s[bet][v],1,.02,'nuts apostam');near(r.s[bet][b],660/1660,.03,'blefe');const c=P.node([...h,bet]);near(c.s[1][0],1000/1660,.03,'defesa')
  console.log('solver no river: blefa',r.s[bet][b].toFixed(3),'(conta 0.398), paga',c.s[1][0].toFixed(3),'(conta 0.602)')})().catch(e=>{console.log(e.message);process.exit(1)})
}
