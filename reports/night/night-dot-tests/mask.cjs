const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const DOT=process.env.NIGHT_DOT||process.cwd(),s=fs.readFileSync(path.join(DOT,'game/city.js'),'utf8');
const a=s.indexOf('  const readMask ='),b=s.indexOf('  City.load =',a);
const readMask=new Function(s.slice(a,b)+'\nreturn readMask;')();
let total=0,results=[];
for(const n of [1,255,256,257,617,6144]){
 const N=n*n,expected=new Uint8Array(N);for(let i=0;i<N;i++)expected[i]=(Math.imul(i,13)^(i>>>6))&255;
 let calls=0,maxBytes=0,rows=0;
 const ctx={getImageData(x,y,w,h){assert.equal(x,0);assert.equal(y,rows);assert.equal(w,n);assert.ok(h<=256);calls++;rows+=h;
  const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){data[4*i]=expected[y*n+i];data[4*i+1]=42;data[4*i+2]=17;data[4*i+3]=255;}
  maxBytes=Math.max(maxBytes,data.byteLength);return {data};
 }};
 const got=readMask(ctx,n);assert.ok(Buffer.from(expected).equals(Buffer.from(got)));assert.equal(rows,n);total+=N;results.push({size:n,oldReadbackBytes:N*4,maxStripBytes:maxBytes,calls});
}
console.log(JSON.stringify({pixels:total,results,bytewiseEqual:true,pass:true}));
