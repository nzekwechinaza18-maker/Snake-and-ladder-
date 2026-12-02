/* Royal Arena adaptive graphics: small, device-local settings; no network dependency. */
(() => {
  'use strict';
  const presets = {
    low:    { label:'Low',    pixelRatio:0.85, antialias:false, shadows:false, shadowMap:256, maxFps:30 },
    medium: { label:'Medium', pixelRatio:1.0,  antialias:false, shadows:false, shadowMap:512, maxFps:45 },
    high:   { label:'High',   pixelRatio:1.25, antialias:true,  shadows:true,  shadowMap:768, maxFps:60 },
    ultra:  { label:'Ultra',  pixelRatio:1.5,  antialias:true,  shadows:true,  shadowMap:1024,maxFps:60 }
  };
  const order=['low','medium','high','ultra'];
  const readMode=()=>{try{return localStorage.getItem('royalGraphicsMode')||'auto'}catch{return 'auto'}};
  let mode=['auto',...order].includes(readMode())?readMode():'auto';
  let detected=detectTier(), current=mode==='auto'?detected:mode, applyCallback=null;
  let sampleStart=0,sampleFrames=0,lastChange=0,slowSamples=0,fastSamples=0;
  function detectTier(){
    const memory=Number(navigator.deviceMemory)||4, cores=Number(navigator.hardwareConcurrency)||4;
    const saveData=!!(navigator.connection&&navigator.connection.saveData);
    let gpu='';
    try{
      const c=document.createElement('canvas'), gl=c.getContext('webgl2')||c.getContext('webgl');
      const ext=gl&&gl.getExtension('WEBGL_debug_renderer_info');
      gpu=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||'').toLowerCase():'';
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    }catch{}
    const weakGpu=/swiftshader|llvmpipe|software|mali-4[0-9]{2}|adreno\s*3[0-9]{2}/i.test(gpu);
    if(saveData||weakGpu||memory<=2||cores<=2)return 'low';
    if(memory>=8&&cores>=8)return 'ultra';
    if(memory>=6&&cores>=6)return 'high';
    return 'medium';
  }
  function profile(){return {...presets[current],level:current,mode,detected,label:mode==='auto'?presets[current].label+' (Auto)':presets[current].label};}
  function notify(){try{applyCallback?.(profile())}catch(e){console.warn('[Royal Arena] Graphics adjustment skipped:',e)};updateUI()}
  function setMode(next){
    if(!['auto',...order].includes(next))return;
    mode=next;try{localStorage.setItem('royalGraphicsMode',mode)}catch{}
    current=mode==='auto'?detected:mode;slowSamples=0;fastSamples=0;lastChange=0;notify();
  }
  function reportFrame(now){
    if(!sampleStart)sampleStart=now;
    sampleFrames++;
    const elapsed=now-sampleStart;
    if(elapsed<3000)return;
    const fps=sampleFrames*1000/Math.max(1,elapsed);
    sampleStart=now;sampleFrames=0;
    if(mode!=='auto')return;
    if(fps<30){slowSamples++;fastSamples=0}
    else if(fps>53){fastSamples++;slowSamples=0}
    else{slowSamples=0;fastSamples=0}
    const idx=order.indexOf(current);
    if(slowSamples>=2&&idx>0){current=order[idx-1];slowSamples=0;fastSamples=0;lastChange=now;notify()}
    else if(fastSamples>=5&&idx<order.length-1&&now-lastChange>20000){current=order[idx+1];fastSamples=0;lastChange=now;notify()}
  }
  function updateUI(){
    const select=document.getElementById('royalGraphicsMode'),status=document.getElementById('royalGraphicsStatus');
    if(select&&select.value!==mode)select.value=mode;
    if(status){const p=profile();status.textContent='Current: '+p.label+' · Device estimate: '+presets[detected].label}
  }
  function initUI(){
    const toggle=document.getElementById('graphicsSettingsBtn'),panel=document.getElementById('royalGraphicsPanel');
    const select=document.getElementById('royalGraphicsMode'),close=document.getElementById('royalGraphicsClose');
    toggle?.addEventListener('click',()=>{if(panel)panel.hidden=!panel.hidden;updateUI()});
    close?.addEventListener('click',()=>{if(panel)panel.hidden=true});
    select?.addEventListener('change',()=>setMode(select.value));
    updateUI();
  }
  window.__royalGraphics={
    getProfile:profile,
    setMode,
    reportFrame,
    setApplyCallback(fn){applyCallback=fn;notify()},
    refresh(){detected=detectTier();if(mode==='auto')current=detected;notify()}
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initUI,{once:true});else initUI();
  window.addEventListener('resize',()=>{if(mode==='auto'&&window.innerWidth<360&&current==='high'){current='medium';notify()}});
})();