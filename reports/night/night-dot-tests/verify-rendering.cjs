/*
 * Independent CPU-only rendering/resource tests for night-dot.
 * Usage from any directory: node path/to/verify-rendering.cjs --quick
 *                            node path/to/verify-rendering.cjs --full
 * NIGHT_BASE must be a checkout of the fixed 24.39 baseline. Full suite also
 * needs @napi-rs/canvas available in Node's module resolution. Neither suite
 * runs gameplay, claims FPS, or installs software. Game directories on
 * both sides must be clean; report/log edits are allowed.
 */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const DOT=path.resolve(process.env.NIGHT_DOT||path.join(__dirname,'../../..'));
const BASE=path.resolve(process.env.NIGHT_BASE||'/tmp/night-base-2439');
const PIN='6911543675fadef390ff68943d7846e20da13eb7';
const mode=process.argv[2]||'--quick';
const quick=['static-entry','startup-observer-test','startup-network-observer-test','runtime-gap-observer-test','gpu-wait-observer-test','tab-heartbeat-isolation','tab-warm-marker-isolation','renderer-resource-observer-test','render-target-lifecycle','warm-resource-release','warm-scene-state','map-resource-failure','startup-io-cancel','asset-pack-retry','mask','gfx-panel','gfx-resize','gfx-storage','material-failure-release','material-small-failure','ground-small-failure','material-canvas-mock','city-id-fill','city-pack','solid-mesh-color','copies-palette','tree-pack','noise-stream','waves-index'];
const full=[...quick,'material-canvas-native','ground-canvas','ground-luma-buffer','sky-ray-scratch','sky-columns-samples','sky-lid','shore-near','shore-noise','shore-sweep','shore-repurpose-distance','shore-buffer-repurpose','town-half','town-merge','hud-map'];
if(!['--quick','--full'].includes(mode)){console.error('Use --quick or --full');process.exit(2)}
const rev=dir=>cp.spawnSync('git',['-C',dir,'rev-parse','HEAD'],{encoding:'utf8'});
const now=rev(DOT),base=rev(BASE);
if(now.status!==0||base.status!==0||base.stdout.trim()!==PIN){
 console.error('Expected a valid night-dot checkout and 24.39 baseline at NIGHT_BASE.');
 console.error('From the repository: git worktree add --detach <baseline-directory> '+PIN);
 console.error('Set NIGHT_BASE to that directory. Fetch the pinned history first if the clone is shallow.');
 process.exit(2);
}
// Fixtures compare against several historical commits, not only HEAD and
// the baseline. A shallow clone otherwise reports false regression failures.
const history=cp.spawnSync('git',['-C',DOT,'rev-parse','--is-shallow-repository'],{encoding:'utf8'});
if(history.status!==0||history.stdout.trim()!=='false'){
 console.error('Candidate requires complete night-dot history (historical fixtures use pinned commits).');
 console.error('For a shallow clone run: git fetch --unshallow origin night-dot');
 process.exit(2);
}
// A commit ID alone does not identify edited working-tree files. Reject a
// dirty game directory on either side rather than label its results with a
// misleading commit hash. Reports and their generated logs may be edited.
for(const [label,dir] of [['candidate',DOT],['baseline',BASE]]){
 const r=cp.spawnSync('git',['-C',dir,'status','--porcelain','--untracked-files=all','--','game/'],{encoding:'utf8'});
 if(r.status!==0||r.stdout.trim()){
  console.error(label+' game directory is not clean; commit or move game edits before verifying.');
  if(r.stdout)process.stderr.write(r.stdout);
  if(r.stderr)process.stderr.write(r.stderr);
  process.exit(2);
 }
}
if(mode==='--full'){
 try{require.resolve('@napi-rs/canvas')}catch{console.error('Full suite requires @napi-rs/canvas in Node module resolution; use --quick for the dependency-free suite.');process.exit(2)}
}
const suite=mode==='--full'?full:quick,results=[];
console.log(JSON.stringify({suite:mode,head:now.stdout.trim(),baseline:base.stdout.trim(),node:process.version,tests:suite.length}));
for(const test of suite){
 console.log('=== '+test+' ===');
 const file=path.join(DOT,'reports/night/night-dot-tests',test+'.cjs');
 if(!fs.existsSync(file)){console.error('Missing test file: '+test);results.push({test,passed:false});continue;}
 const r=cp.spawnSync(process.execPath,[file],{cwd:DOT,env:{...process.env,NIGHT_DOT:DOT,NIGHT_BASE:BASE},encoding:'utf8',timeout:300000,maxBuffer:16*1024*1024});
 if(r.stdout)process.stdout.write(r.stdout);
 if(r.stderr)process.stderr.write(r.stderr);
 if(r.error)console.error(String(r.error));
 let last=null;
 for(const line of (r.stdout||'').trim().split('\n').reverse()){try{last=JSON.parse(line);break}catch{}}
 results.push({test,passed:r.status===0&&last?.pass===true});
}
console.log(JSON.stringify({suite:mode,results,passed:results.filter(x=>x.passed).length,failed:results.filter(x=>!x.passed).length,pass:results.every(x=>x.passed)}));
if(results.some(x=>!x.passed))process.exitCode=1;
