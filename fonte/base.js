const $=s=>document.querySelector(s),ranks='AKQJT98765432',suits='♠♥♦♣',suitKeys='shdc',colors=['#1a2433','#d6344a','#2266c6','#10815f'],main=$('main')
const names=['Início','ICM','Ranges','Trainer','Calculadoras','Revisor','Academia'],navOrder=[0,6,3,1,2,4,5]
const calc=createCalc(),store={get(k,d){try{return JSON.parse(localStorage['pokerlab_'+k])??d}catch{return d}},set(k,v){try{localStorage['pokerlab_'+k]=JSON.stringify(v);return true}catch{return false}}}
const cells=Array.from({length:169},(_,i)=>{const a=Math.floor(i/13),b=i%13,l=Math.min(a,b),h=Math.max(a,b);return {name:calc.label(i),n:a===b?6:a<b?4:12,l,h,s:a<b}})
const deck=[...suitKeys].flatMap(s=>[...ranks].map(r=>r+s)),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const pretty=c=>c[0]+suits[suitKeys.indexOf(c[1])],suitColor=c=>colors[suitKeys.indexOf(c[1])]
const cards=cs=>'<div class="cards">'+cs.map(c=>`<span class="slot" style="--s:${suitColor(c)}">${c[0]}<br>${suits[suitKeys.indexOf(c[1])]}</span>`).join('')+'</div>'
const minis=cs=>'<span class="mini">'+cs.map(c=>`<i style="color:${suitColor(c)}">${pretty(c)}</i>`).join('')+'</span>'
const parseCards=t=>{const o=[];for(const m of t.replace(/10/g,'T').replace(/[♠♥♦♣]/g,c=>suitKeys[suits.indexOf(c)]).matchAll(/([2-9tjqka])\s*([shdc])/gi)){const c=m[1].toUpperCase()+m[2].toLowerCase();if(!o.includes(c))o.push(c)}return o}
const tabs=(list,cur,fn)=>`<div class="group wrap" style="gap:4px;margin-bottom:14px">${list.map((t,i)=>`<button class="${i===cur?'on':''}" ${i===cur?'aria-current="true"':''} onclick="${fn}(${i})">${t}</button>`).join('')}</div>`
let page=0
function show(i){if(i===5&&page!==5)setTimeout(syncFolder);page=i;main.scrollTop=0;scrollTo(0,0);$('nav').innerHTML=navOrder.map(k=>`<button class="${i===k?'on':''}" ${i===k?'aria-current="page"':''} onclick="show(${k})">${names[k]}</button>`).join('');[home,icmLab,rangesPage,trainerHub,calcPage,reviewer,academy][i]();main.insertAdjacentHTML('beforeend',`<footer><span>${i===1||i===5||i===3&&!drillTab?'Push/fold calculado · No máximo um call por mão':'Tudo fica salvo neste computador'}</span><span>♠ &nbsp; Poker Lab</span></footer>`);$('nav .on')?.scrollIntoView({block:'nearest',inline:'nearest'})}
// Diário de estudo: decisões de treino por dia, na data local.
const today=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')
const study=Object.assign({done:{},notes:[],days:{},goal:30},store.get('estudo',{})),saveStudy=()=>store.set('estudo',study)
function logDay(ok,loss=0){const d=study.days[today()]??={n:0,ok:0,loss:0};d.n++;d.ok+=ok?1:0;d.loss+=loss;saveStudy()}
function streak(){let n=0;const d=new Date();if(!study.days[today()]?.n)d.setDate(d.getDate()-1);while(study.days[today(d)]?.n){n++;d.setDate(d.getDate()-1)}return n}
// Backup: tudo o que o app guarda, em um arquivo. No app do Mac, quem salva é o painel nativo.
function saveFile(name,text){const w=window.webkit?.messageHandlers?.salvar;if(w)return w.postMessage({name,text});const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e4)}
function exportBackup(){const o={};for(const k of Object.keys(localStorage))if(k.startsWith('pokerlab_'))o[k]=localStorage[k];saveFile('PokerLab-backup-'+today()+'.json',JSON.stringify({app:'Poker Lab',v:1,data:o}))}
async function importBackup(f){
 let o;try{o=JSON.parse(await f.text());if(o.app!=='Poker Lab'||typeof o.data!=='object')throw 0;for(const v of Object.values(o.data))JSON.parse(v)}catch{return alert('Esse arquivo não é um backup do Poker Lab.')}
 if(Object.keys(localStorage).some(k=>k.startsWith('pokerlab_'))&&!confirm('Trocar os dados deste app pelos do backup? O progresso atual será substituído.'))return
 for(const k of Object.keys(localStorage))if(k.startsWith('pokerlab_'))delete localStorage[k]
 for(const [k,v] of Object.entries(o.data))if(k.startsWith('pokerlab_'))localStorage[k]=v
 location.reload()
}
// Matriz 13×13 reutilizável, com clique, arraste e teclado.
function gridHTML(id,cls=''){return `<div class="matrix ${cls}" id="${id}">${cells.map((c,i)=>`<button data-i="${i}">${c.name}</button>`).join('')}</div>`}
function bindGrid(id,{get,set,done=()=>{},hover}){
 const g=$('#'+id);let on=false,to=0
 g.onpointerdown=e=>{const i=e.target.closest('[data-i]')?.dataset.i;if(i==null||e.button)return;e.preventDefault();g.setPointerCapture(e.pointerId);on=true;to=get(+i)?0:1;set(+i,to,true)}
 g.onpointermove=e=>{const i=document.elementFromPoint(e.clientX,e.clientY)?.closest('#'+id+' [data-i]')?.dataset.i;if(i==null)return;if(on)set(+i,to,false);else hover?.(+i)}
 g.onlostpointercapture=()=>{if(on){on=false;done()}}
 g.onclick=e=>{if(e.detail)return;const i=e.target.closest('[data-i]')?.dataset.i;if(i!=null){set(+i,get(+i)?0:1,true);done()}}
}
let calcWorker=null;const calcJobs=new Map();let calcId=0
function equityJob(job){
 if(calcWorker===null){try{calcWorker=new Worker(URL.createObjectURL(new Blob([createCalc+';const c=createCalc();onmessage=m=>postMessage({id:m.data.id,r:c.equity(m.data.job)})'],{type:'text/javascript'})));calcWorker.onmessage=m=>{calcJobs.get(m.data.id)?.ok(m.data.r);calcJobs.delete(m.data.id)};calcWorker.onerror=()=>{calcWorker=false;for(const j of calcJobs.values())j.ok(calc.equity(j.job));calcJobs.clear()}}catch{calcWorker=false}}
 return calcWorker?new Promise(ok=>{const id=++calcId;calcJobs.set(id,{ok,job});calcWorker.postMessage({id,job})}):Promise.resolve(calc.equity(job))
}
