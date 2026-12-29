// Leitor de históricos do PokerStars (inglês). Devolve só o necessário para avaliar a primeira decisão pré-flop.
function parseStars(text){
 const hands=[],chips=s=>+s.replace(/,/g,'')
 for(const block of text.replace(/\r/g,'').split(/(?=PokerStars (?:Hand|Game) #\d+:)/)){
  const head=block.match(/^PokerStars (?:Hand|Game) #(\d+): *(?:Zoom )?(?:Tournament #(\d+),)?(.*)/);if(!head)continue
  const h={id:head[1],tid:head[2]||null,seats:[],posts:[],acts:[],hero:null,cards:null}
  const lv=head[3].match(/\(([\d.,]+)\/([\d.,]+)\)/),date=head[3].match(/\d{4}\/\d\d\/\d\d/),buy=head[3].match(/([$€£₹])([\d.]+)((?:\+[$€£₹]?[\d.]+)+)/)
  h.nlh=/Hold'em No Limit/.test(head[3])&&!/Omaha|6\+ ?Hold/.test(head[3]);h.date=date?date[0].split('/').reverse().join('/'):''
  if(lv){h.sb=chips(lv[1]);h.bb=chips(lv[2])}
  if(buy){const parts=[+buy[2],...buy[3].split('+').filter(Boolean).map(x=>+x.replace(/[^\d.]/g,''))];h.cur=buy[1];h.prize=parts[0];h.ko=parts.length>2}
  const lines=block.split('\n'),cut=lines.findIndex(l=>l.startsWith('*** HOLE CARDS')),end=lines.findIndex((l,i)=>i>cut&&l.startsWith('*** '))
  for(const l of lines.slice(1,cut<0?0:cut)){let m
   if(m=l.match(/^Table '(.*)'(?: (\d+)-max)?/)){h.table=m[1];h.max=+m[2]||0}
   else if(m=l.match(/^Seat (\d+): (.*) \(([\d.,]+) in chips(, .*bounty)?\)(.*)$/)){if(m[4])h.ko=true;if(/moved from another/.test(m[5]))h.moved=true;if(!/out of hand/.test(m[5]))h.seats.push({n:+m[1],name:m[2],stack:chips(m[3])})}
  }
  const names=h.seats.map(s=>s.name).sort((a,b)=>b.length-a.length)
  const who=l=>names.find(n=>l.startsWith(n+': '))
  for(const l of lines.slice(1,cut<0?0:cut)){const n=who(l),m=n!=null&&l.slice(n.length+2).match(/^posts (?:the )?(ante|small blind|big blind|small & big blinds) \D?([\d.,]+)/);if(m)h.posts.push({name:n,k:m[1],v:chips(m[2])})}
  for(const l of lines.slice(cut+1,end<0?undefined:end)){
   const d=l.match(/^Dealt to (.*) \[(\w\w) (\w\w)\]/);if(d){h.hero=d[1];h.cards=[d[2],d[3]];continue}
   const n=who(l);if(n==null)continue
   const m=l.slice(n.length+2).match(/^(folds|checks|calls|bets|raises)(?: \D?([\d.,]+))?(?: to \D?([\d.,]+))?/);if(m)h.acts.push({name:n,k:m[1],to:m[3]?chips(m[3]):0,allin:/all-in/.test(l)})
  }
  h.line=[];h.board=[];h.won=[];h.back=[];h.shown=[];let st=0
  for(const l of cut<0?[]:lines.slice(cut+1)){
   if(l.startsWith('*** ')){if(l.startsWith('*** SUMMARY'))break;const k=['FLOP','TURN','RIVER'].findIndex(x=>l.startsWith('*** '+x+' ***'));if(k>=0){st=k+1;h.board=[...l.matchAll(/\b([2-9TJQKA][shdc])\b/g)].map(x=>x[1])}continue}
   let m;if(m=l.match(/^Uncalled bet \(\D?([\d.,]+)\) returned to (.*)$/)){h.back.push({name:m[2],v:chips(m[1]),at:h.line.length});continue}
   const col=names.find(n=>l.startsWith(n+' collected '));if(col!=null&&(m=l.slice(col.length).match(/^ collected \D?([\d.,]+) from/))){h.won.push({name:col,v:chips(m[1])});continue}
   const n=who(l);if(n==null)continue;const x=l.slice(n.length+2)
   if(m=x.match(/^(folds|checks|calls|bets|raises)(?: \D?([\d.,]+))?(?: to \D?([\d.,]+))?/))h.line.push({s:st,name:n,k:m[1],v:m[2]?chips(m[2]):0,to:m[3]?chips(m[3]):0,allin:/all-in/.test(x)})
   else if(m=x.match(/^shows \[(\w\w) (\w\w)\]/))h.shown.push({name:n,cards:[m[1],m[2]]})
  }
  const eq=[...block.matchAll(/finished the tournament in 1st place and received/g)].length;if(eq>1)h.equal=eq
  hands.push(h)
 }
 return hands
}
// Traduz a mão para um spot do motor, ou informa por que ela fica de fora.
function starsSpot(h,maxBB=15){
 const no=skip=>({skip})
 if(!h.nlh)return no('Outra modalidade');if(!h.hero||!h.bb)return no('Mão incompleta')
 const bbp=h.posts.filter(p=>p.k==='big blind'),sbp=h.posts.filter(p=>p.k==='small blind')
 if(bbp.length!==1||sbp.length!==1||h.posts.some(p=>p.k==='small & big blinds'))return no('Blinds fora do padrão')
 const s=[...h.seats].sort((a,b)=>a.n-b.n),b=s.findIndex(x=>x.name===bbp[0].name),order=[...s.slice(b+1),...s.slice(0,b+1)],n=order.length
 if(n<2||n>10||order[n-2].name!==sbp[0].name)return no('Blinds fora do padrão')
 const me=order.findIndex(x=>x.name===h.hero);if(me<0)return no('Mão incompleta')
 const antes=h.posts.filter(p=>p.k==='ante'),top=Math.max(0,...antes.map(p=>p.v));let ante='0'
 if(antes.length===1&&n>2){if(antes[0].name===bbp[0].name&&top===h.bb)ante='bb';else return no('Ante fora do padrão')}else if(top)ante=String(+(top/h.bb).toFixed(4))
 const live=order.map((x,i)=>x.stack-(ante==='bb'?(i===n-1?h.bb:0):top)),bb=x=>x/h.bb
 let p=-1,go=null
 for(const a of h.acts){const i=order.findIndex(x=>x.name===a.name)
  if(i===me){
   if(a.k==='checks')return no('Você não enfrentou all-in')
   const eff=p<0?Math.min(order[me].stack,Math.max(...order.slice(me+1).map(x=>x.stack))):Math.min(order[me].stack,order[p].stack)
   if(bb(eff)>maxBB)return no('Stack efetivo acima de '+maxBB+' BB')
   if(a.k==='folds')go=false
   else if(p>=0)go=true
   else if(a.k==='raises'&&(a.allin||a.to>=Math.max(...live.slice(me+1))))go=true
   else return no('Você entrou sem dar all-in')
   break
  }
  if(a.k==='folds')continue
  if(p>=0)return no('Mais de um jogador no pote antes de você')
  if(a.k==='raises'&&(a.allin||a.to>=Math.max(...live.filter((_,k)=>k>i))))p=i
  else return no('Limp ou raise menor antes de você')
 }
 if(go===null)return no('Sem decisão sua')
 const R='AKQJT98765432',[x,y]=h.cards.map(c=>R.indexOf(c[0])),l=Math.min(x,y),g=Math.max(x,y),suited=h.cards[0][1]===h.cards[1][1]
 return {id:h.id,tid:h.tid,date:h.date,stacks:order.map(x=>+bb(x.stack).toFixed(2)),ante,sb:+(h.sb/h.bb).toFixed(3),p:p<0?me:p,me,go,cards:x<=y?h.cards:[h.cards[1],h.cards[0]],hand:x===y||suited?l*13+g:g*13+l,bb:h.bb}
}
function readStars(texts,maxBB=15,seen=new Set()){
 const all=new Map(),skips={},spots=[],meta={};let cash=0
 const skip=(r,n=1)=>skips[r]=(skips[r]||0)+n
 for(const h of texts.flatMap(parseStars)){if(!h.tid){cash++;continue}if(seen.has(h.id))continue;all.set(h.id,h)}
 if(cash)skip('Cash game',cash)
 const groups=new Map();for(const h of all.values()){if(!groups.has(h.tid))groups.set(h.tid,[]);groups.get(h.tid).push(h)}
 for(const hs of groups.values()){
  hs.sort((a,b)=>a.id.length-b.id.length||(a.id<b.id?-1:1))
  const max=Math.max(...hs.map(h=>h.max||Math.max(...h.seats.map(s=>s.n)))),names=new Set(hs.flatMap(h=>h.seats.map(s=>s.name))),nums=new Set(hs.map(h=>h.table)),no=(hs[0].table||'').match(/^\S+ (\d+)$/)
  if(hs.some(h=>h.moved)||names.size>max||nums.size>1||no&&no[1]!=='1'){skip('Torneio com várias mesas',hs.length);meta[hs[0].tid]={skip:'Torneio com várias mesas'};continue}
  if(hs.some(h=>h.ko)){skip('Torneio com bounty',hs.length);meta[hs[0].tid]={skip:'Torneio com bounty'};continue}
  const equal=hs.find(h=>h.equal)?.equal,auto=equal?Array(equal).fill(1).join('/'):max<=3?'100':max<=6?'65/35':'50/30/20'
  const pay=meta[hs[0].tid]={auto,max,pool:hs[0].prize&&max>3?+(hs[0].prize*max).toFixed(2):0,cur:hs[0].cur||''}
  for(const h of hs){const s=starsSpot(h,maxBB);if(s.skip)skip(s.skip);else spots.push({...s,...pay})}
 }
 return {ids:[...all.keys()],hands:all.size,tours:groups.size,spots,skips,meta}
}

// Mão compacta para replayer e estatísticas: jogadores viram posições, sem nomes.
function compactHand(h,partial=false){
 const b=h.posts.find(p=>p.k==='big blind'||p.k==='small & big blinds');if(!b||!h.nlh||!h.hero||!h.bb)return null
 const s=[...h.seats].sort((a,c)=>a.n-c.n),i=s.findIndex(x=>x.name===b.name),o=[...s.slice(i+1),...s.slice(0,i+1)],at=n=>o.findIndex(x=>x.name===n),me=at(h.hero);if(me<0||i<0)return null
 const sb=h.posts.find(p=>p.k==='small blind')
 const c={id:h.id,tid:h.tid,date:h.date,bb:h.bb,sb:h.sb,st:o.map(x=>x.stack),me,c:h.cards,dead:!sb||at(sb.name)!==o.length-2,posts:h.posts.map(p=>[at(p.name),p.k[0]==='a'?0:1,p.v]),line:h.line.map(a=>[a.s,at(a.name),a.k[0]==='f'?'f':a.k==='checks'?'x':a.k==='calls'?'c':a.k==='bets'?'b':'r',a.k==='raises'?a.to:a.v,a.allin?1:0]),board:h.board,won:h.won.map(w=>[at(w.name),w.v]),back:h.back.map(w=>[at(w.name),w.v,w.at]),shown:h.shown.map(x=>[at(x.name),x.cards])}
 // Históricos antigos omitem a devolução da aposta não paga: deduz pela maior aposta da última rodada.
 if(!c.back.length){const last=c.line.at(-1)?.[0]||0,b=c.st.map(()=>0);if(!last)for(const [p,live,v] of c.posts)if(live)b[p]+=v;for(const [z,p,a,v] of c.line)if(z===last)b[p]=a==='r'?v:a==='c'||a==='b'?b[p]+v:b[p]
  const o=[...b].sort((x,y)=>y-x),x=Math.min(o[0]-o[1],handState(c,1e9).pot);if(x>0)c.back.push([b.indexOf(o[0]),x,c.line.length])}
 return c.won.length||partial?c:null
}
// Estado da mesa depois de k ações. Com k além do fim, devolve o resultado final.
function handState(h,k){
 const st=[...h.st],bet=st.map(()=>0),out=st.map(()=>false);let pot=0,street=0,last=null
 for(const [p,live,v] of h.posts){st[p]-=v;if(live)bet[p]+=v;else pot+=v}
 const n=Math.min(k,h.line.length),sweep=()=>{for(let i=0;i<bet.length;i++){pot+=bet[i];bet[i]=0}}
 const back=i=>h.back.forEach(([p,v,at])=>{if(at===i){st[p]+=v;bet[p]-=v}})
 for(let i=0;i<n;i++){const [s,p,a,v]=h.line[i];if(s!==street){sweep();street=s}
  const add=a==='r'?v-bet[p]:a==='c'||a==='b'?v:0;st[p]-=add;bet[p]+=add;if(a==='f')out[p]=true;last=h.line[i];back(i+1)}
 const end=k>h.line.length;if(!h.line.length)back(0);if(end){sweep();street=h.board.length>=3?h.board.length-2:0;for(const [p,v] of h.won){st[p]+=v;pot-=v}}
 return {st,bet,out,pot,street,last,end,board:h.board.slice(0,street?street+2:0)}
}
function handStats(hands){
 const z=()=>({n:0,vpip:0,pfr:0,tb:0,tbo:0,limp:0,won:0}),all=z(),pos={},depth={}
 for(const h of hands){const n=h.st.length,me=h.me,pre=h.line.filter(a=>a[0]===0),mine=pre.filter(a=>a[1]===me);if(!mine.length)continue
  let raises=0,v=false,r=false,tb=false,tbo=false,limp=false,first=true
  for(const [,p,a] of pre){if(p===me){if(a==='c'||a==='r')v=true;if(a==='r')r=true;if(first){if(raises===1){tbo=true;tb=a==='r'}if(!raises&&a==='c'&&me!==n-1)limp=true;first=false}}if(a==='r')raises++}
  const e=Math.min(h.st[me],Math.max(...h.st.filter((_,i)=>i!==me)))/h.bb,dk=e<=10?'Até 10 BB':e<=20?'10 a 20 BB':e<=40?'20 a 40 BB':'Mais de 40 BB',pk=h.dead?'Sem SB':(n>9?['EP','EP','EP','MP','LJ','HJ','CO','BTN','SB','BB']:['EP','EP','EP','LJ','HJ','CO','BTN','SB','BB'].slice(9-n))[me]
  for(const o of [all,pos[pk]??=z(),depth[dk]??=z()]){o.n++;o.vpip+=v;o.pfr+=r;o.tb+=tb;o.tbo+=tbo;o.limp+=limp}
 }
 return {all,pos,depth}
}

// Todas as decisões pré-flop da mão, prontas para o motor. Devolve {spots,skip}: skip explica por que não há cálculo.
// go: true (all-in ou call de all-in), false (fold) ou null (entrou sem all-in: mostramos o range, sem dar nota).
const openPct=(i,n,kind)=>{const after=n-1-i;return kind==='l'?(after===1?50:30):[15,40,40,28,21,17][after]??13}
function decide(h,maxBB=20){
 const n=h.st.length,me=h.me,spots=[],why=[],done=()=>({spots,skip:spots.length?'':why[0]||'Sem decisão sua'}),bb=x=>+(x/h.bb).toFixed(2)
 if(h.tour?.skip){why.push(h.tour.skip);return done()}
 const blinds=h.posts.filter(p=>p[1]),antes=h.posts.filter(p=>!p[1]),top=Math.max(0,...antes.map(a=>a[2]))
 if(h.dead||n<2||blinds.length!==2){why.push('Blinds fora do padrão');return done()}
 let ante='0';if(antes.length===1&&n>2){if(antes[0][0]===n-1&&top===h.bb)ante='bb';else{why.push('Ante fora do padrão');return done()}}else if(top)ante=String(+(top/h.bb).toFixed(4))
 const live=h.st.map((x,i)=>x-(ante==='bb'?(i===n-1?h.bb:0):top)),bet=h.st.map(()=>0),out=h.st.map(()=>false),ins={};for(const [i,,v] of blinds)bet[i]+=v
 const cyc=p=>Array.from({length:n-1},(_,k)=>(p+1+k)%n).filter(i=>!out[i])
 const [x,y]=h.c.map(c=>'AKQJT98765432'.indexOf(c[0])),lo=Math.min(x,y),hi=Math.max(x,y),same=h.c[0][1]===h.c[1][1]
 const base={id:h.id,tid:h.tid,date:h.date,stacks:h.st.map(bb),ante,sb:+(h.sb/h.bb).toFixed(3),me,cards:x<=y?h.c:[h.c[1],h.c[0]],hand:x===y||same?lo*13+hi:hi*13+lo,bb:h.bb,auto:'50/30/20',max:n,pool:0,cur:'',...h.tour}
 // Quem já entrou responde primeiro: como só há um call no modelo, deixá-lo por último faria os outros pagarem só para tirá-lo do pote.
 const rank=i=>i===last?0:ins[i]?1:2,table=p=>({p,bets:bet.map(bb),who:cyc(p).sort((a,b)=>rank(a)-rank(b)),heir:last>=0?[last]:[...new Set([...Object.keys(ins).map(Number),n-1])].filter(i=>i!==p&&!out[i]),prior:Object.fromEntries(Object.entries(ins).filter(([i])=>!out[i]).map(([i,k])=>[i,openPct(+i,n,k)]))})
 let last=-1,shove=null,multi=false
 for(let k=0;k<h.line.length&&!h.line[k][0];k++){const [,i,a,v,allin]=h.line[k],most=Math.max(...bet),others=cyc(i),first=!Object.keys(ins).length
  if(i===me){
   const what=a==='f'?'fold':a==='x'?'check':a==='c'?(shove?'call':first?'limp':'call'):allin||v>=Math.max(...others.map(j=>live[j]))?'allin':'raise',add={...base,k,what,to:bb(a==='r'?v:bet[i]+(a==='c'?v:0))}
   // Uma aposta que já cobre o seu stack equivale a um all-in para você.
   let s=shove;if(!s&&!first&&a!=='x'&&most>=live[me]){const p=last>=0?last:+Object.keys(ins)[0];s={...table(p),lock:openPct(p,n,ins[p]),heir:[cyc(p)[0]]};delete s.prior[p]}
   if(s){const eff=bb(Math.min(h.st[me],h.st[s.p]));if(multi)why.push('Três ou mais jogadores no pote');else if(eff>maxBB)why.push('Stack efetivo acima de '+maxBB+' BB');else spots.push({...add,...s,...(s.bets&&ins[me]?{who:s.who.filter(i=>!out[i])}:{}),go:a!=='f'})}
   else if(a==='x'||most<=bet[me])why.push('Você podia dar check no BB')
   else{const eff=bb(Math.min(h.st[me],Math.max(...others.map(j=>h.st[j]))))
    if(eff>maxBB)why.push('Stack efetivo acima de '+maxBB+' BB');else spots.push({...add,...(first?{p:me}:table(me)),go:what==='fold'?false:what==='allin'?true:null})}
  }
  if(a==='f'){out[i]=true;continue}
  if(shove){multi=true}
  else if(a==='r'&&(allin||v>=Math.max(...others.map(j=>live[j]))))shove=first?{p:i}:table(i)
  if(a==='x')continue
  if(a==='r'){bet[i]=v;last=i}else bet[i]+=v
  ins[i]=a==='r'?'r':ins[i]||'l'
 }
 return done()
}
