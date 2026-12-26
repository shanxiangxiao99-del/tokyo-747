const fs=require('fs'),assert=require('assert/strict');
function load(path){
 const s=fs.readFileSync(path,'utf8'), start=s.indexOf('  const sub = (h)'), end=s.indexOf('    /* yielding',start);
 const a=s.indexOf('    for (const j of Wr.J)',start),b=s.indexOf('      const { a, b } = j;',a),c=s.indexOf('    for (let i = 0, m = Wr.t',b);
 assert(start>0&&start<a&&a<b&&b<c&&c<end);
 const body=s.slice(s.indexOf('    let liveCount',start),b)+'acc+=j.id;}'+s.slice(s.indexOf('    // No joint',b),end);
 const original=s.slice(a,b)+'acc+=j.id;}'+s.slice(c,end);
 return new Function('const jointBuffer=[]; return function(Wr,solve,h){let acc=0;'+(s.includes('    // No joint')?body:original)+'return acc}')();
}
const old=load('base.js'), neo=load('game/wreck.js');
let seed=319,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),calls=0;
for(let n=0;n<5000;n++){
 let Wr={J:Array.from({length:n%201},(_,id)=>({id,on:n%7===0?false:n%7===1?true:rand()<.38})),t:[0,.9,.90001,4][n%4]};
 let a=[],b=[];assert.equal(old(Wr,j=>a.push(j.id),.001),neo(Wr,j=>b.push(j.id),.001));assert.deepEqual(a,b);calls+=a.length
}
console.log({cases:5000,calls,diffs:0});
let sum=0;const solve=j=>{sum=(sum+j.id)|0};
for(let live of [0,16,64,128]){
 const W={J:Array.from({length:128},(_,id)=>({id,on:(id*37%128)<live})),t:1};
 function run(f){let t=performance.now();for(let i=0;i<20000;i++)sum+=f(W,solve,.001);return +(performance.now()-t).toFixed(2)}
 run(old);run(neo);
 let pairs=Array.from({length:6},(_,i)=>i%2?[run(neo),run(old)].reverse():[run(old),run(neo)]);
 console.log(live,JSON.stringify(pairs))
}
console.log(sum)
