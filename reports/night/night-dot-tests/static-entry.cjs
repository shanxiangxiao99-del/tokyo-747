const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.join(process.env.NIGHT_DOT||process.cwd(),'game');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const tags=[...html.matchAll(/<(script|link|img)\b[^>]*>/gi)];
const assets=[];
for(const m of tags){
  const attr=m[0].match(/\b(?:src|href)\s*=\s*["']([^"']+)["']/i);
  if(!attr)continue;
  const x=attr[1];
  if(/^(?:[a-z]+:|\/\/|#)/i.test(x))continue;
  const name=x.split(/[?#]/)[0],full=path.resolve(root,name);
  assert.ok(full.startsWith(root+path.sep),'nonlocal path '+name);
  assert.ok(fs.statSync(full).isFile(),'missing '+name);
  assets.push({tag:m[1].toLowerCase(),name,full});
}
let scripts=0;
for(const {tag,name,full} of assets){
  if(tag!=='script'||!name.endsWith('.js'))continue;
  const check=spawnSync(process.execPath,['--check',full],{encoding:'utf8'});
  assert.equal(check.status,0,check.stderr);
  scripts++;
}
console.log(JSON.stringify({entry:'game/index.html',localAssets:assets.length,scriptsChecked:scripts,missing:0,syntaxFailures:0,pass:true}));
