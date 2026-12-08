
let firebase;
try{
 // Prefer the already-published instances; otherwise await the shared startup promise.
 try{firebase=window.__royalFirebase||await window.__royalFirebaseReady}catch(sharedError){console.warn("[Royal Arena] Shared Firebase startup failed; voice module will retry SDK initialization:",sharedError)}
 if(!firebase?.app||!firebase?.db||!firebase?.auth){
  const [appModule,databaseModule,authModule]=await Promise.all([
   import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"),
   import("https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js"),
   import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js")
  ]);
  const config={apiKey:"AIzaSyDYc10RtyuCPtsDAXDNaaByvci2ng6DVOc",authDomain:"snakes-3eed9.firebaseapp.com",databaseURL:"https://snakes-3eed9-default-rtdb.firebaseio.com",projectId:"snakes-3eed9",storageBucket:"snakes-3eed9.firebasestorage.app",messagingSenderId:"981267337532",appId:"1:981267337532:web:b35f20b35f6326c9a70e39"};
  const app=appModule.getApps().find(item=>item.name==="[DEFAULT]")||appModule.initializeApp(config);
  firebase={app,db:databaseModule.getDatabase(app),auth:authModule.getAuth(app)};
  if(!firebase.app||!firebase.db||!firebase.auth)throw new Error("Fallback Firebase initialization returned an incomplete instance.");
  window.__royalFirebase=firebase;
  window.__royalFirebaseInitState="voice-fallback-ready";
 }
 window.__royalFirebaseVoiceReady=true;
}catch(error){
 console.error("[Royal Arena] Voice module waiting for Firebase failed:",error);
 const status=document.getElementById("royalVoiceStatus");
 if(status)status.textContent="Voice services could not start because Firebase initialization failed: "+(error?.message||error);
 throw error;
}
const {db,auth}=firebase;
const {ref,set,get,update,remove,onValue,onChildAdded,push,onDisconnect}=await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js");
const {onAuthStateChanged}=await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
const $=id=>document.getElementById(id);
// Zero-cost WebRTC configuration: public STUN only; no paid TURN provider or credentials.
const rtcConfig={iceServers:[
 {urls:"stun:stun.l.google.com:19302"},
 {urls:"stun:stun1.l.google.com:19302"},
 {urls:"stun:stun2.l.google.com:19302"},
 {urls:"stun:stun3.l.google.com:19302"},
 {urls:"stun:stun4.l.google.com:19302"}
],iceTransportPolicy:"all",iceCandidatePoolSize:4};
async function ensureRtcConfig(){return rtcConfig;}
function unlockVoiceAudio(){
 try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;let ctx=window.__royalVoiceAudioContext;if(!ctx){ctx=new C();window.__royalVoiceAudioContext=ctx}if(ctx.state==="suspended")ctx.resume().catch(()=>{})}catch(e){console.warn("Audio output unlock:",e)}
}
let uid=null,name="Player",roomId=null,roomMembers={},roomStop=null,localStream=null,muted=false,peers=new Map(),remoteAudio=new Map(),activePrivateCall=null,incomingStop=null,callStop=null,roomVoiceOn=false,activeCallTimer=null,voiceConnectTimer=null,incomingCallTimers=new Map();
const status=t=>{const el=$("royalVoiceStatus");if(el)el.textContent=t;let toast=$("royalVoiceToast");if(!toast){toast=document.createElement("div");toast.id="royalVoiceToast";toast.style.cssText="position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:20000;max-width:min(92vw,520px);padding:10px 14px;border:1px solid #d5ae67;border-radius:12px;background:#172638;color:#fff0d1;font:600 13px system-ui;box-shadow:0 8px 28px #0008;text-align:center;display:none";document.body.append(toast)}toast.textContent=t;toast.style.display="block";clearTimeout(window.__royalVoiceToastTimer);window.__royalVoiceToastTimer=setTimeout(()=>{toast.style.display="none"},5500)};
function audioFor(peer,stream){
 let el=remoteAudio.get(peer);
 if(!el){el=document.createElement("audio");el.autoplay=true;el.playsInline=true;el.setAttribute("playsinline","");el.preload="none";el.volume=1;el.muted=false;el.style.cssText="position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;bottom:0;left:0";document.body.append(el);remoteAudio.set(peer,el)}
 el.srcObject=stream;
 el.play().then(()=>status("Voice audio is connected.")).catch(e=>{console.warn("Remote audio playback:",e);status("Voice connected, but audio playback was blocked. Tap the page once and check your media volume.")});
}
async function microphone(){if(!navigator.mediaDevices?.getUserMedia)throw new Error("Microphone access is not available in this browser.");if(!localStream)localStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});return localStream}
function closePeer(peer){const p=peers.get(peer);if(p){try{p.pc.close()}catch{}if(p.stopSignal)p.stopSignal();if(p.stopIce)p.stopIce();peers.delete(peer)}const a=remoteAudio.get(peer);if(a){a.srcObject=null;a.remove();remoteAudio.delete(peer)}}
async function connectPeer(peer,session,kind,initiator){const peerKey=session+"::"+peer;if(!uid||!peer||peer===uid||peers.has(peerKey))return;await ensureRtcConfig();const stream=await microphone(),pc=new RTCPeerConnection(rtcConfig),base="voiceSignals/"+session+"/"+uid+"/"+peer,remote="voiceSignals/"+session+"/"+peer+"/"+uid;stream.getTracks().forEach(t=>pc.addTrack(t,stream));const state={pc,stopSignal:null,stopIce:null,pendingIce:[]};peers.set(peerKey,state);pc.ontrack=e=>audioFor(peerKey,e.streams[0]||new MediaStream([e.track]));pc.onicecandidate=e=>{if(e.candidate)push(ref(db,base+"/ice"),e.candidate.toJSON()).catch(error=>console.warn("[Royal Arena] ICE candidate signalling failed:",error))};pc.onicecandidateerror=e=>console.warn("[Royal Arena] ICE server gathering error:",{url:e.url,errorCode:e.errorCode,errorText:e.errorText});pc.onconnectionstatechange=()=>{if(pc.connectionState==="connected"){if(voiceConnectTimer){clearTimeout(voiceConnectTimer);voiceConnectTimer=null}status("Voice connection established.");if(activePrivateCall&&peerKey==="call_"+activePrivateCall.callId+"::"+activePrivateCall.peer)$("racState").textContent="Connected"}else if(pc.connectionState==="connecting")status("Connecting voice…");else if(pc.connectionState==="failed"){closePeer(peerKey);status("A direct voice route could not be established. This network may restrict peer-to-peer audio; try switching between Wi-Fi and mobile data.");if(activePrivateCall?.callId&&peerKey==="call_"+activePrivateCall.callId+"::"+activePrivateCall.peer)endPrivateCall(true).catch(console.warn)}else if(pc.connectionState==="closed"){closePeer(peerKey);status("Voice connection ended.")}};pc.oniceconnectionstatechange=()=>{if(pc.iceConnectionState==="checking")status("Checking the voice network route…");else if(pc.iceConnectionState==="connected"||pc.iceConnectionState==="completed")status("Voice network route established.");else if(pc.iceConnectionState==="failed")status("No direct voice route was found. This network may restrict peer-to-peer audio; try another connection.")};
state.stopSignal=onValue(ref(db,remote+"/description"),async snap=>{const d=snap.val();if(!d)return;try{if(d.type==="offer"&&pc.signalingState==="stable"){await pc.setRemoteDescription(d);for(const candidate of state.pendingIce.splice(0))await pc.addIceCandidate(candidate).catch(console.warn);const answer=await pc.createAnswer();await pc.setLocalDescription(answer);await set(ref(db,base+"/description"),{type:answer.type,sdp:answer.sdp,at:Date.now()})}else if(d.type==="answer"&&pc.signalingState==="have-local-offer"){await pc.setRemoteDescription(d);for(const candidate of state.pendingIce.splice(0))await pc.addIceCandidate(candidate).catch(console.warn)}}catch(e){console.warn("Voice signalling:",e);status("Could not establish voice connection: "+e.message)}});
state.stopIce=onChildAdded(ref(db,remote+"/ice"),snap=>{const c=snap.val();if(c){const candidate=new RTCIceCandidate(c);if(pc.remoteDescription)pc.addIceCandidate(candidate).catch(e=>console.warn("ICE candidate:",e));else state.pendingIce.push(candidate)}});
try{
 if(initiator){const offer=await pc.createOffer();await pc.setLocalDescription(offer);await set(ref(db,base+"/description"),{type:offer.type,sdp:offer.sdp,at:Date.now()})}
 return state;
}catch(error){closePeer(peerKey);throw error}
}
async function startRoomVoice(){if(!roomId||!uid)throw new Error("Join a multiplayer room first.");await microphone();roomVoiceOn=true;const memberRef=ref(db,"voiceRooms/"+roomId+"/members/"+uid);await set(memberRef,{uid,name,joinedAt:Date.now(),muted:false});onDisconnect(memberRef).remove();$("voiceRoomJoin").disabled=true;$("voiceRoomMute").disabled=false;$("voiceRoomLeave").disabled=false;status("Room voice is on. Connecting to everyone in the room…");if(roomStop)roomStop();roomStop=onValue(ref(db,"matches/"+roomId+"/players"),async snap=>{roomMembers=snap.val()||{};for(const peer of Object.keys(roomMembers)){if(peer===uid||peers.has(roomId+"::"+peer))continue;try{await connectPeer(peer,roomId,"room",uid.localeCompare(peer)<0)}catch(e){console.warn(e);status("Microphone/voice setup failed: "+e.message)}}for(const key of [...peers.keys()])if(key.startsWith(roomId+"::")&&!roomMembers[key.split("::").pop()])closePeer(key)});}
async function stopRoomVoice(){
 roomVoiceOn=false;
 if(roomStop){roomStop();roomStop=null}
 if(roomId&&uid)await remove(ref(db,"voiceRooms/"+roomId+"/members/"+uid)).catch(()=>{});
 const session=roomId;
 for(const key of [...peers.keys()]){
  if(key.startsWith(session+"::")){
   const peer=key.slice((session+"::").length);
   await Promise.all([
    remove(ref(db,"voiceSignals/"+session+"/"+uid+"/"+peer)).catch(()=>{}),
    remove(ref(db,"voiceSignals/"+session+"/"+peer+"/"+uid)).catch(()=>{})
   ]);
   closePeer(key);
  }
 }
 if(localStream&&!activePrivateCall){localStream.getTracks().forEach(t=>t.stop());localStream=null}
 if($("voiceRoomJoin"))$("voiceRoomJoin").disabled=!roomId;
 if($("voiceRoomMute"))$("voiceRoomMute").disabled=true;
 if($("voiceRoomLeave"))$("voiceRoomLeave").disabled=true;
 status(roomId?"Room voice is off.":"Join a room to enable voice chat.");
}
async function setMute(){muted=!muted;if(localStream)localStream.getAudioTracks().forEach(t=>t.enabled=!muted);$("voiceRoomMute").textContent=muted?"Unmute microphone":"Mute microphone";status(muted?"Your microphone is muted.":"Your microphone is live in the room.");}
async function isFriend(peer){const a=await get(ref(db,"friends/"+uid+"/"+peer));return a.exists()}
let privateMuted=false,privateSpeaker=true;
function ensureActiveCallPanel(){let p=$("royalActiveCall");if(p)return p;p=document.createElement("section");p.id="royalActiveCall";p.setAttribute("aria-label","Active voice call controls");p.innerHTML='<div class="rac-head"><span class="rac-title">ROYAL ARENA CALL</span><span class="rac-state" id="racState">Connecting…</span></div><div class="rac-person"><div class="rac-avatar">☎</div><div><div class="rac-name" id="racName">Player</div><div class="rac-sub" id="racSub">Private voice call</div></div></div><div class="rac-actions"><button type="button" id="racMute" aria-pressed="false"><span class="rac-icon">🎙️</span><span>Mute</span></button><button type="button" id="racEnd"><span class="rac-icon">📵</span><span>End call</span></button><button type="button" id="racSpeaker" aria-pressed="true"><span class="rac-icon">🔊</span><span>Speaker</span></button></div>';document.body.append(p);
$("racMute").onclick=()=>{privateMuted=!privateMuted;if(localStream)localStream.getAudioTracks().forEach(t=>t.enabled=!privateMuted);$("racMute").setAttribute("aria-pressed",String(privateMuted));$("racMute").lastElementChild.textContent=privateMuted?"Unmute":"Mute";$("racMute").firstElementChild.textContent=privateMuted?"🔇":"🎙️";};
$("racSpeaker").onclick=()=>{privateSpeaker=!privateSpeaker;for(const a of remoteAudio.values())a.volume=privateSpeaker?1:0;$("racSpeaker").setAttribute("aria-pressed",String(privateSpeaker));$("racSpeaker").lastElementChild.textContent=privateSpeaker?"Speaker":"Speaker off";$("racSpeaker").firstElementChild.textContent=privateSpeaker?"🔊":"🔈";};
$("racEnd").onclick=()=>endPrivateCall(true).catch(e=>status("Could not end call: "+e.message));return p;}
function showActiveCallPanel(person,state){ensureActiveCallPanel();$("racName").textContent=person||"Player";$("racState").textContent=state||"Connecting…";$("racSub").textContent="Private voice call";$("royalActiveCall").hidden=false;$("royalActiveCall").style.display="grid";}
function hideActiveCallPanel(){const p=$("royalActiveCall");if(p){p.hidden=true;p.style.display="none";}}
async function callFriend(peer,friendName,adminInitiated=false){
 unlockVoiceAudio();
 if(!uid||peer===uid)throw new Error("Select an accepted friend.");
 if(activePrivateCall)throw new Error("Finish your current private call first.");
 if(adminInitiated){
  if(!window.__royalCheckAdmin||!(await window.__royalCheckAdmin()))throw new Error("Only verified administrators can call players who are not friends.");
 }else{
  if(window.__royalEnsureFriendship)await window.__royalEnsureFriendship(peer);
  if(!(await isFriend(peer)))throw new Error("Voice calls are only available to accepted friends.");
 }
 const callId=push(ref(db,"voiceCalls/"+peer)).key;
 const incomingRef=ref(db,"voiceCalls/"+peer+"/"+callId),statusRef=ref(db,"voiceCallStatus/"+uid+"/"+callId);
 const callData={from:uid,fromName:name,to:peer,toName:friendName||"Friend",status:"ringing",createdAt:Date.now(),...(adminInitiated?{adminInitiated:true}:{})};
 activePrivateCall={callId,peer,caller:true,adminInitiated};
 showActiveCallPanel(friendName||"Player","Calling…");
 $("voicePrivateEnd").disabled=false;
 try{
  if(adminInitiated)await set(ref(db,"adminCallSessions/call_"+callId),{from:uid,to:peer,createdAt:Date.now()});
  await set(incomingRef,callData);
  await set(statusRef,callData);
  callStop=onValue(statusRef,async snap=>{
   const v=snap.val();
   if(!v||["declined","ended","missed"].includes(v.status)){
    const reason=v?.status==="declined"?"Friend declined the call.":v?.status==="missed"?"No answer. The call expired.":"Call ended.";
    await endPrivateCall(false);status(reason);return;
   }
   if(v.status==="accepted"&&activeCallTimer){clearTimeout(activeCallTimer);activeCallTimer=null;}
   if(v.status==="accepted"&&!peers.has("call_"+callId+"::"+peer)){
    try{
     await connectPeer(peer,"call_"+callId,"call",true);
     voiceConnectTimer=setTimeout(()=>{
      const connection=peers.get("call_"+callId+"::"+peer);
      if(activePrivateCall?.callId===callId&&connection&&connection.pc.connectionState!=="connected"){
       status("The call could not connect on this network. Try again on another connection.");
       endPrivateCall(true).catch(console.warn);
      }
     },25000);
     status("Connecting to "+friendName+"…");
    }catch(e){status("Call setup failed: "+e.message);await endPrivateCall(true)}
   }
  });
  activeCallTimer=setTimeout(async()=>{
   if(activePrivateCall?.callId!==callId||!activePrivateCall.caller)return;
   await update(incomingRef,{status:"missed",endedAt:Date.now()}).catch(()=>{});
   await update(statusRef,{status:"missed",endedAt:Date.now()}).catch(()=>{});
   if(activePrivateCall?.callId===callId)await endPrivateCall(false);
   status("No answer. The call has ended.");
  },45000);
  status("Calling "+friendName+"… waiting for them to answer.");
 }catch(error){await endPrivateCall(false);throw error}
}
window.royalVoiceCallFriend=callFriend;
window.__royalAdminCallPlayer=(peer,playerName)=>callFriend(peer,playerName,true);
async function acceptCall(callId,caller,callerName){
 unlockVoiceAudio();
 if(activePrivateCall)throw new Error("Finish your current call first.");
 const incoming=await get(ref(db,"voiceCalls/"+uid+"/"+callId)),call=incoming.val();
 if(!call||call.status!=="ringing"||Date.now()-Number(call.createdAt||0)>45000)throw new Error("This incoming call has expired.");
 if(call.adminInitiated===true){
  const verification=await window.__royalApiGet("/api/admin/contact/verify/"+encodeURIComponent(caller));
  if(!verification.activeAdmin||call.from!==caller||call.to!==uid)throw new Error("This administrator call is no longer authorised.");
 }else{
  if(window.__royalEnsureFriendship)await window.__royalEnsureFriendship(caller);
  if(!(await isFriend(caller)))throw new Error("This caller is not an accepted friend.");
 }
 const timer=incomingCallTimers.get(callId);if(timer)clearTimeout(timer);incomingCallTimers.delete(callId);
 activePrivateCall={callId,peer:caller,caller:false,adminInitiated:call.adminInitiated===true};
 showActiveCallPanel(callerName||"Player","Connecting…");
 $("voicePrivateEnd").disabled=false;
 try{
  await update(ref(db,"voiceCalls/"+uid+"/"+callId),{status:"accepted",answeredAt:Date.now()});
  await update(ref(db,"voiceCallStatus/"+caller+"/"+callId),{status:"accepted",answeredAt:Date.now()});
  callStop=onValue(ref(db,"voiceCalls/"+uid+"/"+callId),async snap=>{
   const current=snap.val();
   if(current?.status==="ended"||current?.status==="missed"){
    await endPrivateCall(false);status(current.status==="missed"?"The caller ended the unanswered call.":"Friend ended the call.");
   }
  });
  await connectPeer(caller,"call_"+callId,"call",false);
  voiceConnectTimer=setTimeout(()=>{
   const connection=peers.get("call_"+callId+"::"+caller);
   if(activePrivateCall?.callId===callId&&connection&&connection.pc.connectionState!=="connected"){
    status("The call could not connect on this network. Try again on another connection.");
    endPrivateCall(true).catch(console.warn);
   }
  },25000);
  status("Connecting to "+callerName+"…");
 }catch(error){status("Could not connect call: "+error.message);await endPrivateCall(true);throw error}
}
async function endPrivateCall(notify=true){
 const c=activePrivateCall;if(!c)return;
 if(activeCallTimer){clearTimeout(activeCallTimer);activeCallTimer=null}
 if(voiceConnectTimer){clearTimeout(voiceConnectTimer);voiceConnectTimer=null}
 if(callStop){callStop();callStop=null}
 closePeer("call_"+c.callId+"::"+c.peer);
 if(notify){
  const path="voiceCalls/"+(c.caller?c.peer:uid)+"/"+c.callId;
  await update(ref(db,path),{status:"ended",endedAt:Date.now()}).catch(()=>{});
  await update(ref(db,"voiceCallStatus/"+(c.caller?uid:c.peer)+"/"+c.callId),{status:"ended",endedAt:Date.now()}).catch(()=>{});
 }
 if(c.adminInitiated)await remove(ref(db,"adminCallSessions/call_"+c.callId)).catch(()=>{});
 await Promise.all([
  remove(ref(db,"voiceSignals/call_"+c.callId+"/"+uid+"/"+c.peer)).catch(()=>{}),
  remove(ref(db,"voiceSignals/call_"+c.callId+"/"+c.peer+"/"+uid)).catch(()=>{})
 ]);
 activePrivateCall=null;hideActiveCallPanel();$("voicePrivateEnd").disabled=true;
 if(localStream&&!roomVoiceOn){localStream.getTracks().forEach(t=>t.stop());localStream=null}
 status("Private call ended.");
}
function renderIncoming(callId,v){
 const box=$("voiceIncoming");if(!box)return;
 const row=document.createElement("article");row.className="voice-call-incoming";row.setAttribute("role","alert");
 const label=document.createElement("div");label.className="voice-call-label";
 const title=document.createElement("strong");title.textContent=v.adminInitiated===true?"Incoming administrator voice call":"Incoming voice call";
 const from=document.createElement("span");from.textContent=v.adminInitiated===true?(v.fromName||"A Royal Arena administrator")+" is contacting you":" "+(v.fromName||"Friend")+" is calling you";
 label.append(title,from);
 const actions=document.createElement("div");actions.className="voice-call-actions";
 const accept=document.createElement("button");accept.type="button";accept.className="sh-btn sh-primary";accept.textContent="Accept call";accept.setAttribute("aria-label","Accept voice call from "+(v.fromName||"Friend"));
 accept.onclick=async()=>{accept.disabled=true;decline.disabled=true;try{await acceptCall(callId,v.from,v.fromName||"Friend");row.remove()}catch(e){accept.disabled=false;decline.disabled=false;status("Could not accept call: "+e.message)}};
 const decline=document.createElement("button");decline.type="button";decline.className="sh-btn";decline.textContent="Decline";
 decline.onclick=async()=>{accept.disabled=true;decline.disabled=true;try{await Promise.all([update(ref(db,"voiceCalls/"+uid+"/"+callId),{status:"declined"}),update(ref(db,"voiceCallStatus/"+v.from+"/"+callId),{status:"declined"})]);row.remove()}catch(e){accept.disabled=false;decline.disabled=false;status("Could not decline call: "+e.message)}};
 actions.append(accept,decline);row.append(label,actions);box.append(row);
 const expiresAt=Number(v.createdAt||Date.now())+45000;
 const timer=setTimeout(async()=>{
  if(!row.isConnected)return;
  row.remove();incomingCallTimers.delete(callId);
  await update(ref(db,"voiceCalls/"+uid+"/"+callId),{status:"missed",endedAt:Date.now()}).catch(()=>{});
  await update(ref(db,"voiceCallStatus/"+v.from+"/"+callId),{status:"missed",endedAt:Date.now()}).catch(()=>{});
 },Math.max(0,expiresAt-Date.now()));
 incomingCallTimers.set(callId,timer);
}
function listenIncoming(){
 if(incomingStop)incomingStop();
 let box=$("voiceIncoming");
 if(!box){box=document.createElement("div");box.id="voiceIncoming";document.body.append(box)}
 if(box.parentElement!==document.body)document.body.append(box);
 box.setAttribute("role","region");box.setAttribute("aria-label","Incoming voice calls");box.setAttribute("aria-live","assertive");
 box.style.cssText="position:fixed;right:12px;bottom:12px;z-index:20001;width:min(380px,calc(100vw - 24px));max-height:55vh;overflow:auto;padding:8px;border:1px solid #d5ae67;border-radius:14px;background:#172638;color:#fff0d1;box-shadow:0 12px 36px #000a;display:grid;gap:8px";
 incomingStop=onValue(ref(db,"voiceCalls/"+uid),snap=>{
  if(!box)return;
  for(const timer of incomingCallTimers.values())clearTimeout(timer);
  incomingCallTimers.clear();
  box.replaceChildren();
  snap.forEach(c=>{
   const v=c.val()||{},age=Date.now()-Number(v.createdAt||0);
   if(v.status==="ringing"&&v.to===uid&&v.from!==uid&&age<=45000)renderIncoming(c.key,v);
   else if(age>30*86400000&&v.status!=="ringing")remove(ref(db,"voiceCalls/"+uid+"/"+c.key)).catch(()=>{});
  });
 },error=>{console.error("Incoming call listener:",error);status("Incoming call alerts are blocked by the database: "+error.message)});
}
window.royalVoiceCallFriend=(peer,friendName)=>callFriend(peer,friendName||"Friend").catch(e=>status(e.message));
window.addEventListener("royal:room",async e=>{const d=e.detail;if(roomId&&roomId!==d?.roomId)await stopRoomVoice();roomId=d?.roomId||null;if(d){uid=d.uid;name=d.name||"Player";$("voiceRoomJoin").disabled=false;status("Room joined. Enable your microphone to talk with everyone here.")}else{roomId=null;$("voiceRoomJoin").disabled=true;status("Join a room to enable voice chat.")}});
$("voiceRoomJoin").onclick=()=>startRoomVoice().catch(e=>status("Could not start room voice: "+e.message));$("voiceRoomMute").onclick=()=>setMute().catch(e=>status(e.message));$("voiceRoomLeave").onclick=()=>stopRoomVoice().catch(e=>status(e.message));$("voicePrivateEnd").onclick=()=>endPrivateCall(true).catch(e=>status(e.message));
window.__royalVoiceReady=new Promise(resolve=>{
 let firstAuthEvent=true;
 onAuthStateChanged(auth,async user=>{
  if(!user){
   if(activePrivateCall)await endPrivateCall(true).catch(error=>console.warn("Could not end call during sign-out:",error));
   if(roomVoiceOn)await stopRoomVoice().catch(error=>console.warn("Could not stop room voice during sign-out:",error));
   if(incomingStop){incomingStop();incomingStop=null;}
   for(const timer of incomingCallTimers.values())clearTimeout(timer);
   incomingCallTimers.clear();
   uid=null;
   if(firstAuthEvent){firstAuthEvent=false;resolve(false);}
   return;
  }
  try{
   await window.__royalAuthReady;
   const nextUid=user.uid;
   if(uid&&uid!==nextUid){
    if(activePrivateCall)await endPrivateCall(true);
    if(incomingStop){incomingStop();incomingStop=null;}
   }
   uid=nextUid;
   const p=await get(ref(db,"players/"+uid));
   name=p.val()?.name||"Player";
   listenIncoming();
   if(firstAuthEvent){firstAuthEvent=false;resolve(true);}
  }catch(e){
   status("Voice services unavailable: "+e.message);
   console.error("Royal voice startup:",e);
   if(firstAuthEvent){firstAuthEvent=false;resolve(false);}
  }
 });
});
window.addEventListener("beforeunload",()=>{if(localStream)localStream.getTracks().forEach(t=>t.stop());for(const peer of [...peers.keys()])closePeer(peer)});
