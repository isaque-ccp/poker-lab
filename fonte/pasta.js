// Pasta do PokerStars: no app de Mac, o Revisor importa sozinho os torneios novos. No navegador esta parte não aparece.
const folder={on:()=>!!window.webkit?.messageHandlers?.historicos,busy:false,msg:''},folderCall=m=>window.webkit.messageHandlers.historicos.postMessage(m)
const FOLDER_REST=600,FOLDER_HANDS=2000
// O app é para estudar fora das mesas: um torneio só entra depois que você sai dele ou após 10 minutos sem mãos novas.
function heroDone(t){const h=t.match(/^Dealt to (.+) \[\w\w \w\w\]/m)?.[1];return !!h&&t.split(/\r?\n/).some(l=>l.startsWith(h+' finished the tournament')||l.startsWith(h+' wins the tournament'))}
const plural=(n,a,b)=>n+' '+(n===1?a:b)
async function syncFolder(ask=false){
 if(!folder.on()||folder.busy)return;folder.busy=true;folder.msg='Lendo a pasta…';paintFolder()
 try{
  const files=await folderCall({op:'lista'});if(!files){folder.msg='Não encontrei a pasta do PokerStars. Ative o histórico de mãos nas configurações do PokerStars.';return}
  const marks=ask&&!review.seen.length?{}:store.get('pasta',{}),seen=new Set(review.demo?store.get('revisor',{}).seen||[]:review.seen),texts=[];let hands=0,wait=0,other=0,fail=0,tours=0
  for(const f of files.filter(f=>marks[f.nome]!==f.marca).sort((a,b)=>a.idade-b.idade)){
   if(hands>=FOLDER_HANDS){marks[f.nome]=f.marca;continue}
   const b=await folderCall({op:'ler',nome:f.nome});if(b==null){fail++;continue}
   const t=decodeHistory(Uint8Array.from(atob(b),c=>c.charCodeAt(0))),ids=[...t.matchAll(/^\uFEFF?PokerStars (?:Hand|Game) #(\d+): *(?:Zoom )?Tournament #/gm)].map(m=>m[1])
   if(ids.length&&f.idade<FOLDER_REST&&!heroDone(t)){wait++;continue}
   marks[f.nome]=f.marca;if(!ids.length){if(!/PokerStars (?:Hand|Game) #/.test(t))other++;continue}
   if(ids.some(id=>!seen.has(id))){texts.push(t);hands+=ids.length;tours++}
  }
  if(texts.length){importTexts(texts);saveReview();if(page===5&&revTab)replayPage2()}
  store.set('pasta',marks)
  folder.msg=[tours?plural(tours,'torneio novo importado','torneios novos importados')+'.':files.length?'Nenhum torneio novo.':'A pasta ainda está vazia.',wait?plural(wait,'torneio em andamento entra','torneios em andamento entram')+' quando terminar.':'',other?plural(other,'arquivo ficou','arquivos ficaram')+' de fora: deixe o histórico do PokerStars em inglês.':'',fail?plural(fail,'arquivo não pôde','arquivos não puderam')+' ser lido agora.':''].filter(Boolean).join(' ')
 }catch{folder.msg='Não consegui ler a pasta do PokerStars. Escolha os arquivos abaixo.'}
 finally{folder.busy=false;paintFolder()}
}
function paintFolder(){const e=$('#folder');if(e)e.innerHTML=`<div><h2>Pasta do PokerStars</h2><small role="status">${folder.msg||'Os torneios novos entram sozinhos quando você abre o Revisor.'}</small></div><button ${folder.busy?'disabled':''} onclick="syncFolder(true)">Ler agora</button>`}
const folderBox=()=>folder.on()?'<section class="row wrap" id="folder"></section>':''
addEventListener('focus',()=>{if(page===5&&!revTab)syncFolder()})
