'use strict';
// An offline state model, NOT a WebGL implementation or real browser test.
const assert=require('node:assert/strict');
function model(){
  const c={};for(const k of ['TEXTURE_2D','TEXTURE_MIN_FILTER','TEXTURE_MAG_FILTER','NEAREST','RGBA8','RGBA','UNSIGNED_BYTE','FRAMEBUFFER','DRAW_FRAMEBUFFER','READ_FRAMEBUFFER','COLOR_ATTACHMENT0','FRAMEBUFFER_COMPLETE','SCISSOR_TEST','COLOR_BUFFER_BIT','DRAW_FRAMEBUFFER_BINDING','READ_FRAMEBUFFER_BINDING','VIEWPORT','SCISSOR_BOX','SCISSOR_TEST','COLOR_CLEAR_VALUE','TEXTURE_BINDING_2D'])c[k]=k;
  c.NO_ERROR=0;let draw=null,read=null,texture=null,viewport=[0,0,16,16],scissor=[0,0,16,16],enabled=false,color=[0,0,0,0];
  const live=new Set(),make=kind=>{const o={kind,created:true,bound:false};live.add(o);return o;};
  const exists=(o,kind)=>!!o&&live.has(o)&&o.kind===kind&&o.bound;
  return Object.assign(c,{
    createTexture:()=>make('texture'),createFramebuffer:()=>make('framebuffer'),
    bindTexture:(_,o)=>{if(o)o.bound=true;texture=o;},
    bindFramebuffer:(target,o)=>{if(o)o.bound=true;if(target===c.FRAMEBUFFER||target===c.DRAW_FRAMEBUFFER)draw=o;if(target===c.FRAMEBUFFER||target===c.READ_FRAMEBUFFER)read=o;},
    texParameteri:()=>{},texImage2D:()=>{texture.bytes=new Uint8Array(16);},
    framebufferTexture2D:(_,__,___,o)=>{draw.texture=o;},
    checkFramebufferStatus:()=>draw?.texture?c.FRAMEBUFFER_COMPLETE:'incomplete',
    disable:()=>{enabled=false;},enable:()=>{enabled=true;},isEnabled:()=>enabled,
    clearColor:(...x)=>{color=x;},clear:()=>{if(draw?.texture){for(let i=0;i<16;i++)draw.texture.bytes[i]=Math.round(color[i%4]*255);}},
    readPixels:(x,y,w,h,fmt,type,buf)=>{buf.set(read.texture.bytes);},
    viewport:(...x)=>{viewport=x;},scissor:(...x)=>{scissor=x;},
    getParameter:k=>({DRAW_FRAMEBUFFER_BINDING:draw,READ_FRAMEBUFFER_BINDING:read,VIEWPORT:viewport,SCISSOR_BOX:scissor,COLOR_CLEAR_VALUE:color,TEXTURE_BINDING_2D:texture})[k],
    deleteFramebuffer:o=>{if(draw===o)draw=null;if(read===o)read=null;live.delete(o);},
    deleteTexture:o=>{if(texture===o)texture=null;live.delete(o);},
    isFramebuffer:o=>exists(o,'framebuffer'),isTexture:o=>exists(o,'texture'),getError:()=>0,
    liveCount:()=>live.size
  });
}
const gl=model();
      const arr=x=>Array.from(x);
      const setup=(color)=>{
        const texture=gl.createTexture(),fbo=gl.createFramebuffer();
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,2,2,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('incomplete');
        gl.disable(gl.SCISSOR_TEST);gl.clearColor(...color);gl.clear(gl.COLOR_BUFFER_BIT);
        return {texture,fbo};
      };
      const read=(fbo)=>{
        const prior=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fbo);
        const bytes=new Uint8Array(16);gl.readPixels(0,0,2,2,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,prior);
        return arr(bytes);
      };
      const snapshot=()=>({
        draw:gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),read:gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),
        viewport:arr(gl.getParameter(gl.VIEWPORT)),scissor:arr(gl.getParameter(gl.SCISSOR_BOX)),
        scissorEnabled:gl.isEnabled(gl.SCISSOR_TEST),clearColor:arr(gl.getParameter(gl.COLOR_CLEAR_VALUE)),
        texture:gl.getParameter(gl.TEXTURE_BINDING_2D)
      });
      const restore=s=>{
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,s.draw);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,s.read);
        gl.viewport(...s.viewport);gl.scissor(...s.scissor);
        (s.scissorEnabled?gl.enable:gl.disable).call(gl,gl.SCISSOR_TEST);
        gl.clearColor(...s.clearColor);gl.bindTexture(gl.TEXTURE_2D,s.texture);
      };
      const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
      const release=o=>{if(o.fbo)gl.deleteFramebuffer(o.fbo);if(o.texture)gl.deleteTexture(o.texture);};
      const runs=[];
      for(const initial of ['distinct-targets','default-draw'])for(const fail of ['none','allocated','bound','viewport','cleared'])for(const fixed of [false,true]){
        const a=setup([1,0,0,1]),b=setup([0,1,0,1]);
        const pixelsBefore=[read(a.fbo),read(b.fbo)];
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,initial==='default-draw'?null:a.fbo);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,b.fbo);
        gl.viewport(1,2,6,7);gl.scissor(2,3,4,5);gl.enable(gl.SCISSOR_TEST);
        gl.clearColor(.25,.5,.75,1);gl.bindTexture(gl.TEXTURE_2D,b.texture);
        const state=snapshot(), ERROR=new Error('injected-'+fail), own={};let caught=null,releaseCalls=0;const startLive=gl.liveCount();
        function fault(phase){if(fail===phase)throw ERROR;}
        function mutate(){
          own.texture=gl.createTexture();own.fbo=gl.createFramebuffer();
          fault('allocated');
          gl.bindTexture(gl.TEXTURE_2D,own.texture);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,2,2,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
          gl.bindFramebuffer(gl.FRAMEBUFFER,own.fbo);
          gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,own.texture,0);
          if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('bad scratch');
          fault('bound');
          gl.viewport(0,0,2,2);gl.scissor(0,0,2,2);gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,1,1);
          fault('viewport');gl.clear(gl.COLOR_BUFFER_BIT);fault('cleared');
        }
        const releaseOwn=()=>{release(own);releaseCalls++;};
        try{
          if(fixed){try{mutate();}finally{restore(state);releaseOwn();}}
          else{mutate();gl.bindFramebuffer(gl.FRAMEBUFFER,null);releaseOwn();}
        }catch(e){caught=e;}
        const post=snapshot();
        const fields={draw:state.draw===post.draw,read:state.read===post.read,viewport:equal(state.viewport,post.viewport),
          scissor:equal(state.scissor,post.scissor),scissorEnabled:state.scissorEnabled===post.scissorEnabled,
          clearColor:equal(state.clearColor,post.clearColor),texture:state.texture===post.texture};
        const pixelsAfter=[read(a.fbo),read(b.fbo)];
        // isFramebuffer/isTexture can be false for a created but never-bound name.
        // The checks below are native object-liveness observations, not memory estimates.
        const scratchFboLive=!!own.fbo&&gl.isFramebuffer(own.fbo),scratchTextureLive=!!own.texture&&gl.isTexture(own.texture);
        const originalTargetsLive=gl.isFramebuffer(a.fbo)&&gl.isFramebuffer(b.fbo)&&gl.isTexture(a.texture)&&gl.isTexture(b.texture);
        const errorPreserved=fail==='none'?caught===null:caught===ERROR;
        const glError=gl.getError();
        const modelOwnedRemaining=gl.liveCount()-startLive;
        const pass=Object.values(fields).every(Boolean)&&equal(pixelsBefore,pixelsAfter)&&!scratchFboLive&&!scratchTextureLive&&originalTargetsLive&&errorPreserved&&glError===gl.NO_ERROR&&releaseCalls===1&&modelOwnedRemaining===0;
        runs.push({initial,fail,variant:fixed?'guarded':'reset-null',fields,pixelsBefore,pixelsAfter,scratchFboLive,scratchTextureLive,originalTargetsLive,errorPreserved,glError,releaseCalls,modelOwnedRemaining,pass});
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);release(own);release(a);release(b);
        if(gl.getError()!==gl.NO_ERROR)throw Error('test cleanup GL error');
      }
const fixed=runs.filter(r=>r.variant==='guarded'),old=runs.filter(r=>r.variant==='reset-null');
const out={mode:'synthetic-state-model',counts:{guarded:fixed.length,guardedPassed:fixed.filter(r=>r.pass).length,baseline:old.length,baselinePassed:old.filter(r=>r.pass).length},modelLiveAfterCleanup:gl.liveCount(),runs,scope:'Pure JS model; no WebGL, real GPU, renderer, application patch or performance measured.'};
console.log(JSON.stringify(out,null,2));assert.equal(fixed.filter(r=>r.pass).length,fixed.length);assert.ok(old.some(r=>!r.pass));assert.equal(gl.liveCount(),0);
