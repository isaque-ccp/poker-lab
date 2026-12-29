// Ponte com o solver em WebAssembly. Cartas em texto ("Ks"); ranges com 1326 pesos na ordem do solver.
async function createPost(bytes){
 const {instance}=await WebAssembly.instantiate(bytes,{}),x=instance.exports,num=c=>4*'23456789TJQKA'.indexOf(c[0])+'cdhs'.indexOf(c[1])
 const put=v=>{const p=x.entrada(v.length);new Float32Array(x.memory.buffer,p,v.length).set(v)}
 function solve({board,pot,stack,agg,oop,ip,iter=200,target=.005}){const v=new Float32Array(1+board.length+5+2652);let k=0;v[k++]=board.length;for(const c of board)v[k++]=num(c);v.set([pot,stack,agg,iter,target],k);k+=5;v.set(oop,k);v.set(ip,k+1326);put(v);return x.resolver()}
 // Resolve o nó da linha h (índices de ação; carta como número)
 function node(h){put(new Float32Array(h.length?h:[0]));const n=x.no(h.length),o=new Float32Array(x.memory.buffer,x.saida(),n).slice();if(o[0]===2)return {end:true}
  let k=3;const chance=o[0]===1,j=o[1],a=[];for(let i=0;i<o[2];i++,k+=2)a.push([o[k],o[k+1]]);const m=o[k++],q=o[k++],take=n=>o.slice(k,k+=n),r={chance,j,a,ids:Array.from(take(m)),w:take(m)}
  if(!chance){r.eq=take(m);r.s=a.map(()=>take(m));r.ev=a.map(()=>take(m))}r.ids2=Array.from(take(q));r.w2=take(q);return r}
 return {solve,node,num}
}
