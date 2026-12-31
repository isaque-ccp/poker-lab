// Motor push/fold: Nash por CFR+ com ICM Malmuth-Harville. Modelo: primeiro all-in, no máximo um call.
function createEngine(raw){
 const N=169,W=new Float64Array(N*N),X=new Float64Array(N*N),T=new Float64Array(N*N),count=new Float64Array(N)
 const cls=[],ca=[],cb=[]
 for(let a=0;a<52;a++)for(let b=a+1;b<52;b++){const x=a%13,y=b%13,l=Math.min(x,y),h=Math.max(x,y),s=(a/13|0)===(b/13|0);cls.push(x===y||s?l*13+h:h*13+l);ca.push(a);cb.push(b)}
 for(let i=0;i<1326;i++){count[cls[i]]++;for(let j=0;j<1326;j++)if(ca[i]!==ca[j]&&ca[i]!==cb[j]&&cb[i]!==ca[j]&&cb[i]!==cb[j])W[cls[i]*N+cls[j]]++}
 for(let k=0;k<N*N;k++){X[k]=W[k]*raw[2*k]/65535;T[k]=W[k]*raw[2*k+1]/65535}
 const mul=(M,v,out)=>{for(let i=0;i<N;i++){let s=0,o=i*N;for(let j=0;j<N;j++)s+=M[o+j]*v[j];out[i]=s}return out}
 const vec=()=>new Float64Array(N)
 function icm(st,pay){
  const n=st.length,full=(1<<n)-1,f=new Float64Array(1<<n),out=new Array(n).fill(0),total=st.reduce((a,b)=>a+b,0);f[0]=1
  for(let m=0;m<full;m++){if(!f[m])continue
   let left=total,k=0;for(let i=0;i<n;i++)if(m>>i&1){left-=st[i];k++}
   for(let i=0;i<n;i++)if(!(m>>i&1)){const p=f[m]*(left>1e-9?st[i]/left:1/(n-k));out[i]+=p*(pay[k]||0);f[m|1<<i]+=p}}
  return out
 }
 const posts=(st,anteKind,sb=.5)=>{const n=st.length,ante=st.map((s,i)=>Math.min(s,anteKind==='bb'?(i===n-1?1:0):+anteKind||0));return {ante,blind:st.map((s,i)=>Math.min(s-ante[i],i===n-1?1:i===n-2?sb:0))}}
 const utility=(spot)=>{if(spot.mode==='chip')return s=>s;const sum=spot.payouts.reduce((a,b)=>a+b,0)||1,pay=spot.payouts.map(p=>100*p/sum);return s=>icm(s,pay)}
 function solve(spot,iters=300){
  const st=spot.stacks,n=st.length,U=utility(spot),forced=posts(st,spot.ante,spot.sb),ante=forced.ante,blind=spot.bets||forced.blind,prior=spot.prior||{},dead=ante.reduce((a,b)=>a+b,0),locks=spot.locks||{}
  const live=st.map((s,i)=>s-ante[i]),start=U(st.slice()),games=[]
  const steal=p=>U(live.map((s,i)=>i===p?s+dead+blind.reduce((a,b,k)=>a+(k===p?0:b),0):s-blind[i]))
  let next=steal(n-1),worst=0
  // Com spot.bets o pote já foi aberto: spot.p dá all-in, spot.who ainda pode pagar (na ordem de ação) e spot.heir leva o pote se spot.p desistir.
  if(spot.bets){const pot=dead+blind.reduce((a,b)=>a+b,0);next=U(live.map((s,i)=>s-blind[i]+(spot.heir.includes(i)?pot/spot.heir.length:0)))}
  for(let p=spot.bets?spot.p:n-2;p>=(spot.bets?spot.p:spot.from||0);p--){
   const who=spot.bets?spot.who:Array.from({length:n-1-p},(_,j)=>p+1+j),m=who.length,won=steal(p),out=[]
   for(let j=0;j<m;j++){const c=who[j],bet=Math.min(live[p],live[c]);let pot=2*bet+dead;const base=live.map((s,i)=>{if(i===p||i===c)return s-bet;pot+=blind[i];return s-blind[i]})
    const f=share=>{const s=base.slice();s[p]+=pot*share;s[c]+=pot*(1-share);return U(s)};out.push([f(1),f(.5),f(0)])}
   const foldV=next[p],lockS=locks[p+'-'+p],lockC=Array.from({length:m},(_,j)=>locks[p+'-'+who[j]])
   const mk=()=>[vec(),vec()],Rs=mk(),Rc=Array.from({length:m},mk),Ss=vec(),Sc=Array.from({length:m},vec)
   let s=lockS?Float64Array.from(lockS):vec().fill(.5),c=lockC.map(l=>l?Float64Array.from(l):vec().fill(.3))
   const P=c.map(vec),PX=c.map(vec),PT=c.map(vec),den=mul(W,vec().fill(1),vec()),sw=vec(),sx=vec(),stt=vec(),rs=vec(),tmp=vec(),foldC=vec()
   const evS=vec(),evC=c.map(vec),evF=c.map(vec),mass=c.map(vec),mine=prior[p]
   // Quem já entrou no pote só tem as mãos do range com que entrou.
   const pri=who.map(i=>prior[i]),priD=pri.map(R=>R&&mul(W,R,vec())),held=vec()
   const respond=(sigma,j)=>{const R=pri[j];let v=sigma[j];if(R){for(let h=0;h<N;h++)held[h]=v[h]*R[h];v=held}
    mul(W,v,P[j]);mul(X,v,PX[j]);mul(T,v,PT[j]);if(R)for(let h=0;h<N;h++){const f=priD[j][h]?den[h]/priD[j][h]:0;P[j][h]*=f;PX[j][h]*=f;PT[j][h]*=f}}
   // o adversário vence quem deu all-in com P-PX-PT; PX é a vitória do shover
   const shoverEV=()=>{for(let h=0;h<N;h++){let reach=1,v=0;for(let j=0;j<m;j++){const d=den[h],a=PX[j][h]/d,t=PT[j][h]/d,q=P[j][h]/d;v+=reach*(a*out[j][0][p]+t*out[j][1][p]+(q-a-t)*out[j][2][p]);reach*=1-q}evS[h]=v+reach*won[p]}}
   const callerEV=(sig,j)=>{const me=who[j]
    for(let h=0;h<N;h++){let reach=1,v=0;for(let k=j+1;k<m;k++){const d=den[h],a=PX[k][h]/d,t=PT[k][h]/d,q=P[k][h]/d;v+=reach*(a*out[k][0][me]+t*out[k][1][me]+(q-a-t)*out[k][2][me]);reach*=1-q}
     rs[h]=v+reach*won[me];let before=1;for(let k=0;k<j;k++)before*=1-P[k][h]/den[h];tmp[h]=Math.max(sig[h]*(mine?mine[h]:1),1e-7)*Math.max(before,1e-7);rs[h]*=tmp[h]}
    mul(W,tmp,sw);mul(X,tmp,sx);mul(T,tmp,stt);mul(W,rs,foldC)
    const [lose,tie,win]=out[j];for(let h=0;h<N;h++){mass[j][h]=sw[h];evC[j][h]=(sx[h]*win[me]+stt[h]*tie[me]+(sw[h]-sx[h]-stt[h])*lose[me])/sw[h];evF[j][h]=foldC[h]/sw[h]}}
   const learn=(R,sig,diff,scale,avg,t)=>{for(let h=0;h<N;h++){const g=diff(h)*scale(h),x=sig[h];R[0][h]=Math.max(0,R[0][h]+g*(1-x));R[1][h]=Math.max(0,R[1][h]-g*x);const z=R[0][h]+R[1][h];sig[h]=z>0?R[0][h]/z:x;avg[h]+=t*sig[h]}}
   for(let j=0;j<m;j++)respond(c,j)
   for(let t=1;t<=iters;t++){
    if(!lockS){shoverEV();learn(Rs,s,h=>evS[h]-foldV,()=>1,Ss,t)}
    for(let j=m-1;j>=0;j--)if(!lockC[j]){callerEV(s,j);learn(Rc[j],c[j],h=>evC[j][h]-evF[j][h],h=>mass[j][h]/den[h],Sc[j],t);respond(c,j)}
   }
   const z=iters*(iters+1)/2,clean=(v,sum)=>v.map((_,h)=>{const q=sum[h]/z;return q<.02?0:q>.98?1:q})
   if(!lockS)s=clean(s,Ss);for(let j=0;j<m;j++){if(!lockC[j])c[j]=clean(c[j],Sc[j]);respond(c,j)}
   shoverEV();const parts={steal:[],win:[],tie:[]},callEq=[];for(let h=0;h<N;h++){let reach=1,a=0,t=0;for(let j=0;j<m;j++){const d=den[h];a+=reach*PX[j][h]/d;t+=reach*PT[j][h]/d;reach*=1-P[j][h]/d}parts.steal.push(reach);parts.win.push(a);parts.tie.push(t)}
   let gain=0;const gains=[]
   if(!lockS){for(let h=0;h<N;h++)gain+=count[h]/1326*(Math.max(evS[h]-foldV,0)-s[h]*(evS[h]-foldV));gains.push(gain)}
   for(let j=0;j<m;j++){callerEV(s,j);callEq.push(Array.from(sw,(x,h)=>(sx[h]+stt[h]/2)/x));if(!lockC[j]){gain=0;for(let h=0;h<N;h++){const d=evC[j][h]-evF[j][h];gain+=count[h]/1326*mass[j][h]/den[h]*(Math.max(d,0)-c[j][h]*d)}gains.push(gain)}}
   worst=Math.max(worst,...gains)
   const V=new Array(n).fill(0)
   for(let h=0;h<N;h++){const f=count[h]/1326;let reach=1;for(let j=0;j<m;j++){const d=den[h],a=PX[j][h]/d,t=PT[j][h]/d,q=P[j][h]/d;for(let i=0;i<n;i++)V[i]+=f*s[h]*reach*(a*out[j][0][i]+t*out[j][1][i]+(q-a-t)*out[j][2][i]);reach*=1-q}for(let i=0;i<n;i++)V[i]+=f*(s[h]*reach*won[i]+(1-s[h])*next[i])}
   games[p]={shove:Array.from(s),push:Array.from(evS),fold:foldV,won:won[p],parts,callEq,seats:who,out:out.map((o,j)=>o.map(u=>u[who[j]])),call:c.map(x=>Array.from(x)),callEV:evC.map(x=>Array.from(x)),callFold:evF.map(x=>Array.from(x)),
    need:out.map((o,j)=>{const me=who[j];let f=0,z=0;for(let h=0;h<N;h++){f+=evF[j][h]*count[h];z+=count[h]}f/=z;return 100*(f-o[0][me])/(o[2][me]-o[0][me])})}
   next=V
  }
  return {start,value:next,games,gain:worst,...(spot.play?{play:entry(spot)}:{})}
 }
 // Valor de uma entrada sem all-in (raise pequeno, limp ou call para ver o flop), na mesma unidade de games[p].push e games[p].fold.
 // spot.play: {what:'raise'|'limp'|'call', to, range: 169 pesos com que os outros imaginam você, cal: dados/calibracao.json}.
 // Como no all-in, no máximo um adversário continua. Cada um escolhe entre fold, call e all-in contra o seu range, e você responde ao all-in.
 // Se você pagou um raise, quem vem atrás decide o all-in pensando em quem abriu, que é quem mais pode pagar; quem abriu então desiste e a resposta é sua.
 // No flop, a parte do pote de cada mão vem do ajuste sobre soluções do solver, o mesmo das tabelas de pré-flop. Devolve null com dois ou mais adversários no flop.
 const FE=Array.from({length:N},(_,i)=>{const a=i/13|0,b=i%13,l=Math.min(a,b),h=Math.max(a,b),pair=a===b,g=h-l,s=a<b?1:0,con=pair?0:Math.max(0,4-g)/3*(h<11||g<3?1:.5)*(l===0&&h>4?0:1);return [s,con,pair?1:0]})
 function share(cal,e,h,ip,ag,spr){
  const [s,c,p]=FE[h],b=[1,e,e*e,s,c,p,s*c,p*e],L=cal.sprs,lx=x=>Math.log(1+x),v=x=>{const f=cal.fit[[x,ip,ag]];let t=f.d[h];for(let k=0;k<8;k++)t+=f.c[k]*b[k];return t};let y
  if(spr<=L[0]){const q=lx(spr)/lx(L[0]);y=q*v(L[0])+(1-q)*e}else{let k=1;while(k<L.length-1&&spr>L[k])k++;const q=Math.min(1.15,(lx(spr)-lx(L[k-1]))/(lx(L[k])-lx(L[k-1])));y=v(L[k-1])*(1-q)+v(L[k])*q}
  return Math.max(-.02,Math.min(1.6,y))
 }
 function entry(spot,iters=60){
  const {what,range,cal}=spot.play,st=spot.stacks,n=st.length,me=spot.p,U=utility(spot),f0=posts(st,spot.ante,spot.sb),live=st.map((s,i)=>s-f0.ante[i]),dead=f0.ante.reduce((a,b)=>a+b,0),b=(spot.bets||f0.blind).slice(),prior=spot.prior||{},ones=vec().fill(1)
  const old=Math.max(...b),limped=old<=1.001;b[me]=Math.min(live[me],what==='raise'?spot.play.to:old);const top=b[me],pot=dead+b.reduce((x,y)=>x+y,0),alive=spot.bets?spot.who:Array.from({length:n-1-me},(_,k)=>me+1+k),order=[...alive].sort((x,y)=>(x-me+n)%n-(y-me+n)%n)
  const inFlop=what==='raise'?[]:order.filter(i=>b[i]>=top-1e-9&&(prior[i]||!limped)),option=what!=='raise'&&limped&&order.includes(n-1)&&!inFlop.includes(n-1)?n-1:-1
  if(inFlop.length+(option>=0?1:0)>1)return null
  const rangeOf=i=>prior[i]||ones,late=i=>n===2?-i:i>=n-2?i-n:i,pile=(i,s)=>live.map((x,k)=>x-b[k]+(k===i?s:0))
  // Valor do flop para mim e para j, por mão. Apostas futuras são trocadas por fichas esperadas, sem o risco delas no ICM.
  const flop=(j,ra,rb,bet)=>{
   const P=pot-b[me]-b[j]+2*bet,left=Math.max(0,Math.min(live[me],live[j])-bet),spr=left/P,ip=late(me)>late(j)?1:0,ag=what==='raise'?[1,0]:limped?[0,0]:[0,1],wa=mul(W,rb,vec()),wb=mul(W,ra,vec()),ea=mul(X,rb,vec()),eb=mul(X,ra,vec()),ta=mul(T,rb,vec()),tb=mul(T,ra,vec()),fa=vec(),fb=vec();let sa=0,sb=0,za=0,zb=0
   for(let h=0;h<N;h++){const x=wa[h]?(ea[h]+ta[h]/2)/wa[h]:.5,y=wb[h]?(eb[h]+tb[h]/2)/wb[h]:.5;fa[h]=left>.01?share(cal,x,h,ip,ag[0],spr):x;fb[h]=left>.01?share(cal,y,h,1-ip,ag[1],spr):y;sa+=ra[h]*wa[h]*fa[h];za+=ra[h]*wa[h];sb+=rb[h]*wb[h]*fb[h];zb+=rb[h]*wb[h]}
   const e=za&&zb?1/Math.max(.5,sa/za+sb/zb):1,max=1+spr,G=12,base=live.map((x,i)=>x-(i===me||i===j?bet:b[i])),pts=Array.from({length:G+1},(_,k)=>{const s=base.slice(),x=max*k/G;s[me]+=P*x;s[j]=Math.max(0,s[j]+P*(1-x));return U(s)}),at=(x,i)=>{const z=Math.max(0,Math.min(max,x))/max*G,k=Math.min(G-1,Math.floor(z));return pts[k][i]+(z-k)*(pts[k+1][i]-pts[k][i])}
   return {mine:fa.map(x=>at(x*e,me)),his:fb.map(x=>at(1-x*e,j))}
  }
  const F=inFlop[0]??-1,see=F>=0?flop(F,range,rangeOf(F),top):null,steal=what==='raise'?U(pile(me,pot)):null,out=vec(),reach=vec().fill(1)
  // Quem ainda decide e não ganha nada com o fold: recebe o valor da mesa se o pote ficar com os outros.
  const gone=steal||U(pile(F>=0?F:me,pot).map((x,i)=>F>=0||option>=0?(i===me||i===(F>=0?F:option)?live[i]-b[i]+pot/2:live[i]-b[i]):x))
  const foe=F>=0?F:me,seen=F>=0?rangeOf(F):range
  for(const j of order){
   if(j===F||what!=='raise'&&j!==option&&live[j]<=top)continue
   const R=rangeOf(j),free=j===option,short=live[j]<=top+1e-9,canCall=free||what==='raise'&&!short,duel=i=>[1,.5,0].map(x=>{const bet=Math.min(live[i],live[j]),P=pot-b[i]-b[j]+2*bet,s=live.map((y,k)=>y-(k===i||k===j?bet:b[k]));s[i]+=P*x;s[j]+=P*(1-x);return U(s)}),[win,tie,lose]=duel(foe),lost=U(pile(j,pot-b[j]+Math.min(top,live[j])).map((x,i)=>i===j?live[j]-b[j]+pot:x))
   const acts=[!free,canCall,true],S=acts.map(a=>vec().fill(a?1/acts.filter(Boolean).length:0)),RS=acts.map(vec),AS=acts.map(vec),K=vec().fill(short?1:.5),RK=[vec(),vec()],AK=vec(),dj=mul(W,seen,vec()),di=mul(W,R,vec()),vs=v=>[mul(W,v,vec()),mul(X,v,vec()),mul(T,v,vec())],by=(v,g)=>v.map((x,h)=>x*g[h])
   const answer=(s,i,[w,e,l])=>{const [d,x,t]=vs(by(R,s));return d.map((q,h)=>q>1e-9?(x[h]*w[i]+t[h]*e[i]+(q-x[h]-t[h])*l[i])/q:l[i])}
   for(let t=1;t<=iters;t++){
    const paid=by(seen,K),[d,x,tt]=vs(paid),post=canCall?flop(j,range,by(R,S[1]),top).his:null,ev=[ones.map(()=>gone[j]),post,vec()]
    for(let h=0;h<N;h++)ev[2][h]=dj[h]?((dj[h]-d[h])*lost[j]+x[h]*lose[j]+tt[h]*tie[j]+(d[h]-x[h]-tt[h])*win[j])/dj[h]:lost[j]
    if(!short){const c=answer(S[2],foe,[win,tie,lose]),d2=mul(W,by(R,S[2]),vec());for(let h=0;h<N;h++){const g=(c[h]-lost[foe])*d2[h]/(di[h]||1);RK[1][h]=Math.max(0,RK[1][h]+g*(1-K[h]));RK[0][h]=Math.max(0,RK[0][h]-g*K[h]);const z=RK[0][h]+RK[1][h];if(z>0)K[h]=RK[1][h]/z;AK[h]+=t*K[h]}}
    for(let h=0;h<N;h++){let u=0,z=0;for(let a=0;a<3;a++)if(acts[a])u+=S[a][h]*ev[a][h];for(let a=0;a<3;a++)if(acts[a])z+=RS[a][h]=Math.max(0,RS[a][h]+ev[a][h]-u);for(let a=0;a<3;a++)if(acts[a]){if(z>0)S[a][h]=RS[a][h]/z;AS[a][h]+=t*S[a][h]}}
   }
   const z=iters*(iters+1)/2,avg=AS.map(v=>v.map(x=>x/z)),c=answer(avg[2],me,duel(me)),ps=mul(W,by(R,avg[2]),vec()),pc=mul(W,by(R,avg[1]),vec()),post=canCall?flop(j,range,by(R,avg[1]),top).mine:null
   for(let h=0;h<N;h++){const a=ps[h]/(di[h]||1),q=canCall?pc[h]/(di[h]||1):0;out[h]+=reach[h]*(a*(short?c[h]:Math.max(c[h],lost[me]))+(q?q*post[h]:0));reach[h]*=Math.max(0,1-a-q)}
  }
  for(let h=0;h<N;h++)out[h]+=reach[h]*(steal?steal[me]:see?see.mine[h]:gone[me])
  return Array.from(out)
 }
 const versus=(h,range)=>{let w=0,t=0,d=0;for(let j=0;j<N;j++){w+=X[h*N+j]*range[j];t+=T[h*N+j]*range[j];d+=W[h*N+j]*range[j]}return d?(w+t/2)/d:null}
 return {solve,entry,icm,count,versus}
}
