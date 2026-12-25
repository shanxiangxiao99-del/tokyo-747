const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439';
const old=cp.execFileSync('git',['-C',DOT,'show','a0ea36c6ecc5a5162f7b793028a086904c59d11a:game/gfx.js'],{encoding:'utf8'}),neo=fs.readFileSync(path.join(DOT,'game/gfx.js'),'utf8'),base=fs.readFileSync(path.join(BASE,'game/gfx.js'),'utf8');
function run(s,raw){
 const output={},u=k=>({value:{set:(...a)=>{output[k]=a}}}),G={u:{uOp:u('op'),uOq:u('oq')},q:{lod:10,trees:20,ftree:30},level:2,save(){}};
 const localStorage={getItem:k=>k==='tk-gx'?raw:null,setItem:()=>{throw Error('unexpected write')}};
 const gx=new Function('G','document','localStorage','clamp','setTimeout','clearTimeout',s+'\nreturn Gx;')(G,{},localStorage,(x,a,b)=>Math.max(a,Math.min(b,x)),()=>1,()=>{});
 return {values:gx.v,uniforms:output,sharpen:G.u.uShp.value,quality:G.q,level:G.level};
}
const defaults=run(neo,null),keys=Object.keys(defaults.values),valid=[];
for(const raw of [null,'{}','null','[','{"res":0.75,"view":1.2}','{"res":"0.85","view":"1.4"}','{"res":0,"view":999,"shp":-1}',JSON.stringify(Object.fromEntries(keys.map(k=>[k,0.95]))),JSON.stringify(Object.fromEntries(keys.map(k=>[k,' 1.0 '])))]) {
 const x=run(old,raw),y=run(neo,raw),z=run(base,raw);assert.deepEqual(x,y);assert.deepEqual(z,y);valid.push(raw);
}
const invalid=[null,false,true,'','  ',[],[0.65],{},'bad','Infinity'];
let corrected=0;const rows=[];
for(const v of invalid){
 const raw=JSON.stringify(Object.fromEntries(keys.map(k=>[k,v]))),a=run(old,raw),b=run(neo,raw);
 assert.deepEqual(b,defaults);if(JSON.stringify(a)!==JSON.stringify(b))corrected++;
 rows.push({stored:v,old:a.values,new:b.values});
}
const mixed=run(neo,'{"res":null,"view":"0.8","refl":false,"shp":0.1}');assert.equal(mixed.values.res,1);assert.equal(mixed.values.view,0.8);assert.equal(mixed.values.refl,1);assert.equal(mixed.values.shp,0.1);
console.log(JSON.stringify({validCases:valid.length,validSettingsIdenticalToBaseline:true,invalidCases:invalid.length,corrected,mixed,rows,pass:true}));
