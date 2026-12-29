// Funções comuns aos geradores: ranges de 169 classes ↔ 1326 combos do solver.
const fs=require('fs'),path=require('path'),F=path.join(__dirname,'..');require('vm').runInThisContext(['motor.js','calculo.js'].map(f=>fs.readFileSync(path.join(F,f),'utf8')).join('\n'))
const b=fs.readFileSync(path.join(F,'equities.bin')),raw=new Uint16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),C=createCalc()
const idx=(a,b)=>{if(a>b)[a,b]=[b,a];return a*(101-a)/2+b-1},num=c=>4*'23456789TJQKA'.indexOf(c[0])+'cdhs'.indexOf(c[1])
const classe=new Array(1326);for(const [x,y,k] of C.combos)classe[idx(num(C.name(x)),num(C.name(y)))]=k
module.exports={C,E:createEngine(raw),raw,idx,num,classe,combos:w=>classe.map(k=>+w[k].toFixed(4)),F}
