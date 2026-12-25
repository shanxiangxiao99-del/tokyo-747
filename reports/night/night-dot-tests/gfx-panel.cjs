const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439';
const before=cp.execFileSync('git',['-C',DOT,'show','099ab262e6290bbac0781f9f5131e41d9ec5e75b:game/gfx.js'],{encoding:'utf8'});
const after=fs.readFileSync(path.join(DOT,'game/gfx.js'),'utf8'),baseline=fs.readFileSync(path.join(BASE,'game/gfx.js'),'utf8');
function simulate(source){
 const counts={connectedToggle:0,detachedToggle:0,connectedValue:0,detachedValue:0,connectedText:0,detachedText:0};
 let inDraw=false;
 class El {
  constructor(tag,root=false){this.tag=tag;this.root=root;this.children=[];this.parent=null;this.attrs={};this._text='';this._value='';this.classes={};this.classList={toggle:(k,v)=>{if(inDraw)counts[(this.connected?'connected':'detached')+'Toggle']++;this.classes[k]=!!v;}}}
  get connected(){return this.root||!!this.parent?.connected}
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n)}}
  set textContent(v){if(inDraw)counts[(this.connected?'connected':'detached')+'Text']++;for(const n of this.children)n.parent=null;this.children=[];this._text=String(v)}
  get textContent(){return this._text}
  set value(v){if(inDraw)counts[(this.connected?'connected':'detached')+'Value']++;this._value=String(v)}
  get value(){return this._value}
  setAttribute(k,v){this.attrs[k]=String(v)}
 }
 const doc={createElement:t=>new El(t)},root=[new El('div',true),new El('div',true)],state={},storage={};
 const uniform=k=>({value:{set:(...args)=>{state[k]=args;}}});
 const G={u:{uOp:uniform('op'),uOq:uniform('oq')},q:{lod:450,trees:500,ftree:800},level:2,save:(k,v)=>storage[k]=String(v)};
 const localStorage={getItem:k=>storage[k]??null,setItem:(k,v)=>{storage[k]=String(v)}};
 const gx=new Function('G','document','localStorage','clamp','setTimeout','clearTimeout',source+'\nreturn Gx;')(G,doc,localStorage,(x,a,b)=>Math.max(a,Math.min(b,x)),()=>1,()=>{});
 const snap=e=>[e.tag,e.className||'',e.textContent,e.value,e.type||'',e.min??null,e.max??null,e.step??null,e.attrs,e.classes,e.children.map(snap)];
 const snapshots=[];
 // Rebuild both real fixed panel roots and change controls on either.
 // Exclude construction writes so the detached count is solely stale redraws.
 for(let i=0;i<60;i++){
  const r=root[i%2]; inDraw=false;gx.panel(r,i%3===0);
  const other=root[(i+1)%2];
  for(const p of [r,other])if(p.children.length){
   const slider=p.children[1].children[1];slider.value=60+(i%19)*5;
   inDraw=true;slider.oninput();inDraw=false;
   const cap=p.children[p.children.length-2].children[i%6];
   inDraw=true;cap.onclick();inDraw=false;
  }
  if(i%5===0){inDraw=true;r.children.at(-1).onclick();inDraw=false;}
  snapshots.push(JSON.stringify([root.map(snap),gx.v,G.cap,G.q,state,storage]));
 }
 return {counts,snapshots};
}
const a=simulate(before),b=simulate(after),c=simulate(baseline);
assert.deepEqual(a.snapshots,b.snapshots);
assert.deepEqual(c.snapshots,b.snapshots);
assert.ok(a.counts.detachedToggle>0&&a.counts.detachedValue>0&&a.counts.detachedText>0);
for(const k of Object.keys(b.counts).filter(k=>k.startsWith('detached')))assert.equal(b.counts[k],0,k);
for(const k of Object.keys(b.counts).filter(k=>k.startsWith('connected')))assert.equal(a.counts[k],b.counts[k],k);
console.log(JSON.stringify({panelRebuilds:60,snapshotsCompared:60,old:a.counts,new:b.counts,baseline:c.counts,visibleStateAndStorageIdentical:true,pass:true}));
