// Gera os pedidos da biblioteca de flops e empacota as soluções.
// node biblioteca.js pedidos preflop.json > pedidos.jsonl      node biblioteca.js pacote resultados.jsonl posflop.json
const fs=require('fs'),zlib=require('zlib'),{C,combos,classe}=require('./comum'),[,,modo,arq,saida]=process.argv
// SB x BB é a cena mais lenta de resolver: só entra nos seis primeiros flops.
const cenas=[[6,8],[3,8],[7,8]],fundos=[50,25]
const flops=['As 7d 2c','Kh Th 5c','8d 5c 4d','Qs 7h 2h','Ks Kd 6c','Jh Ts 6h','Ac Kd 8h','9c 8s 6h','Ks 8h 3d','Td 9d 3c','Qc 9c 4c','Jc 7d 4s','6h 6s 3d','Ad 9d 4s','Qd Jc 9s','7h 5s 2c']
if(modo==='pedidos'){
 const P=JSON.parse(fs.readFileSync(arq,'utf8'));for(const m of flops)for(const S of fundos)for(const [i,j] of cenas){if(i===7&&flops.indexOf(m)>5)continue;const o=P[S].open[i],g=P[S].resp[i+'-'+j],abre=o.r,paga=g.s[1],sbvs=i===7,dead=i===7?0:.5
  const corta=w=>combos(w.map(x=>x<.1?0:x)),r=sbvs?[abre,paga]:[paga,abre];console.log(JSON.stringify({id:[i,j,S,m],mesa:m.split(' '),pote:Math.round(100*(2*g.o+dead)),stack:Math.round(100*(S-g.o)),oop:corta(r[0]),ip:corta(r[1]),agressor:sbvs?0:1,iter:200,alvo:.012}))}
}else{
 const out=[];let bytes=0;for(const l of fs.readFileSync(arq,'utf8').trim().split('\n')){const o=JSON.parse(l),pote=o.pote,h={id:o.id,pot:o.pote,st:o.stack,ag:o.agressor,er:+(100*o.erro).toFixed(2),p:[o.oop,o.ip].map(x=>x.c),n:[]},b=[]
  for(const w of [o.oop.w,o.ip.w]){const m=Math.max(...w);for(const x of w)b.push(Math.round(200*x/m))}
  for(const n of o.nos){const N=n.eq.length,A=n.a.length;if(A<2)continue;h.n.push([n.h.join(''),n.j,n.a]);for(let c=0;c<N;c++)b.push(Math.round(200*n.eq[c]));for(let a=0;a<A;a++)for(let c=0;c<N;c++)b.push(Math.round(200*n.s[a*N+c]));for(let a=0;a<A;a++)for(let c=0;c<N;c++){let m=-1e9;for(let q=0;q<A;q++)m=Math.max(m,n.ev[q*N+c]);b.push(Math.min(255,Math.round((m-n.ev[a*N+c])/pote*400)))}}
  const H=Buffer.from(JSON.stringify(h)),L=Buffer.alloc(4);L.writeUInt32LE(H.length);const z=zlib.deflateRawSync(Buffer.concat([L,H,Buffer.from(b)]),{level:9});bytes+=z.length;out.push([o.id,z.toString('base64')])}
 fs.writeFileSync(saida,JSON.stringify(out));console.log(out.length,'flops',(bytes/1e6).toFixed(2),'MB')
}
