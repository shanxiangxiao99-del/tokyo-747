'use strict';
// Standalone abstract WebGL2 state-rollback fixture. No game assets or application code.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
  try{
    const page=await browser.newPage();
    await page.setContent('<canvas width="16" height="16"></canvas>');
    const result=await page.evaluate(()=>{
      const gl=document.querySelector('canvas').getContext('webgl2',{preserveDrawingBuffer:true});
      if(!gl)return {supported:false};
      const debug=gl.getExtension('WEBGL_debug_renderer_info');
      const hardware=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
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
        const state=snapshot(), ERROR=new Error('injected-'+fail), own={};let caught=null,releaseCalls=0;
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
        const pass=Object.values(fields).every(Boolean)&&equal(pixelsBefore,pixelsAfter)&&!scratchFboLive&&!scratchTextureLive&&originalTargetsLive&&errorPreserved&&glError===gl.NO_ERROR&&releaseCalls===1;
        runs.push({initial,fail,variant:fixed?'guarded':'reset-null',fields,pixelsBefore,pixelsAfter,scratchFboLive,scratchTextureLive,originalTargetsLive,errorPreserved,glError,releaseCalls,pass});
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);release(own);release(a);release(b);
        if(gl.getError()!==gl.NO_ERROR)throw Error('test cleanup GL error');
      }
      return {supported:true,version:gl.getParameter(gl.VERSION),renderer:hardware,ua:navigator.userAgent,runs};
    });
    if(!result.supported){console.log(JSON.stringify(result));process.exitCode=2;return;}
    const fixed=result.runs.filter(r=>r.variant==='guarded'),old=result.runs.filter(r=>r.variant==='reset-null');
    const out={...result,counts:{guarded:fixed.length,guardedPassed:fixed.filter(r=>r.pass).length,baseline:old.length,baselinePassed:old.filter(r=>r.pass).length},scope:'Abstract WebGL2 state and resource behavior only; no game FPS, VRAM, or actual candidate verification.'};
    console.log(JSON.stringify(out,null,2));
    assert.equal(fixed.filter(r=>r.pass).length,fixed.length);
    assert.ok(old.some(r=>!r.pass));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=2;});
