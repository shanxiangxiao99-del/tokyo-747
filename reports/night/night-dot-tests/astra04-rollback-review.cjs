function run(failAt, times) {
  const empty = {}, other = {}, queue = [[other,'existing']], live = new Set(), disposed = [], errors = [];
  const o={K:{uploads:[]},me:{geometry:empty},gm:{geometry:empty}};
  let id=0, forceFailure=true, injected=false;
  function make(label) {
    const g={id:++id,label,dispose(){
      if(!injected && failAt===label){injected=true;throw Error('cleanup-'+label);}
      live.delete(this);disposed.push(this.id);
    }};
    live.add(g);return g;
  }
  // Existing cleanup order, isolated resource fixture. No WebGL or application.
  function off(o) {
    const K=o.K;
    if(K.uploads){for(const proxy of K.uploads)proxy.dispose();K.uploads.length=0;}
    K.geo?.dispose();K.geoG?.dispose();K.geo=K.geoG=null;
    o.me.geometry=empty;if(o.gm)o.gm.geometry=empty;
    for(let i=queue.length;i--;)if(queue[i][0]===o)queue.splice(i,1);
  }
  function wear(o) {
    const K=o.K;K.geo=make('geo');o.me.geometry=K.geo;
    K.geoG=make('geoG');o.gm.geometry=K.geoG;
    queue.push([o,'a'],[o,'b'],[o,'c'],[o,'d']);
    if(forceFailure)throw Error('consumer-failure');
  }
  function bring() {
    try {try{wear(o)}catch(err){off(o);throw err}} catch(err){errors.push(err.message)}
  }
  function snapshot(){return {live:live.size,queued:queue.filter(x=>x[0]===o).length,other:queue.filter(x=>x[0]===other).length,empty:o.me.geometry===empty&&o.gm.geometry===empty,disposed:disposed.slice(),errors:errors.slice()}}
  let failures=[];for(let n=0;n<times;n++){bring();failures.push(snapshot())}
  forceFailure=false;bring();const retry=snapshot();
  return {failAt,times,failures,retry};
}
const result=[run(null,3),run('geo',1),run('geoG',1)];
if(result[0].failures.some(x=>x.live||x.queued||!x.empty)||result[0].retry.live!==2||
result[1].failures[0].queued!==4||result[1].retry.live!==4||
result[2].failures[0].queued!==4||result[2].retry.live!==3||
result.some(r=>r.failures.some(x=>x.other!==1)||r.retry.other!==1))throw Error('fixture assertion');
console.log(JSON.stringify({scope:'synthetic generic cleanup order, not actual WebGL',result},null,2));
