let context=null,master=null,musicTimer=null,step=0,musicActive=false;
const progression=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]];
function audioContext(){
 const C=window.AudioContext||window.webkitAudioContext;
 if(!C)throw new Error("Audio is not supported on this device.");
 if(!context){context=new C();master=context.createGain();master.gain.value=.18;master.connect(context.destination);}
 return context;
}
function note(frequency,duration=.16,type="triangle",volume=.12,when){
 const c=audioContext(),t=when??c.currentTime,o=c.createOscillator(),g=c.createGain();
 o.type=type;o.frequency.setValueAtTime(frequency,t);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),t+.012);
 g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g);g.connect(master);o.start(t);o.stop(t+duration+.03);
}
function noise(duration=.06,volume=.035,frequency=7000){
 const c=audioContext(),buffer=c.createBuffer(1,Math.ceil(c.sampleRate*duration),c.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();
 source.buffer=buffer;filter.type="highpass";filter.frequency.value=frequency;
 gain.gain.setValueAtTime(volume,c.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,c.currentTime+duration);
 source.connect(filter);filter.connect(gain);gain.connect(master);source.start();
}
function beat(){
 if(!musicActive||!context)return;
 const c=context,t=c.currentTime,bar=Math.floor(step/16)%progression.length,beatNo=Math.floor(step/2)%8,chord=progression[bar];
 if(step%4===0){
  const bass=[45,41,36,43][bar];note(bass,.28,"sawtooth",.12,t);
  if(beatNo===0||beatNo===4){note(55,.12,"sine",.22,t);note(42,.16,"sine",.12,t);}
  else if(beatNo===2||beatNo===6){note(180,.09,"triangle",.07,t);noise(.09,.045,1800);}
 }
 noise(.035,.012,8500);
 if(step%8===0)chord.forEach((m,i)=>note(440*Math.pow(2,(m-69)/12),.34,"sawtooth",.025,t+i*.012));
 if(step%2===0){const melody=[76,79,81,79,76,72,74,76][beatNo];note(440*Math.pow(2,(melody-69)/12),.11,"triangle",.04,t);}
 step=(step+1)%64;
}
export async function setMusicEnabled(enabled){
 if(enabled){
  const c=audioContext();await c.resume();if(musicActive)return;
  musicActive=true;step=0;beat();musicTimer=setInterval(beat,250);
 }else{
  musicActive=false;if(musicTimer){clearInterval(musicTimer);musicTimer=null;}
 }
}
export function playSfx(kind="tap"){
 try{
  const c=audioContext();if(c.state==="suspended")c.resume().catch(()=>{});
  if(kind==="dice"){note(260,.07,"square",.07);note(390,.11,"triangle",.06,c.currentTime+.08);}
  else if(kind==="move"){note(620,.08,"triangle",.055);note(830,.07,"sine",.035,c.currentTime+.05);}
  else if(kind==="power"){[440,554,659,880].forEach((f,i)=>note(f,.12,"triangle",.055,c.currentTime+i*.055));}
  else if(kind==="card"){note(520,.055,"triangle",.045);noise(.035,.018,3500);}
  else{note(420,.045,"sine",.025);}
 }catch(error){console.warn("[Royal Arena] Audio unavailable:",error);}
}
export function stopAudio(){musicActive=false;if(musicTimer){clearInterval(musicTimer);musicTimer=null;}if(context?.state==="running")context.suspend().catch(()=>{});}
