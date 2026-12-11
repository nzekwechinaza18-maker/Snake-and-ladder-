const firebaseConfig={apiKey:"AIzaSyDYc10RtyuCPtsDAXDNaaByvci2ng6DVOc",authDomain:"snakes-3eed9.firebaseapp.com",databaseURL:"https://snakes-3eed9-default-rtdb.firebaseio.com",projectId:"snakes-3eed9",storageBucket:"snakes-3eed9.firebasestorage.app",messagingSenderId:"981267337532",appId:"1:981267337532:web:b35f20b35f6326c9a70e39"};
const [appSdk,authSdk,dbSdk]=await Promise.all([import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"),import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),import("https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js")]);
const app=appSdk.getApps()[0]||appSdk.initializeApp(firebaseConfig);
export const auth=authSdk.getAuth(app);
export const db=dbSdk.getDatabase(app);
if(typeof window!=="undefined"){
 window.__royalFirebase={app,db,auth};
 window.__royalFirebaseReady=Promise.resolve(window.__royalFirebase);
}
let presenceUid=null,presenceTimer=null,presenceStop=null,presenceRef=null;
async function stopPresence(){
 if(presenceTimer){clearInterval(presenceTimer);presenceTimer=null;}
 if(presenceStop&&typeof document!=="undefined")document.removeEventListener("visibilitychange",presenceStop);
 presenceStop=null;
 const oldRef=presenceRef;presenceRef=null;presenceUid=null;
 if(oldRef){try{await dbSdk.set(oldRef,{online:false,lastSeen:Date.now()});await dbSdk.onDisconnect(oldRef).cancel();}catch(error){console.warn("[Royal Arena] Presence cleanup:",error);}}
}
async function startPresence(user){
 if(!user){await stopPresence();return;}
 if(presenceUid===user.uid&&presenceTimer)return;
 await stopPresence();
 presenceUid=user.uid;presenceRef=dbSdk.ref(db,"presence/"+user.uid);
 const currentRef=presenceRef;
 const heartbeat=()=>dbSdk.set(currentRef,{online:true,lastSeen:Date.now()}).catch(error=>console.warn("[Royal Arena] Presence heartbeat:",error));
 try{await dbSdk.onDisconnect(currentRef).set({online:false,lastSeen:Date.now()});await heartbeat();}
 catch(error){console.warn("[Royal Arena] Presence registration:",error);}
 if(typeof document!=="undefined"){
  presenceStop=()=>{if(presenceUid===user.uid)heartbeat();};
  document.addEventListener("visibilitychange",presenceStop);
 }
 presenceTimer=setInterval(()=>{if(presenceUid===user.uid)heartbeat();},45000);
}
export const authChanges=callback=>authSdk.onAuthStateChanged(auth,user=>{
 callback(user);
 startPresence(user).catch(error=>console.warn("[Royal Arena] Presence startup:",error));
});
export async function signIn(email,password){const r=await authSdk.signInWithEmailAndPassword(auth,email,password);return r.user;}
export async function updateUsername(name){const clean=String(name||"").trim().replace(/\\s+/g," ");if(clean.length<3||clean.length>18)throw new Error("Usernames must be 3–18 characters.");if(Array.from(clean).some(character=>".#$[]/".includes(character)))throw new Error("That username contains a character that cannot be used.");const result=await apiPost("/api/profile/name",{name:clean});await authSdk.updateProfile(auth.currentUser,{displayName:result.name});return result;}
export async function register(email,password,displayName){
 const requestedName=String(displayName||email.split("@")[0]).trim().replace(/\\s+/g," ");
 if(requestedName.length<3||requestedName.length>18)throw new Error("Choose a username with 3–18 characters.");
 if(Array.from(requestedName).some(character=>".#$[]/".includes(character)))throw new Error("That username contains a character that cannot be used.");
 const r=await authSdk.createUserWithEmailAndPassword(auth,email,password);
 const fallbackName="Player_"+r.user.uid.slice(0,8);
 await authSdk.updateProfile(r.user,{displayName:fallbackName});
 const code="RA"+Math.random().toString(36).slice(2,8).toUpperCase();
 await dbSdk.set(dbSdk.ref(db,"players/"+r.user.uid),{name:fallbackName,nameKey:fallbackName.toLowerCase(),elo:1000,starRating:"5.0",wins:0,losses:0,gamesPlayed:0,friendCode:code,createdAt:Date.now()});
 await authSdk.sendEmailVerification(r.user);
 try{await updateUsername(requestedName);}catch(error){if(error.message?.includes("already in use")||error.message?.includes("just claimed"))throw new Error("Your account was created, but that username is already taken. Choose a different username in your profile.");throw error;}
 return auth.currentUser||r.user;
}

const API="https://royal-arena-multiplayer-api.onrender.com";
async function apiPost(path,body={}){
 const user=auth.currentUser;if(!user)throw new Error("Sign in before performing this action.");
 const token=await user.getIdToken();
 const response=await fetch(API+path,{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||("Multiplayer service returned "+response.status+"."));
 return data;
}
async function apiGet(path){
 const user=auth.currentUser;if(!user)throw new Error("Sign in before performing this action.");
 const token=await user.getIdToken();
 const response=await fetch(API+path,{headers:{"Authorization":"Bearer "+token},cache:"no-store"});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||("Multiplayer service returned "+response.status+"."));
 return data;
}
export async function ensureFriendship(friendUid){return apiPost("/api/friends/ensure",{friendUid});}
export async function acceptFriendRequest(request){
 if(!request?.from||!request?.id)throw new Error("This friend request is incomplete.");
 await ensureFriendship(request.from);
 await dbSdk.remove(dbSdk.ref(db,`friendRequests/${auth.currentUser.uid}/${request.id}`));
 return true;
}
export function watchChallenges(callback){
 const user=auth.currentUser;if(!user)return()=>{};
 return dbSdk.onValue(dbSdk.ref(db,`challenges/${user.uid}`),snap=>callback(Object.entries(snap.val()||{}).map(([id,value])=>({id,...value}))));
}
export function watchFriends(callback){
 const user=auth.currentUser;if(!user)return()=>{};
 return dbSdk.onValue(dbSdk.ref(db,`friends/${user.uid}`),snap=>callback(Object.entries(snap.val()||{}).map(([uid,value])=>({uid,...value}))));
}
export async function sendBoardGameChallenge(targetUid,gameType){
 if(!["chess","uno","snake"].includes(gameType))throw new Error("Choose a supported Royal Arena game.");
 const user=auth.currentUser;if(!user||!targetUid||targetUid===user.uid)throw new Error("Choose an accepted friend.");
 await ensureFriendship(targetUid);
 const mine=await dbSdk.get(dbSdk.ref(db,`friends/${user.uid}/${targetUid}`));
 if(!mine.exists())throw new Error("You can challenge only an accepted friend.");
 const roomId=dbSdk.push(dbSdk.ref(db,"matches")).key,now=Date.now(),profile=(await dbSdk.get(dbSdk.ref(db,"players/"+user.uid))).val()||{};
 let code=null;
 for(let attempt=0;attempt<25;attempt++){
  const letters="ABCDEFGHJKLMNPQRSTUVWXYZ",digits="0123456789";
  const candidate=Array.from({length:3},()=>letters[Math.floor(Math.random()*letters.length)]).join("")+Array.from({length:3},()=>digits[Math.floor(Math.random()*10)]).join("");
  const reservation=await dbSdk.runTransaction(dbSdk.ref(db,"roomCodes/"+candidate),current=>current===null?{roomId,host:user.uid,at:now}:undefined,{applyLocally:false});
  if(reservation.committed){code=candidate;break;}
 }
 if(!code)throw new Error("Could not reserve a private room code. Please retry.");
 const name=String(profile.name||user.displayName||"Player").slice(0,18),format=gameType==="chess"?"1v1":gameType==="uno"?"4p":"1v1";
 const room={host:user.uid,hostName:name,format,diceCount:1,visibility:"private",joinCode:code,status:"waiting",createdAt:now,players:{[user.uid]:{name,team:0,joinedAt:now}},gameType};
 try{
  await dbSdk.update(dbSdk.ref(db),{["matches/"+roomId]:room});
  await dbSdk.set(dbSdk.ref(db,`challenges/${targetUid}/${roomId}`),{from:user.uid,fromName:name,roomId,at:now,gameType});
 }catch(error){await dbSdk.remove(dbSdk.ref(db,"roomCodes/"+code)).catch(()=>{});throw error;}
 return {roomId,code,name:mine.val()?.name||"your friend"};
}
export async function joinRoomByCode(rawCode){
 const user=auth.currentUser;if(!user)throw new Error("Sign in to join a private match.");
 const code=String(rawCode||"").trim().toUpperCase();
 if(!/^[A-Z]{3}[0-9]{3}$/.test(code))throw new Error("Enter a room code with three letters followed by three numbers.");
 const reservation=await dbSdk.get(dbSdk.ref(db,"roomCodes/"+code));
 if(!reservation.exists())throw new Error("That private room code was not found.");
 const roomId=reservation.val()?.roomId;if(!roomId)throw new Error("This room code is no longer valid.");
 const roomSnap=await dbSdk.get(dbSdk.ref(db,"matches/"+roomId));
 if(!roomSnap.exists())throw new Error("That private room is no longer available.");
 const gameType=roomSnap.val()?.gameType||"snake";
 if(!["snake","chess","uno"].includes(gameType))throw new Error("This room uses an unsupported game.");
 await apiPost("/api/matches/"+encodeURIComponent(roomId)+"/join",{code});
 let started;
 if(gameType==="chess"||gameType==="uno")started=await apiPost("/api/board-games/"+encodeURIComponent(roomId)+"/start",{});
 else started=await apiPost("/api/matches/"+encodeURIComponent(roomId)+"/start",{});
 return {roomId,code,gameType,state:started?.state||null,hand:started?.hand||null};
}
export async function acceptBoardGameChallenge(roomId,gameType){
 const user=auth.currentUser;if(!user)throw new Error("Sign in to accept this challenge.");
 const challengeSnap=await dbSdk.get(dbSdk.ref(db,`challenges/${user.uid}/${roomId}`));
 if(!challengeSnap.exists())throw new Error("This challenge is no longer available.");
 const invitation=challengeSnap.val(),codeSnap=await dbSdk.get(dbSdk.ref(db,"matches/"+roomId+"/joinCode")),code=codeSnap.val()||"";
 await apiPost("/api/matches/"+encodeURIComponent(roomId)+"/join",{code});
 let started=null;
 if(gameType==="chess"||gameType==="uno")started=await apiPost("/api/board-games/"+encodeURIComponent(roomId)+"/start",{});else started=await apiPost("/api/matches/"+encodeURIComponent(roomId)+"/start",{});
 await dbSdk.remove(dbSdk.ref(db,`challenges/${user.uid}/${roomId}`));
 return {roomId,code,gameType,state:started?.state||null,hand:started?.hand||null,opponent:invitation.fromName||"Friend"};
}
export async function boardGameAction(roomId,action){return apiPost("/api/board-games/"+encodeURIComponent(roomId)+"/action",action);}
export async function rollSnakeOnline(roomId){return apiPost("/api/matches/"+encodeURIComponent(roomId)+"/roll",{actionId:auth.currentUser.uid+"-"+crypto.randomUUID()});}
export async function useSnakePower(roomId,powerIndex){return apiPost("/api/matches/"+encodeURIComponent(roomId)+"/power",{actionId:auth.currentUser.uid+"-"+crypto.randomUUID(),powerIndex});}
export function watchSnakeMatch(roomId,callback){
 return dbSdk.onValue(dbSdk.ref(db,`matches/${roomId}/gameState`),snap=>{if(snap.exists())callback(snap.val());});
}
export async function getBoardGameState(roomId){return apiGet("/api/board-games/"+encodeURIComponent(roomId)+"/state");}
export function watchBoardGameState(roomId,callback){
 return dbSdk.onValue(dbSdk.ref(db,`matches/${roomId}/gameState`),async snap=>{if(!snap.exists())return;try{callback(await getBoardGameState(roomId));}catch(error){callback({error:error.message});}});
}

export async function getAdminOverview(){
 const user=auth.currentUser;if(!user||user.isAnonymous)throw new Error("Sign in with an administrator account.");
 await user.reload();const fresh=auth.currentUser;if(!fresh?.emailVerified)throw new Error("Verify your email before using administration.");
 const token=await fresh.getIdTokenResult(true),role=fresh.email?.toLowerCase()==="nzekwechinaza18@gmail.com"&&token.claims.email_verified===true?"super":token.claims.email_verified===true&&token.claims.admin===true?"admin":"none";
 if(role==="none")throw new Error("This account does not have administrator permission.");
 return {role,data:await apiGet("/api/admin/overview")};
}
export async function setAdminRole(email,action){
 const access=await getAdminOverview();if(access.role!=="super")throw new Error("Only the verified super administrator can change admin roles.");
 if(!["grant","revoke"].includes(action))throw new Error("Unsupported admin action.");
 return apiPost("/api/admin/roles",{email:String(email||"").trim(),action});
}
export async function signOut(){return authSdk.signOut(auth);}
export async function searchPlayers(term){
 const value=String(term||"").trim().toLowerCase();if(value.length<3)throw new Error("Enter at least 3 characters.");
 const snap=await dbSdk.get(dbSdk.ref(db,"players"));const all=snap.val()||{};
 return Object.entries(all).filter(([uid,p])=>uid!==auth.currentUser?.uid&&((p.nameKey||"").includes(value)||String(p.friendCode||"").toLowerCase()===value)).slice(0,12).map(([uid,p])=>({uid,name:p.name||"Player",friendCode:p.friendCode||""}));
}
export async function sendFriendRequest(target){
 const user=auth.currentUser;if(!user)throw new Error("Sign in to add friends.");
 if(!target?.uid||target.uid===user.uid)throw new Error("Choose another player.");
 const id=crypto.randomUUID().replaceAll("-","");const base=dbSdk.ref(db);
 await dbSdk.set(dbSdk.child(base,`friendRequests/${target.uid}/${id}`),{from:user.uid,fromName:user.displayName||user.email?.split("@")[0]||"Player",at:Date.now()});
 await dbSdk.set(dbSdk.child(base,`outgoingRequests/${user.uid}/${target.uid}`),{requestId:id,toName:target.name||"Player",at:Date.now()});
 return id;
}
export function watchFriendRequests(callback){
 const user=auth.currentUser;if(!user)return()=>{};
 return dbSdk.onValue(dbSdk.ref(db,`friendRequests/${user.uid}`),snap=>callback(Object.entries(snap.val()||{}).map(([id,v])=>({id,...v}))));
}
export function watchPlayerPresence(uid,callback){
 return dbSdk.onValue(dbSdk.ref(db,`presence/${uid}`),snap=>callback(snap.val()||{}));
}

export async function ensureMyFriendCode(){
 const user=auth.currentUser;if(!user)throw new Error('Sign in to view your Friend Code.');
 const profileRef=dbSdk.ref(db,'players/'+user.uid),mine=dbSdk.ref(db,'players/'+user.uid+'/friendCode');
 const codeIndex=dbSdk.ref(db,'friendCodeByUid/'+user.uid);
 const [profileSnap,indexSnap]=await Promise.all([dbSdk.get(profileRef),dbSdk.get(codeIndex)]);
 const profile=profileSnap.val()||{},indexedCode=String(indexSnap.val()||'').toUpperCase();
 if(indexedCode){if(String(profile.friendCode||'').toUpperCase()!==indexedCode)await dbSdk.set(mine,indexedCode);return indexedCode;}
 const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',displayName=String(profile.name||user.displayName||'Player').slice(0,18);
 for(let attempt=0;attempt<40;attempt++){
  let candidate=attempt===0?String(profile.friendCode||'').toUpperCase():'';
  if(!/^RA[A-Z0-9]{6}$/.test(candidate)){candidate='RA';for(let i=0;i<6;i++)candidate+=alphabet[Math.floor(Math.random()*alphabet.length)];}
  const claimRef=dbSdk.ref(db,'friendCodes/'+candidate);
  const claim=await dbSdk.runTransaction(claimRef,current=>current===null?{uid:user.uid,name:displayName,createdAt:Date.now()}:(current?.uid===user.uid?current:undefined),{applyLocally:false});
  if(!claim.committed)continue;
  await dbSdk.set(codeIndex,candidate);
  await dbSdk.set(mine,candidate);
  return candidate;
 }
 throw new Error('Could not reserve a unique Friend Code. Please try again.');
}
export function watchPlayerProfile(callback){
 const user=auth.currentUser;if(!user)return()=>{};
 return dbSdk.onValue(dbSdk.ref(db,`players/${user.uid}`),snap=>callback(snap.val()||{}));
}
export async function recordSnakeMatch(matchId){
 if(!matchId)throw new Error("A completed Snake match is required.");
 return apiPost("/api/matches/"+encodeURIComponent(matchId)+"/record",{});
}
export async function recordBoardGameMatch(matchId){
 if(!matchId)throw new Error("A completed Chess or UNO match is required.");
 return apiPost("/api/board-games/"+encodeURIComponent(matchId)+"/record",{});
}
function friendChatPath(friendUid){
 const user=auth.currentUser;if(!user)throw new Error("Sign in to message friends.");
 if(!friendUid||friendUid===user.uid)throw new Error("Choose an accepted friend.");
 const ids=[user.uid,friendUid].sort();
 return `friendChats/${ids[0]}/${ids[1]}/messages`;
}
export function watchFriendMessages(friendUid,callback){
 const path=friendChatPath(friendUid);
 const messagesQuery=dbSdk.query(dbSdk.ref(db,path),dbSdk.orderByChild("at"),dbSdk.limitToLast(100));
 return dbSdk.onValue(messagesQuery,snap=>callback(Object.entries(snap.val()||{}).map(([id,value])=>({id,...value}))));
}
export async function sendFriendMessage(friendUid,message){
 const user=auth.currentUser;if(!user)throw new Error("Sign in to message friends.");
 const text=String(message||"").trim();if(!text||text.length>240)throw new Error("Messages must be 1–240 characters.");
 await ensureFriendship(friendUid);
 const [mine,profile]=await Promise.all([
  dbSdk.get(dbSdk.ref(db,`friends/${user.uid}/${friendUid}`)),
  dbSdk.get(dbSdk.ref(db,`players/${user.uid}`))
 ]);
 if(!mine.exists())throw new Error("You can message accepted friends only.");
 const name=String(profile.val()?.name||user.displayName||"Player").slice(0,18);
 const messageRef=dbSdk.push(dbSdk.ref(db,friendChatPath(friendUid)));
 await dbSdk.set(messageRef,{uid:user.uid,name,text,at:Date.now()});
 return messageRef.key;
}


export function firebaseStatus(){return {connected:!!auth,project:firebaseConfig.projectId,user:auth.currentUser||null};}

export async function getAdminInbox(){
 const access=await getAdminOverview();return apiGet("/api/admin/contact/inbox");
}
export async function getAdminConversation(adminUid,playerUid){
 return apiGet("/api/admin/contact/messages/"+encodeURIComponent(adminUid)+"/"+encodeURIComponent(playerUid));
}
export async function sendAdminMessage(adminUid,playerUid,text){
 const value=String(text||"").trim();if(!value||value.length>240)throw new Error("Messages must be 1–240 characters.");
 return apiPost("/api/admin/contact/messages/"+encodeURIComponent(adminUid)+"/"+encodeURIComponent(playerUid),{text:value});
}
if(typeof window!=="undefined"){
 window.__royalCheckAdmin=async()=>{try{const access=await getAdminOverview();return access.role==="super"||access.role==="admin";}catch{return false;}};
 window.__royalEnsureFriendship=ensureFriendship;
 window.__royalApiGet=apiGet;
}

export function watchNewsPosts(callback){
 const q=dbSdk.query(dbSdk.ref(db,"newsPosts"),dbSdk.orderByChild("at"),dbSdk.limitToLast(100));
 return dbSdk.onValue(q,snap=>callback(Object.entries(snap.val()||{}).map(([id,value])=>({id,...value})).sort((a,b)=>Number(b.at||0)-Number(a.at||0))));
}
export async function createNewsPost(headline,body){
 const user=auth.currentUser;if(!user)throw new Error("Sign in to publish news.");
 const title=String(headline||"").trim(),text=String(body||"").trim();
 if(title.length<3||title.length>100)throw new Error("Headlines must be 3–100 characters.");
 if(text.length<1||text.length>2000)throw new Error("News stories must be 1–2,000 characters.");
 const profileSnap=await dbSdk.get(dbSdk.ref(db,"players/"+user.uid)),profile=profileSnap.val()||{};
 const ref=dbSdk.push(dbSdk.ref(db,"newsPosts"));
 await dbSdk.set(ref,{uid:user.uid,name:String(profile.name||user.displayName||"Player").slice(0,18),headline:title,body:text,at:Date.now()});
 return ref.key;
}
export function watchFeedComments(postId,callback){
 const safeId=String(postId||"").replace(/[^a-zA-Z0-9_-]/g,"");
 if(!safeId)throw new Error("Choose a valid post.");
 const q=dbSdk.query(dbSdk.ref(db,`feedComments/${safeId}`),dbSdk.orderByChild("at"),dbSdk.limitToLast(100));
 return dbSdk.onValue(q,snap=>callback(Object.entries(snap.val()||{}).map(([id,value])=>({id,...value}))));
}
export async function sendFeedComment(postId,message){
 const user=auth.currentUser;if(!user)throw new Error("Sign in to comment.");
 const safeId=String(postId||"").replace(/[^a-zA-Z0-9_-]/g,"");
 const text=String(message||"").trim();
 if(!safeId)throw new Error("Choose a valid post.");
 if(!text||text.length>500)throw new Error("Comments must be 1–500 characters.");
 const profileSnap=await dbSdk.get(dbSdk.ref(db,`players/${user.uid}`));
 const profile=profileSnap.val()||{};
 const ref=dbSdk.push(dbSdk.ref(db,`feedComments/${safeId}`));
 await dbSdk.set(ref,{uid:user.uid,name:String(profile.name||user.displayName||"Player").slice(0,18),text,at:Date.now()});
 return ref.key;
}
