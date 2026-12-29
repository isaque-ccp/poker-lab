// Treino adaptativo: seis habilidades (fase × all-in/call), nível por habilidade e repetição espaçada dos erros.
const skillName=k=>['','Antes da bolha','Bolha','No dinheiro'][+k[0]]+' · '+(k[1]==='p'?'all-in':'call')
const skillOf=(phase,push)=>phase+(push?'p':'c')
const skillData=(st,k)=>(st.cat??={})[k]??={n:0,ok:0,lvl:2,run:0,last:[]}
// EV médio perdido por mão. Com poucas mãos, pesa o histórico antigo da fase e as mãos reais importadas.
function skillLoss(st,k,real={}){
 const d=st.cat?.[k],old=st.by?.[k[0]],base=old?.n>=3?Math.min(1.5,old.loss/old.n):.3,r=real[k]||{n:0,loss:0},rn=Math.min(r.n,20)
 return (base*4+(d?.last||[]).reduce((a,b)=>a+b,0)+(r.n?r.loss/r.n*rn:0))/(4+(d?.last.length||0)+rn)
}
function skillWeights(st,keys,real){
 const w=keys.map(k=>skillLoss(st,k,real)+.05),t=w.reduce((a,b)=>a+b,0)
 return w.map(x=>.7*x/t+.3/keys.length)
}
function pickSkill(st,keys,real,rnd=Math.random){let x=rnd();const w=skillWeights(st,keys,real);for(let i=0;i<keys.length;i++)if((x-=w[i])<=0)return keys[i];return keys[keys.length-1]}
// Sobe após 3 acertos seguidos, desce após 2 erros seguidos.
function gradeSkill(st,k,loss,repeat,go){
 const d=skillData(st,k);d.n++;if(loss&&go!=null)d[go?'wide':'tight']=(d[go?'wide':'tight']||0)+1;if(!loss)d.ok++;d.last.push(Math.min(3,loss));if(d.last.length>20)d.last.shift()
 if(repeat)return
 d.run=loss?Math.min(0,d.run)-1:Math.max(0,d.run)+1
 if(d.run>=3){d.lvl=Math.min(5,d.lvl+1);d.run=0}else if(d.run<=-2){d.lvl=Math.max(1,d.lvl-1);d.run=0}
}
const dueRepeat=st=>(st.reps||[]).filter(r=>r.due<=st.n).sort((a,b)=>a.due-b.due)[0]
// Um erro volta após 4 mãos; acertando, volta após 12 e depois sai da fila.
function gradeRepeat(st,s,loss){
 st.reps??=[];const i=s.rep==null?-1:st.reps.findIndex(r=>r.rep===s.rep)
 if(i<0){if(loss)st.reps.push({rep:st.repId=(st.repId||0)+1,stacks:s.stacks,ante:s.ante,sb:s.sb||.5,pay:s.pay,p:s.p,me:s.me,hand:s.h,cards:s.cards,step:0,due:st.n+4});if(st.reps.length>40)st.reps.shift();return}
 const r=st.reps[i];if(loss){r.step=0;r.due=st.n+4}else if(r.step)st.reps.splice(i,1);else{r.step=1;r.due=st.n+12}
}
// Nível maior = mãos mais próximas da indiferença. Sorteia antes o lado certo, para fold não virar resposta padrão.
function pickHand(diff,counts,lvl,rnd=Math.random){
 const side=go=>diff.map((d,i)=>[Math.abs(d),i,d>0]).filter(x=>x[0]>=.05&&x[2]===go).sort((a,b)=>a[0]-b[0])
 let a=side(true),b=side(false);if(rnd()<.5)[a,b]=[b,a];if(a.length<4)a=b;if(a.length<4)return null
 const [lo,hi]=[[.45,.8],[.3,.6],[.15,.45],[.05,.3],[0,.18]][lvl-1],s=Math.floor(lo*a.length),pool=a.slice(s,Math.max(s+3,Math.ceil(hi*a.length))).flatMap(([,i])=>Array(counts[i]).fill(i))
 return pool[Math.floor(rnd()*pool.length)]
}
