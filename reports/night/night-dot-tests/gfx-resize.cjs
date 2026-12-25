const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439';
const before=cp.execFileSync('git',['-C',DOT,'show','1f12c1c3177474ab5a3efa86cafb9cb095b6d0a8:game/gfx.js'],{encoding:'utf8'});
const after=fs.readFileSync(path.join(DOT,'game/gfx.js'),'utf8'),baseline=fs.readFileSync(path.join(BASE,'game/gfx.js'),'utf8');
class El {
 constructor(tag){this.tag=tag;this.children=[];this.textContent='';this.classList={toggle(){}}}
 append(...els){this.children.push(...els)}
 setAttribute(){}
}
function scenario(source,kind){
 const records=[],store={},timers=new Map(),G={u:{uOp:{value:{set(){}}},uOq:{value:{set(){}}}},q:{lod:1,trees:1,ftree:1},level:2,save(){}};
 let uid=0,t=0;
 const setTimeout=(fn,ms)=>{timers.set(++uid,{fn,at:t+ms});return uid},clearTimeout=id=>timers.delete(id);
 const tick=ms=>{const end=t+ms;while(true){const next=[...timers].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;timers.delete(next[0]);t=next[1].at;next[1].fn()}t=end};
 const document={createElement:tag=>new El(tag)},localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=String(v)};
 const gx=new Function('G','document','localStorage','clamp','setTimeout','clearTimeout',source+'\nreturn Gx;')(G,document,localStorage,(x,a,b)=>Math.max(a,Math.min(b,x)),setTimeout,clearTimeout);
 const size=()=>records.push({t,res:gx.v.res,view:gx.v.view});
 const root=new El('div');gx.panel(root,false);
 const res=root.children[10].children[1]; // T index 9, after presets
 const change=v=>{res.value=v;res.oninput()};
 const reset=()=>root.children.at(-1).onclick(),preset=i=>root.children[0].children[i].onclick();
 if(kind!=='lateSize')gx.size=size;
 if(kind==='reset'){change(70);tick(100);reset();tick(500)}
 else if(kind==='preset'){change(75);tick(100);preset(3);tick(500)}
 else if(kind==='sliderBurst'){change(60);tick(100);change(65);tick(100);change(85);tick(500)}
 else if(kind==='newAfterReset'){change(70);tick(100);reset();tick(120);change(80);tick(500)}
 else if(kind==='lateSize'){change(70);tick(100);reset();gx.size=size;tick(500)}
 else if(kind==='noPending'){reset();tick(500);preset(3);tick(500)}
 return {records,state:gx.v,store};
}
let res=[];
for(const kind of ['reset','preset','sliderBurst','newAfterReset','lateSize','noPending']){
 const a=scenario(before,kind),b=scenario(after,kind),c=scenario(baseline,kind);
 assert.deepEqual(a,c);assert.deepEqual(a.state,b.state);assert.deepEqual(a.store,b.store);
 if(kind==='reset'||kind==='preset'){assert.equal(a.records.length,2);assert.equal(b.records.length,1);assert.deepEqual(a.records[0],b.records[0]);assert.equal(a.records[0].res,a.records[1].res)}
 else assert.deepEqual(a.records,b.records);
 res.push({kind,old:a.records,new:b.records});
}
console.log(JSON.stringify({cases:res,finalSettingsIdentical:true,pass:true}));
