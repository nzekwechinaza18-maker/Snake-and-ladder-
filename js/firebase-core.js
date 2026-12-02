
// Load Firebase modules dynamically so CDN/import failures are reported directly
// instead of leaving the lobby waiting for an uninformative timeout.
let initializeApp,getApps,getDatabase,ref,set,get,update,push,remove,onValue,onChildAdded,query,orderByChild,equalTo,limitToLast,runTransaction,onDisconnect;
let getAuth,signInAnonymously,createUserWithEmailAndPassword,signInWithEmailAndPassword,EmailAuthProvider,linkWithCredential,signOut,sendEmailVerification,onAuthStateChanged,setPersistence,browserLocalPersistence;
let resolveRoyalFirebaseReady,rejectRoyalFirebaseReady;
window.__royalFirebaseReady=new Promise((resolve,reject)=>{resolveRoyalFirebaseReady=resolve;rejectRoyalFirebaseReady=reject});
window.__royalFirebaseReady.catch(()=>{});
try{
 const [appModule,databaseModule,authModule]=await Promise.all([
  import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"),
  import("https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js"),
  import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js")
 ]);
 ({initializeApp,getApps}=appModule);
 ({getDatabase,ref,set,get,update,push,remove,onValue,onChildAdded,query,orderByChild,equalTo,limitToLast,runTransaction,onDisconnect}=databaseModule);
 ({getAuth,signInAnonymously,createUserWithEmailAndPassword,signInWithEmailAndPassword,EmailAuthProvider,linkWithCredential,signOut,sendEmailVerification,onAuthStateChanged,setPersistence,browserLocalPersistence}=authModule);
 window.__royalAuthModuleState="imports-ready";
}catch(importError){
 const detail=String(importError?.message||importError||"Unknown Firebase import error");
 window.__royalAuthModuleError=detail;
 window.__royalAuthModuleState="import-failed";
 console.error("[Royal Arena] Firebase module import failed:",importError);
 const status=document.getElementById("shAuthStatus");
 if(status)status.textContent="Firebase SDK import failed: "+detail;
 window.dispatchEvent(new CustomEvent("royal:auth-module-error",{detail}));
 rejectRoyalFirebaseReady(importError);
 throw importError;
}
const cfg={apiKey:"AIzaSyDYc10RtyuCPtsDAXDNaaByvci2ng6DVOc",authDomain:"snakes-3eed9.firebaseapp.com",databaseURL:"https://snakes-3eed9-default-rtdb.firebaseio.com",projectId:"snakes-3eed9",storageBucket:"snakes-3eed9.firebasestorage.app",messagingSenderId:"981267337532",appId:"1:981267337532:web:b35f20b35f6326c9a70e39"};
let app,db,auth;
try{
 const existingApp=getApps().find(item=>item.name==="[DEFAULT]");
 app=existingApp||initializeApp(cfg);
 db=getDatabase(app);
 auth=getAuth(app);
 if(!app||!db||!auth)throw new Error("Firebase SDK returned an empty app, database, or auth instance.");
 window.__royalFirebase={app,db,auth};
 window.__royalFirebaseInitState="ready";
 resolveRoyalFirebaseReady(window.__royalFirebase);
}catch(initError){
 const detail=String(initError?.message||initError||"Unknown initialization error");
 window.__royalFirebaseInitState="failed";
 window.__royalFirebaseInitError=detail;
 console.error("[Royal Arena] Firebase app/database/auth initialization failed:",initError);
 const status=document.getElementById("shAuthStatus");
 if(status)status.textContent="Firebase initialization failed: "+detail;
 rejectRoyalFirebaseReady(initError);
 throw initError;
}
const $=id=>document.getElementById(id);
let me=null,profile=null,activeRoom=null,stopChat=null,stopRoom=null,stopGameState=null,stopTyping=null,queueTimeout=null,typingTimer=null,chatPrimed=false,chatSeenKeys=new Set(),unreadChatCount=0,rematchResettingRoom=null,rematchPromptedFor=null;let friendPresenceStops={},stopFriendChat=null,activeFriendChat=null,activeFriendUid=null;
let socialNotifStops=[],friendChatNotifStops={},socialUnreadFriends={},socialFriendNames={},socialMissedCalls=[],socialOutgoingMissedCalls=[],socialPendingChallenges=0,socialPendingRequests=0;
let stopLeaderboard=null,stopPublicRooms=null,stopSocialData=null;
const say=t=>{$("shStatus").textContent=t;const friendStatus=$("shFriendStatus");if(friendStatus)friendStatus.textContent=t},msay=t=>$("shMatchStatus").textContent=t;
const safeName=s=>String(s||"").trim().replace(/[.#$\[\]\/]/g,"").slice(0,18);
function authFields(){return{email:$("shEmail").value.trim().toLowerCase(),password:$("shPassword").value}}
function validateAuth(){const{email,password}=authFields();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error("Enter a valid email address.");if(password.length<6)throw new Error("Password must contain at least 6 characters.");return{email,password}}
function setAuthStatus(message){$("shAuthStatus").textContent=message}
async function ensurePlayerProfile(user){
 if(!user?.uid)throw new Error("Firebase did not return a signed-in user.");
 me=user;
 const playerRef=ref(db,"players/"+user.uid),snap=await get(playerRef);
 const existing=snap.exists()?(snap.val()||{}):{};
 const fallbackName="Player_"+user.uid.slice(0,8);
 profile={
  ...existing,
  name:safeName(existing.name)||fallbackName,
  nameKey:existing.nameKey||key(safeName(existing.name)||fallbackName),
  elo:Number.isFinite(Number(existing.elo))?Number(existing.elo):1000,
  starRating:existing.starRating||"5.0",
  wins:Number.isFinite(Number(existing.wins))?Number(existing.wins):0,
  losses:Number.isFinite(Number(existing.losses))?Number(existing.losses):0,
  createdAt:existing.createdAt||Date.now()
 };
 if(!snap.exists())await set(playerRef,profile);
 else{
  const missing={};
  for(const field of ["name","nameKey","elo","starRating","wins","losses","createdAt"])
   if(existing[field]===undefined||existing[field]===null||existing[field]==="")missing[field]=profile[field];
  if(Object.keys(missing).length)await update(playerRef,missing);
 }
 return profile;
}
async function settleInitialAuth(){
 const pending=window.__royalAuthReady;
 if(pending&&typeof pending.then==="function"){
  try{await Promise.race([pending.catch(error=>{console.warn("Initial guest sign-in did not complete; continuing with email authentication:",error);}),new Promise(resolve=>setTimeout(resolve,8000))]);}
  catch(error){console.warn("Initial Firebase auth wait:",error);}
 }
}
async function saveAccountName(user,name){
 name=safeName(name);if(name.length<3)throw new Error("Choose a username with at least 3 characters.");
 await ensurePlayerProfile(user);
 const result=await royalApi("/api/profile/name",{name});
 const saved=await get(ref(db,"players/"+user.uid));
 if(!saved.exists()||saved.val().name!==result.name)throw new Error("The server could not confirm the saved username.");
 profile=saved.val();me=user;
 $("shName").value=profile.name;$("shIdentity").textContent=profile.name+" • ELO "+profile.elo+" • ⭐ "+profile.starRating;
 return profile.name;
}
async function createRoyalAccount(name,email,password){
 name=safeName(name);email=String(email||"").trim().toLowerCase();
 if(name.length<3)throw new Error("Username must contain at least 3 characters.");
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error("Enter a valid email address.");
 if(String(password||"").length<6)throw new Error("Password must contain at least 6 characters.");
 await settleInitialAuth();
 const currentUser=auth.currentUser;
 const usernameKey=key(name);
 if(currentUser){
  const usernameMatches=await get(query(ref(db,"players"),orderByChild("nameKey"),equalTo(usernameKey),limitToLast(10)));
  let usernameTaken=false;
  usernameMatches.forEach(c=>{if(!currentUser.isAnonymous||c.key!==currentUser.uid)usernameTaken=true;});
  if(usernameTaken)throw new Error("That username is already taken. Please choose another.");
 }
 let user;
 if(currentUser?.isAnonymous){
  try{const credential=EmailAuthProvider.credential(email,password);const result=await linkWithCredential(currentUser,credential);user=result.user;}
  catch(error){if(error?.code==="auth/credential-already-in-use"||error?.code==="auth/email-already-in-use")throw new Error("This email already has an account. Use Log in instead.");throw readableAuthError(error);}
 }else{
  try{const result=await createUserWithEmailAndPassword(auth,email,password);user=result.user;}
  catch(error){throw readableAuthError(error);}
 }
 let profileNameSaved=true,profileWarning="";
 try{await saveAccountName(user,name);}
 catch(error){
  profileNameSaved=false;profileWarning=error?.message||"Your account was created, but your username could not be saved yet.";
  console.warn("[Royal Arena] Account created; profile name save needs retry:",error);
  try{await ensurePlayerProfile(user);}catch(profileError){console.warn("[Royal Arena] Default profile could not be loaded:",profileError);}
 }
 if(user.email?.toLowerCase()==="nzekwechinaza18@gmail.com"&&!user.emailVerified){
  try{await sendEmailVerification(user);}
  catch(error){console.warn("[Royal Arena] Verification email could not be sent automatically:",error);profileWarning+=(profileWarning?" ":"")+"Verification email could not be sent; use Forgot password or request verification again later.";}
 }
 showAuthState(user);
 return {name:profileNameSaved?(profile?.name||name):(profile?.name||name),email:user.email,profileNameSaved,profileWarning,adminVerificationRequired:user.email?.toLowerCase()==="nzekwechinaza18@gmail.com"&&!user.emailVerified};
}
function readableAuthError(error){
 const messages={
  "auth/unauthorized-domain":"This game website is not authorised in Firebase Authentication. In Firebase Console, open Authentication → Settings → Authorized domains and add snake-and-ladder-pshr.onrender.com.",
  "auth/operation-not-allowed":"Email/password sign-in is disabled. In Firebase Console, open Authentication → Sign-in method and enable Email/Password.",
  "auth/network-request-failed":"Firebase Authentication could not be reached. Check the connection or whether a network filter is blocking Firebase.",
  "auth/invalid-api-key":"The Firebase web API key is invalid. Check the Firebase web app configuration.",
  "auth/invalid-credential":"The email or password is incorrect, or no account exists for that email.",
  "auth/too-many-requests":"Firebase temporarily blocked sign-in attempts. Wait a while before trying again.",
  "auth/user-disabled":"This account has been disabled in Firebase Authentication.",
  "auth/email-already-in-use":"This email already has an account. Use Log in instead.",
  "auth/weak-password":"Choose a stronger password with at least 6 characters.",
  "auth/invalid-email":"Enter a valid email address.",
  "auth/user-not-found":"No account was found for that email address.",
  "auth/wrong-password":"The password is incorrect. Check it and try again.",
  "auth/credential-already-in-use":"This email already belongs to another account. Use Log in instead.",
  "auth/requires-recent-login":"For security, sign in again before making this account change."
 };
 return new Error(messages[error?.code]||error?.message||"Firebase sign-in failed. Please try again.");
}
async function loginRoyalAccount(email,password){
 email=String(email||"").trim().toLowerCase();
 if(!email||!password)throw new Error("Enter your email and password.");
 await settleInitialAuth();
 let result;
 try{result=await signInWithEmailAndPassword(auth,email,password);}
 catch(error){throw readableAuthError(error);}
 const user=result.user;
 try{await user.reload();await user.getIdToken(true);}
 catch(error){console.warn("[Royal Arena] Sign-in succeeded, but refreshing the account token was unsuccessful:",error);}
 if(user.email?.toLowerCase()==="nzekwechinaza18@gmail.com"&&!user.emailVerified){
  try{await sendEmailVerification(user);}
  catch(error){console.warn("[Royal Arena] Verification email could not be sent automatically:",error);}
 }
 try{await ensurePlayerProfile(user);}
 catch(error){
  if(error?.code==="PERMISSION_DENIED"||/permission_denied|permission denied/i.test(error?.message||""))
   throw new Error("Your password was accepted and you are signed in, but Firebase Database denied access to your player profile. The login credentials are valid; the database access rules need correction.");
  throw new Error("Your password was accepted and you are signed in, but Royal Arena could not load your saved profile: "+(error?.message||"Database error"));
 }
 $("shName").value=profile.name;
 $("shIdentity").textContent=profile.name+" • ELO "+profile.elo+" • ⭐ "+(profile.starRating||"5.0");
 showAuthState(user);
 try{await updateAdminVisibility();}catch(error){console.warn("[Royal Arena] Admin status refresh failed:",error);}
 return {name:profile.name,email:user.email};
}
window.__royalAuthReady=Promise.resolve(false);
window.__royalCreateAccount=createRoyalAccount;
window.__royalSaveGuestName=async name=>saveAccountName(auth.currentUser,name);
window.__royalLogin=loginRoyalAccount;
window.__royalAuthModuleState="auth-ready";
window.__royalResetPassword=async email=>{email=String(email||"").trim().toLowerCase();if(!email)throw new Error("Enter your email address first.");const {sendPasswordResetEmail}=await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");await sendPasswordResetEmail(auth,email);return true;};

function showAuthState(user){$("shLogout").hidden=!!user?.isAnonymous;setAuthStatus(user?.isAnonymous?"Guest account active. Create an account to preserve this profile across devices.":(user?.email?.toLowerCase()==="nzekwechinaza18@gmail.com"&&!user.emailVerified?"Super Admin account signed in. Verify your email using the link sent to your inbox, then reload Royal Arena to unlock the Admin dashboard.":"Permanent account active: "+(user?.email||"Email account")+". Your progress is linked to this account."));}
const ADMIN_EMAIL="nzekwechinaza18@gmail.com";
let adminAuthorized=false, adminRole="none", adminRefreshTimer=null;
async function isVerifiedSuperAdmin(){
 const user=auth.currentUser;
 if(!user||user.isAnonymous)return false;
 try{
  await user.reload();
  const fresh=auth.currentUser;
  if(!fresh||!fresh.emailVerified)return false;
  const token=await fresh.getIdTokenResult(true);
  if(fresh.email?.toLowerCase()===ADMIN_EMAIL&&token.claims.email_verified===true){adminRole="super";return true;}
  if(token.claims.email_verified===true&&token.claims.admin===true){adminRole="admin";return true;}
  adminRole="none";return false;
 }catch(error){adminRole="none";console.warn("Admin verification check failed:",error);return false}
}
async function updateAdminVisibility(){
 adminAuthorized=await isVerifiedSuperAdmin();
 const homeButton=$("adminHomeOpen");if(homeButton)homeButton.hidden=!adminAuthorized;
 if(!adminAuthorized&&$("adminDashboard").classList.contains("open")){closeAdminDashboard();window.__royalReturnHome?.();}
 if(adminAuthorized)$("adminIdentity").textContent=(adminRole==="super"?"SUPER ADMIN • ":"ADMIN • ")+(auth.currentUser?.email||"verified account");
 return adminAuthorized;
}
function closeAdminDashboard(){$("adminDashboard").classList.remove("open");}

let adminContactTarget=null,adminContactTimer=null,adminPlayerChatTarget=null,adminPlayerChatTimer=null,adminInboxTimer=null;
function renderAdminMessages(box,messages,currentUid){
 box.replaceChildren();
 (messages||[]).forEach(m=>{const line=document.createElement("div"),meta=document.createElement("small"),body=document.createElement("div");line.className="sh-msg"+(m.uid===currentUid?" mine":"");meta.textContent=(m.name||"Player")+(m.uid===currentUid?" • You":"");body.textContent=String(m.text||"");line.append(meta,body);box.append(line)});
 if(!(messages||[]).length)box.textContent="No messages yet. Start the conversation.";
 box.scrollTop=box.scrollHeight;
}
async function loadAdminContactMessages(adminUid,playerUid,box,currentUid){
 const result=await royalApiGet("/api/admin/contact/messages/"+encodeURIComponent(adminUid)+"/"+encodeURIComponent(playerUid));
 renderAdminMessages(box,result.messages,currentUid);
}
async function openAdminContactChat(playerUid,playerName){
 const adminUid=auth.currentUser?.uid;if(!adminUid)throw new Error("Sign in with an administrator account.");
 if(!await isVerifiedSuperAdmin())throw new Error("Only verified administrators can contact players.");
 adminContactTarget={adminUid,playerUid,name:playerName||"Player"};
 $("adminContactTitle").textContent="Private chat • "+adminContactTarget.name;
 $("adminContactChat").hidden=false;
 const box=$("adminContactMessages");box.textContent="Loading conversation…";
 await loadAdminContactMessages(adminUid,playerUid,box,adminUid);
 if(adminContactTimer)clearInterval(adminContactTimer);
 adminContactTimer=setInterval(()=>{if(adminContactTarget?.playerUid===playerUid)loadAdminContactMessages(adminUid,playerUid,box,adminUid).catch(e=>console.warn("Admin chat refresh:",e))},5000);
}
async function sendAdminContactMessage(){
 const t=adminContactTarget,input=$("adminContactInput"),text=String(input.value||"").trim();if(!t||!text)return;
 const button=$("adminContactSend");button.disabled=true;
 try{await royalApi("/api/admin/contact/messages/"+encodeURIComponent(t.adminUid)+"/"+encodeURIComponent(t.playerUid),{text});input.value="";await loadAdminContactMessages(t.adminUid,t.playerUid,$("adminContactMessages"),t.adminUid)}
 catch(e){say("Could not send administrator message: "+e.message)}
 finally{button.disabled=false}
}
function closeAdminContactChat(){if(adminContactTimer){clearInterval(adminContactTimer);adminContactTimer=null}adminContactTarget=null;$("adminContactChat").hidden=true}
$("adminContactSend").onclick=()=>sendAdminContactMessage();
$("adminContactClose").onclick=closeAdminContactChat;
$("adminPlayerSearch").addEventListener("input",()=>{
 const term=$("adminPlayerSearch").value.trim().toLowerCase();
 for(const row of $("adminPlayerDirectory").children)row.hidden=!!term&&!row.dataset.search.includes(term);
});
async function openAdminPlayerChat(adminUid,adminName){
 const playerUid=auth.currentUser?.uid;if(!playerUid)throw new Error("Sign in to reply.");
 adminPlayerChatTarget={adminUid,playerUid,name:adminName||"Royal Arena Admin"};
 $("adminPlayerChatTitle").textContent="Administrator • "+adminPlayerChatTarget.name;
 $("adminPlayerChatPanel").hidden=false;
 const box=$("adminPlayerChatMessages");box.textContent="Loading messages…";
 await loadAdminContactMessages(adminUid,playerUid,box,playerUid);
 if(adminPlayerChatTimer)clearInterval(adminPlayerChatTimer);
 adminPlayerChatTimer=setInterval(()=>{if(adminPlayerChatTarget?.adminUid===adminUid)loadAdminContactMessages(adminUid,playerUid,box,playerUid).catch(e=>console.warn("Player admin chat refresh:",e))},5000);
}
async function sendAdminPlayerReply(){
 const t=adminPlayerChatTarget,input=$("adminPlayerChatInput"),text=String(input.value||"").trim();if(!t||!text)return;
 const button=$("adminPlayerChatSend");button.disabled=true;
 try{await royalApi("/api/admin/contact/messages/"+encodeURIComponent(t.adminUid)+"/"+encodeURIComponent(t.playerUid),{text});input.value="";await loadAdminContactMessages(t.adminUid,t.playerUid,$("adminPlayerChatMessages"),t.playerUid)}
 catch(e){say("Could not send reply: "+e.message)}
 finally{button.disabled=false}
}
$("adminPlayerChatSend").onclick=()=>sendAdminPlayerReply();
$("adminPlayerChatClose").onclick=()=>{if(adminPlayerChatTimer){clearInterval(adminPlayerChatTimer);adminPlayerChatTimer=null}adminPlayerChatTarget=null;$("adminPlayerChatPanel").hidden=true};
async function refreshAdminPlayerInbox(){
 if(!auth.currentUser)return;
 try{
  const result=await royalApiGet("/api/admin/contact/inbox"),box=$("adminPlayerThreads");box.replaceChildren();
  (result.threads||[]).forEach(thread=>{const row=document.createElement("div"),left=document.createElement("div"),name=document.createElement("b"),preview=document.createElement("small"),open=document.createElement("button");row.className="admin-row";name.textContent=thread.adminName||"Royal Arena Admin";preview.textContent=thread.lastMessage||"Administrator started a conversation";left.append(name,preview);open.className="sh-btn sh-primary";open.textContent="Open chat";open.onclick=()=>openAdminPlayerChat(thread.adminUid,thread.adminName).catch(e=>say("Could not open administrator chat: "+e.message));row.append(left,open);box.append(row)});
  if(!box.children.length)box.textContent="No administrator messages.";
 }catch(e){console.warn("Administrator inbox unavailable:",e)}
}
if(adminInboxTimer)clearInterval(adminInboxTimer);
adminInboxTimer=setInterval(refreshAdminPlayerInbox,10000);
refreshAdminPlayerInbox();
async function loadAdminDashboard(){
 if(!await isVerifiedSuperAdmin()){adminAuthorized=false;adminRole="none";const homeButton=$("adminHomeOpen");if(homeButton)homeButton.hidden=true;closeAdminDashboard();$("adminStatus").textContent="Access denied. Sign in with an authorised administrator account.";return}
 adminAuthorized=true;
 $("adminIdentity").textContent=(adminRole==="super"?"SUPER ADMIN • ":"ADMIN • ")+(auth.currentUser?.email||"verified account");
 $("adminManageCard").hidden=adminRole!=="super";
 $("adminStatus").textContent="Loading live player activity and leaderboard…";
 $("adminRefresh").disabled=true;
 try{
  const data=await royalApiGet("/api/admin/overview");
  if(!await isVerifiedSuperAdmin())throw new Error("Administrator verification expired. Sign in again.");
  $("adminOnlineCount").textContent=String(data.onlineCount||0);
  $("adminPlayerCount").textContent=String(data.leaderboard?.length||0);
  $("adminMatchCount").textContent=String(data.matchCount||0);
  $("adminLiveCount").textContent=String(data.liveMatchCount||0);
  const onlineBox=$("adminOnlinePlayers");onlineBox.replaceChildren();
  (data.online||[]).forEach(p=>{const row=document.createElement("div");row.className="admin-row";const left=document.createElement("div"),name=document.createElement("b"),meta=document.createElement("small"),status=document.createElement("span");name.textContent=String(p.name||"Player");meta.textContent="Last seen "+(p.lastSeen?new Date(p.lastSeen).toLocaleTimeString():"just now");status.textContent="● ONLINE";left.append(name,meta);row.append(left,status);onlineBox.append(row)});
  if(!(data.online||[]).length)onlineBox.textContent="No players currently online.";
  const directory=$("adminPlayerDirectory");directory.replaceChildren();
  (data.leaderboard||[]).forEach(p=>{if(!p.uid)return;const row=document.createElement("div"),left=document.createElement("div"),name=document.createElement("b"),meta=document.createElement("small"),actions=document.createElement("div"),chat=document.createElement("button"),call=document.createElement("button");row.className="admin-row";row.dataset.search=String(p.name||"").toLowerCase();name.textContent=String(p.name||"Player");meta.textContent="ELO "+(p.elo||1000)+" • "+(p.gamesPlayed||0)+" games";left.append(name,meta);actions.className="sh-row";chat.className="sh-btn";chat.textContent="Message";chat.onclick=()=>openAdminContactChat(p.uid,p.name).catch(e=>say("Could not open player chat: "+e.message));call.className="sh-btn sh-primary";call.textContent="Call";call.onclick=()=>{if(!window.__royalAdminCallPlayer)return say("Admin voice calling is not ready. Reload the game.");window.__royalAdminCallPlayer(p.uid,p.name).catch(e=>say("Could not call player: "+e.message))};actions.append(chat,call);row.append(left,actions);directory.append(row)});
  if(!directory.children.length)directory.textContent="No registered players were found.";
  const board=$("adminLeaderboard");board.replaceChildren();
  (data.leaderboard||[]).slice(0,100).forEach(p=>{const row=document.createElement("div");row.className="admin-row";const left=document.createElement("div"),name=document.createElement("b"),meta=document.createElement("small"),rank=document.createElement("span");name.textContent="#"+p.rank+" "+String(p.name||"Player");meta.textContent="ELO "+p.elo+" • Wins "+p.wins+" • Losses "+p.losses+" • Games "+p.gamesPlayed;rank.textContent="RANK "+p.rank;left.append(name,meta);row.append(left,rank);board.append(row)});
  if(!(data.leaderboard||[]).length)board.textContent="No ranked players yet.";
  const roleList=$("adminRoleList");roleList.replaceChildren();
  (data.admins||[]).forEach(a=>{const row=document.createElement("div");row.className="admin-row";const left=document.createElement("div"),name=document.createElement("b"),meta=document.createElement("small");name.textContent=a.email||a.uid;meta.textContent="Administrator";left.append(name,meta);row.append(left);if(adminRole==="super"){const btn=document.createElement("button");btn.className="sh-btn";btn.textContent="Remove Admin";btn.onclick=async()=>{if(!confirm("Remove administrator access from "+(a.email||a.uid)+"?"))return;btn.disabled=true;try{const result=await royalApi("/api/admin/roles",{email:a.email,action:"revoke"});say(result.message);await auth.currentUser.getIdToken(true);await loadAdminDashboard()}catch(e){say("Could not remove administrator: "+e.message);btn.disabled=false}};row.append(btn)}roleList.append(row)});
  if(!(data.admins||[]).length)roleList.textContent="No additional administrators have been appointed.";
  $("adminStatus").textContent="Live dashboard updated at "+new Date().toLocaleTimeString()+".";
 }catch(error){console.error("Admin dashboard load failed:",error);$("adminStatus").textContent="Could not load admin data: "+(error?.message||"Admin API request failed");}
 finally{$("adminRefresh").disabled=false}
}
window.__royalCheckAdmin=async()=>updateAdminVisibility();
window.__royalOpenAdmin=async()=>{if(!await updateAdminVisibility())return false;$("adminDashboard").classList.add("open");await loadAdminDashboard();if(adminRefreshTimer)clearInterval(adminRefreshTimer);adminRefreshTimer=setInterval(()=>{if($("adminDashboard").classList.contains("open"))loadAdminDashboard().catch(()=>{})},15000);return true};
$("adminRefresh").onclick=()=>loadAdminDashboard();
$("adminClose").onclick=()=>{closeAdminDashboard();if(adminRefreshTimer){clearInterval(adminRefreshTimer);adminRefreshTimer=null;}window.__royalReturnHome?.();};
$("adminGrantButton").onclick=async()=>{if(adminRole!=="super")return;const email=$("adminNewEmail").value.trim();if(!email)return say("Enter the registered email address first.");const button=$("adminGrantButton");button.disabled=true;try{const result=await royalApi("/api/admin/roles",{email,action:"grant"});$("adminNewEmail").value="";say(result.message);await loadAdminDashboard()}catch(e){say("Could not appoint administrator: "+e.message)}finally{button.disabled=false}};
onAuthStateChanged(auth,()=>{updateAdminVisibility().catch(error=>console.warn("Admin visibility check:",error))});

$("shRegister").onclick=async()=>{const btn=$("shRegister");btn.disabled=true;try{const{email,password}=validateAuth();const name=safeName($("shName").value)||safeName(profile?.name);await createRoyalAccount(name,email,password);setAuthStatus("Account ready. Your profile is saved.");}catch(e){console.error("Account registration failed:",e);setAuthStatus("Could not create account: "+(e.code==="auth/email-already-in-use"?"This email already has an account. Please use Log in.":e.message))}finally{btn.disabled=false}};
$("shLogin").onclick=async()=>{const btn=$("shLogin");btn.disabled=true;try{const{email,password}=validateAuth();await loginRoyalAccount(email,password);setAuthStatus("Logged in successfully. Your saved profile is loaded.");}catch(e){console.error("Account login failed:",e);setAuthStatus("Login failed: "+(e.code==="auth/invalid-credential"?"Email or password is incorrect.":e.message))}finally{btn.disabled=false}};
$("shLogout").onclick=async()=>{if(!confirm("Log out of this Royal Arena account on this device?"))return;try{await signOut(auth);await signInAnonymously(auth);await ensurePlayerProfile(auth.currentUser);location.reload()}catch(e){setAuthStatus("Could not log out: "+e.message)}};

const key=s=>safeName(s).toLowerCase().replace(/\s+/g,"_");
function theme(t){t=t==="light"?"light":"dark";document.documentElement.dataset.theme=t;document.body.dataset.theme=t;localStorage.setItem("royalTheme",t);const toggle=$("lobbyThemeToggle");if(toggle){toggle.textContent=t==="dark"?"☀️":"🌙";toggle.setAttribute("aria-label",t==="dark"?"Switch to light theme":"Switch to dark theme");toggle.title=t==="dark"?"Switch to light theme":"Switch to dark theme";}}
// Explicit bridge: the lobby is in a classic script; theme() lives in the module script.
window.__royalSetTheme=theme;
function setSocialPage(page){const pages={match:"shPageMatch",friends:"shPageFriends",profile:"shPageProfile",leaderboard:"shPageLeaderboard"};Object.entries(pages).forEach(([key,id])=>$(id).hidden=key!==page);document.querySelectorAll("[data-social-page]").forEach(b=>b.classList.toggle("active",b.dataset.socialPage===page));}
function openSocialPage(page,backContext="home",gameContext=window.__royalSelectedGame||"snake"){
 window.__royalSocialGameContext=["snake","chess","uno"].includes(gameContext)?gameContext:"snake";
 const gameLabels={snake:"SNAKE & LADDERS",chess:"ROYAL CHESS",uno:"ROYAL UNO"};
 const title=document.getElementById("shTitle");if(title)title.textContent="🏆 "+gameLabels[window.__royalSocialGameContext]+" · "+({match:"MATCH",friends:"FRIENDS",profile:"PROFILE",leaderboard:"LEADERBOARD"}[page]||"ARENA");
 const friendStatus=document.getElementById("shFriendStatus");if(friendStatus)friendStatus.textContent=page==="friends"&&window.__royalChallengeMode?"Choose an existing friend below to challenge in "+gameLabels[window.__royalSocialGameContext]+".":"";
 if(!["match","friends","profile","leaderboard"].includes(page))page="match";
 window.__royalSetBackContext?.(backContext);
 const gameShell=document.querySelector(".app"),intro=document.getElementById("introFlow"),hub=$("socialHub");
 if(gameShell)gameShell.hidden=false;
 if(intro)intro.hidden=true;
 const back=document.getElementById("royalBackButton");if(back)back.hidden=false;
 hub.classList.add("open");setSocialPage(page);if(page==="leaderboard")loadLeaderboard(window.__royalSocialGameContext);hub.scrollTop=0;
}
// Expose the social navigation function to the separate lobby script.
window.__royalOpenSocialPage=openSocialPage;
function openHub(){openSocialPage("match","game")}
document.querySelectorAll("[data-social-page]").forEach(b=>b.onclick=()=>openSocialPage(b.dataset.socialPage,"home"));
$("shOpen").onclick=openHub;$("shClose").onclick=()=>window.__royalGoBack?.();
// Theme switching is bound only to the lobby toggle created by showHome().
theme(localStorage.getItem("royalTheme")||"dark");
function item(container,title,sub,button,fn){const el=document.createElement("div");el.className="sh-item";const left=document.createElement("div"),strong=document.createElement("b"),small=document.createElement("small");strong.textContent=title;small.textContent=sub||"";left.append(strong,document.createElement("br"),small);el.append(left);if(button){const b=document.createElement("button");b.className="sh-btn";b.textContent=button;b.onclick=fn;el.append(b)}$(container).append(el)}
function socialReadKey(friendUid){return "royalFriendChatRead:"+me.uid+":"+friendUid}
function markFriendChatRead(friendUid){if(!me?.uid||!friendUid)return;localStorage.setItem(socialReadKey(friendUid),String(Date.now()));delete socialUnreadFriends[friendUid];renderSocialNotifications()}
function stopSocialNotifications(){socialNotifStops.forEach(stop=>{try{stop()}catch{}});socialNotifStops=[];Object.values(friendChatNotifStops).forEach(stop=>{try{stop()}catch{}});friendChatNotifStops={};socialUnreadFriends={};}
function renderSocialNotifications(){
 const badge=$("shNotifBadge"),toggle=$("shNotifToggle"),items=$("shNotifItems");if(!badge||!items)return;
 const unreadChats=Object.entries(socialUnreadFriends).filter(([,count])=>count>0);
 const total=socialMissedCalls.length+socialOutgoingMissedCalls.length+unreadChats.reduce((sum,[,count])=>sum+count,0)+socialPendingChallenges+socialPendingRequests;
 badge.textContent=total>99?"99+":String(total);badge.hidden=total===0;if(toggle)toggle.setAttribute("aria-label",total?("Open notifications, "+total+" unread items"):"Open notifications");
 items.replaceChildren();
 const addRow=(title,detail,actionLabel,action)=>{const row=document.createElement("div");row.className="sh-notif-row";const label=document.createElement("div"),strong=document.createElement("b"),small=document.createElement("small");strong.textContent=title;small.textContent=detail||"";label.append(strong,small);row.append(label);if(action){const button=document.createElement("button");button.className="sh-btn";button.type="button";button.textContent=actionLabel;button.onclick=action;row.append(button)}items.append(row)};
 socialMissedCalls.slice().sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).forEach(call=>addRow("Missed call from "+(call.fromName||"Friend"),new Date(call.createdAt||Date.now()).toLocaleString(),"Call back",()=>{if(call.adminInitiated){openSocialPage("friends","home");say("This was an administrator call. You can reply through Administrator messages.");return}window.royalVoiceCallFriend?.(call.from,call.fromName||"Friend")}));
 socialOutgoingMissedCalls.slice().sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).forEach(call=>addRow("No answer • You called "+(call.toName||"Friend"),new Date(call.createdAt||Date.now()).toLocaleString(),"Call again",()=>window.royalVoiceCallFriend?.(call.to,call.toName||"Friend")));
 unreadChats.sort((a,b)=>(socialFriendNames[a[0]]||"").localeCompare(socialFriendNames[b[0]]||"")).forEach(([friendUid,count])=>addRow("New message from "+(socialFriendNames[friendUid]||"Friend"),count+" unread private message"+(count===1?"":"s"),"Open chat",()=>openFriendConversation(friendUid,socialFriendNames[friendUid]||"Friend").then(()=>{$("shNotifPanel").hidden=true;$("shNotifToggle").setAttribute("aria-expanded","false")}).catch(e=>say("Could not open chat: "+e.message))));
 if(socialPendingChallenges)addRow("Friend challenges",socialPendingChallenges+" pending game invitation"+(socialPendingChallenges===1?"":"s"),"View",()=>{openSocialPage("friends","home");$("shNotifPanel").hidden=true;$("shNotifToggle").setAttribute("aria-expanded","false")});
 if(socialPendingRequests)addRow("Friend requests",socialPendingRequests+" request"+(socialPendingRequests===1?"":"s")+" waiting","View",()=>{openSocialPage("friends","home");$("shNotifPanel").hidden=true;$("shNotifToggle").setAttribute("aria-expanded","false")});
 if(!items.children.length){const empty=document.createElement("div");empty.className="sh-muted";empty.textContent="You are all caught up.";items.append(empty)}
}
// Firebase Cloud Messaging: opt-in phone/browser notifications (free Firebase FCM).
const ROYAL_VAPID_PUBLIC_KEY="BNcguvIljcC3_5wpIL_xlAaP29V-QvIR0zIgnq8KuJPevUb5fZGan8g_7OD1XUvho_1dCZT2OMLl8W3qwEdYk7c";
let royalMessaging=null,royalPushReady=false;
async function setupRoyalPush({askPermission=false}={}){
 if(!("serviceWorker" in navigator)||!("Notification" in window))throw new Error("This browser does not support web push notifications.");
 const user=auth.currentUser;if(!user)throw new Error("Sign in to Royal Arena before enabling phone alerts.");
 if(!askPermission&&Notification.permission!=="granted")return false;
 if(askPermission&&Notification.permission!=="granted"){
  const permission=await Notification.requestPermission();
  if(permission!=="granted")throw new Error("Notification permission was not granted. You can enable it in your browser settings.");
 }
 const [messagingModule]=await Promise.all([import("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js")]);
 if(!royalMessaging)royalMessaging=messagingModule.getMessaging(app);
 const registration=await navigator.serviceWorker.register("/firebase-messaging-sw.js",{scope:"/"});
 const token=await messagingModule.getToken(royalMessaging,{vapidKey:ROYAL_VAPID_PUBLIC_KEY,serviceWorkerRegistration:registration});
 if(!token)throw new Error("Firebase did not return a device notification token. Please try again.");
 const idToken=await user.getIdToken();
 const response=await fetch("https://snake-and-ladder-pshr.onrender.com/api/notifications/register",{method:"POST",headers:{"Authorization":"Bearer "+idToken,"Content-Type":"application/json"},body:JSON.stringify({token})});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||"Could not register this device for notifications.");
 if(!royalPushReady){
  messagingModule.onMessage(royalMessaging,payload=>{
   const title=payload.notification?.title||payload.data?.title||"Royal Arena";
   const body=payload.notification?.body||payload.data?.body||"You have a new update.";
   if(Notification.permission==="granted")new Notification(title,{body,icon:"/favicon.ico",tag:payload.data?.eventId||"royal-arena"});
  });
  royalPushReady=true;
 }
 return true;
}
$("royalEnablePush")?.addEventListener("click",async()=>{
 const button=$("royalEnablePush");button.disabled=true;button.textContent="Enabling…";
 try{await setupRoyalPush({askPermission:true});button.textContent="✓ Phone alerts enabled";say("Phone notifications are enabled on this device.");}
 catch(error){button.textContent="🔔 Enable phone alerts";say("Phone notifications: "+error.message);}
 finally{button.disabled=false;}
});
onAuthStateChanged(auth,user=>{
 if(user&&Notification?.permission==="granted")setupRoyalPush().catch(error=>console.warn("Push token refresh:",error.message));
});
function initSocialNotifications(){
 if(!me?.uid)return;stopSocialNotifications();
 const uid=me.uid,cutoff=Date.now()-30*24*60*60*1000;
 const watch=(path,handler)=>socialNotifStops.push(onValue(ref(db,path),handler,error=>console.warn("Friends inbox listener failed:",path,error.message)));
 watch("voiceCalls/"+uid,s=>{socialMissedCalls=[];s.forEach(c=>{const v=c.val()||{};if(v.status==="missed"&&v.from!==uid&&Number(v.createdAt||0)>=cutoff)socialMissedCalls.push({id:c.key,...v})});renderSocialNotifications()});
 watch("voiceCallStatus/"+uid,s=>{socialOutgoingMissedCalls=[];s.forEach(c=>{const v=c.val()||{};if(v.status==="missed"&&v.from===uid&&Number(v.createdAt||0)>=cutoff)socialOutgoingMissedCalls.push({id:c.key,...v})});renderSocialNotifications()});
 watch("challenges/"+uid,s=>{socialPendingChallenges=s.size;renderSocialNotifications()});
 watch("friendRequests/"+uid,s=>{socialPendingRequests=s.size;renderSocialNotifications()});
 watch("friends/"+uid,s=>{
  Object.values(friendChatNotifStops).forEach(stop=>{try{stop()}catch{}});friendChatNotifStops={};socialUnreadFriends={};socialFriendNames={};
  s.forEach(c=>{
   const friendUid=c.key,data=c.val()||{},pair=[uid,friendUid].sort(),path="friendChats/"+pair[0]+"/"+pair[1]+"/messages";
   socialFriendNames[friendUid]=data.name||"Friend";
   const q=query(ref(db,path),orderByChild("at"),limitToLast(100));
   friendChatNotifStops[friendUid]=onValue(q,snapshot=>{
    const stored=localStorage.getItem(socialReadKey(friendUid)),lastRead=stored===null?0:Number(stored)||0;let count=0;
    snapshot.forEach(message=>{const v=message.val()||{};if(v.uid!==uid&&Number(v.at||0)>lastRead)count++});
    if(count)socialUnreadFriends[friendUid]=count;else delete socialUnreadFriends[friendUid];
    if(activeFriendUid===friendUid&&activeFriendChat)markFriendChatRead(friendUid);else renderSocialNotifications();
    const friendRow=[...$("shFriends").children].find(el=>el.dataset.friendUid===friendUid);if(friendRow){let dot=friendRow.querySelector(".sh-unread-dot");if(count&&!dot){dot=document.createElement("span");dot.className="sh-unread-dot";dot.setAttribute("aria-label","Unread messages");friendRow.querySelector(".sh-profile-link")?.append(dot)}else if(!count&&dot)dot.remove()}
   },error=>console.warn("Private chat unread listener:",friendUid,error.message));
  });
  renderSocialNotifications();
 },error=>console.warn("Friend list notification listener:",error.message));
 renderSocialNotifications();
}
$("shNotifToggle")?.addEventListener("click",()=>{const panel=$("shNotifPanel");panel.hidden=!panel.hidden;$("shNotifToggle").setAttribute("aria-expanded",String(!panel.hidden));if(!panel.hidden)renderSocialNotifications()});
$("shNotifClose")?.addEventListener("click",()=>{$("shNotifPanel").hidden=true;$("shNotifToggle").setAttribute("aria-expanded","false")});
let leaderboardGameType=null;
async function loadLeaderboard(gameType=window.__royalSocialGameContext||window.__royalSelectedGame||"snake"){
 gameType=["snake","chess","uno"].includes(gameType)?gameType:"snake";
 leaderboardGameType=gameType;
 if(stopLeaderboard){stopLeaderboard();stopLeaderboard=null;}
 stopLeaderboard=onValue(ref(db,"players"),snap=>{
  if(leaderboardGameType!==gameType)return;
  const arr=[];
  snap.forEach(c=>{const p=c.val()||{},stats=p.gameStats?.[gameType]||{};if(Number(stats.gamesPlayed)>0)arr.push({name:p.name||"Player",gamesPlayed:Number(stats.gamesPlayed)||0,elo:Number(stats.elo)||1000,wins:Number(stats.wins)||0,losses:Number(stats.losses)||0});});
  arr.sort((a,b)=>b.gamesPlayed-a.gamesPlayed||b.elo-a.elo||b.wins-a.wins||String(a.name).localeCompare(String(b.name)));
  $("shLeaderboard").replaceChildren();
  arr.forEach((p,i)=>item("shLeaderboard",(i+1)+". "+p.name,"Games "+p.gamesPlayed+" • Wins "+p.wins+" • Losses "+p.losses+" • ELO "+p.elo));
  if(!arr.length)$("shLeaderboard").textContent="No verified "+({snake:"Snake & Ladders",chess:"Royal Chess",uno:"Royal UNO"}[gameType])+" results yet. Rankings will appear after completed online matches.";
 },e=>say("Leaderboard: "+e.message));
}
async function recordLeaderboardGame(gameId){
 if(!me?.uid||!gameId)return;
 if(!activeRoom||!window.__royalOnlineGameActive){console.info("Local matches are not included in the verified online leaderboard.");return;}
 try{
  const result=await royalApi("/api/matches/"+encodeURIComponent(activeRoom)+"/record",{});
  if(result.recorded)console.info("Verified match results recorded for all players.");
 }catch(e){console.warn("Leaderboard update unavailable:",e.message)}
}
window.__royalRecordLeaderboardGame=recordLeaderboardGame;
const boardGameRecordsPending=new Set();
window.__royalRecordBoardGame=async(roomId,gameType,state)=>{
 if(!roomId||!["chess","uno"].includes(gameType)||!state?.finished)return;
 const key=roomId+":"+gameType+":"+String(state.startedAt||"0");
 if(boardGameRecordsPending.has(key))return;
 boardGameRecordsPending.add(key);
 try{
  const result=await royalApi("/api/board-games/"+encodeURIComponent(roomId)+"/record",{});
  if(result.recorded)console.info(gameType.toUpperCase()+" leaderboard result recorded.");
 }catch(error){console.warn(gameType.toUpperCase()+" leaderboard update unavailable:",error.message);}
 finally{boardGameRecordsPending.delete(key);}
};
async function findPlayerByName(n){
 const wanted=String(n||"").trim().toLowerCase();
 if(!wanted)return null;
 const q=query(ref(db,"players"),orderByChild("nameKey"),equalTo(key(n)),limitToLast(10));
 const indexed=await get(q);let found=null;
 indexed.forEach(c=>{if(c.key!==me.uid)found={...c.val(),uid:c.key}});
 if(found)return found;
 // Older player profiles may not have nameKey. Fall back to their saved display names.
 const all=await get(ref(db,"players"));
 all.forEach(c=>{const p=c.val()||{};if(c.key!==me.uid&&String(p.name||"").trim().toLowerCase()===wanted)found={...p,uid:c.key}});
 return found;
}
async function ensureFriendCode(){
 if(!me?.uid)throw new Error("Your fresher account is still connecting. Please retry in a moment.");
 const box=$("shMyFriendCode"),ownerRef=ref(db,"friendCodeByUid/"+me.uid);
 if(box)box.textContent="Creating your code…";
 try{
  const existing=await get(ownerRef);
  if(existing.exists()&&/^[A-Z0-9]{8}$/.test(String(existing.val()))){
   const code=String(existing.val()),reservation=await get(ref(db,"friendCodes/"+code));
   if(reservation.exists()&&reservation.val()?.uid===me.uid){if(box)box.textContent=code;return code;}
  }
  const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for(let attempt=0;attempt<40;attempt++){
   const code=Array.from({length:8},()=>alphabet[Math.floor(Math.random()*alphabet.length)]).join("");
   const codeRef=ref(db,"friendCodes/"+code);
   const reservation=await runTransaction(codeRef,current=>{
    if(current!==null)return;
    return {uid:me.uid,name:profile?.name||"Player",createdAt:Date.now()};
   },{applyLocally:false});
   if(!reservation.committed)continue;
   await set(ownerRef,code);
   const saved=(await get(ownerRef)).val();
   if(saved===code){const check=await get(codeRef);if(check.exists()&&check.val()?.uid===me.uid){if(box)box.textContent=code;return code;}}
   throw new Error("Firebase did not confirm the friend code mapping for this account.");
  }
  throw new Error("Could not reserve a unique friend code. Please check Firebase permissions for friendCodes and friendCodeByUid.");
 }catch(error){
  console.error("Friend code creation diagnostic:",{code:error?.code,message:error?.message,uid:me?.uid});
  throw new Error((error?.code?error.code+": ":"")+(error?.message||"Unknown Firebase error"));
 }
}
async function challengeByCode(){
 const code=$("shChallengeCodeInput").value.trim().toUpperCase().replace(/[^A-Z0-9]/g,"");if(code.length!==8)throw new Error("Enter the full 8-character friend code.");
 const codeSnap=await get(ref(db,"friendCodes/"+code));const owner=codeSnap.val();if(!owner?.uid||owner.uid===me.uid)throw new Error("No fresher was found with that friend code.");const playerSnap=await get(ref(db,"players/"+owner.uid));const found=playerSnap.exists()?{...playerSnap.val(),uid:owner.uid}:null;
 if(!found)throw new Error("No fresher was found with that friend code.");
 await ensureFriendship(found.uid);
 await challenge(found.uid);$("shChallengeCodeInput").value="";
}
async function addFriendByCode(){
 const code=$("shFriendCodeInput").value.trim().toUpperCase().replace(/[^A-Z0-9]/g,"");
 if(code.length!==8)return say("Enter the full 8-character friend code.");
 const codeSnap=await get(ref(db,"friendCodes/"+code)),owner=codeSnap.val();
 if(!owner?.uid||owner.uid===me.uid)return say("No fresher was found with that friend code.");
 const playerSnap=await get(ref(db,"players/"+owner.uid));
 const found=playerSnap.exists()?{...playerSnap.val(),uid:owner.uid}:null;
 if(!found)return say("The friend code exists but its player profile could not be loaded.");
 const existing=await get(ref(db,"friends/"+me.uid+"/"+found.uid));if(existing.exists())return say("You are already friends with "+found.name+".");
 const pending=await get(ref(db,"outgoingRequests/"+me.uid+"/"+found.uid));if(pending.exists())return say("A friend request is already pending.");
 await sendRequestTo(found.uid,found.name);
 $("shFriendCodeInput").value="";
}
async function refreshSocial(){
 if(stopSocialData){stopSocialData();stopSocialData=null;}
 const socialStops=[];stopSocialData=()=>socialStops.splice(0).forEach(stop=>{try{stop()}catch{}});
 ensureFriendCode().catch(e=>{const codeBox=$("shMyFriendCode");if(codeBox)codeBox.textContent="Code unavailable — tap Retry";say("Friend code could not be created: "+e.message);});
  socialStops.push(onValue(ref(db,"outgoingRequests/"+me.uid),async snap=>{
  const box=$("shOutgoing");box.replaceChildren();const reqs=[];snap.forEach(x=>reqs.push({uid:x.key,...(x.val()||{})}));
  if(!reqs.length){box.textContent="No pending requests";return}
  for(const req of reqs){const n=req.toName||"Player";const row=document.createElement("div");row.className="sh-item";const label=document.createElement("div"),b=document.createElement("b"),small=document.createElement("small");b.textContent=n;small.textContent="Waiting for acceptance";label.append(b,document.createElement("br"),small);const cancel=document.createElement("button");cancel.className="sh-btn";cancel.textContent="Cancel";cancel.onclick=()=>cancelOutgoingRequest(req.uid,req.requestId,n,cancel);row.append(label,cancel);box.append(row)}
 },e=>say("Outgoing requests: "+e.message)));
 socialStops.push(onValue(ref(db,"friendRequests/"+me.uid),s=>{
  $("shIncoming").replaceChildren();
  s.forEach(c=>{const x=c.val();item("shIncoming",x.fromName,"Friend request","Accept",async()=>{
   try{await ensureFriendship(x.from);say("Friend request accepted.");}
   catch(e){say("Could not accept request: "+e.message)}
  })});
  if(!$("shIncoming").children.length)$("shIncoming").textContent="None yet";
 },e=>say("Friend requests: "+e.message)));
 socialStops.push(onValue(ref(db,"challenges/"+me.uid),s=>{
  const box=$("shChallenges");box.replaceChildren();
  s.forEach(c=>{
   const x=c.val()||{},row=document.createElement("div");row.className="sh-item";
   const left=document.createElement("div"),name=document.createElement("b"),detail=document.createElement("small");
   name.textContent=(x.fromName||"A player")+" challenged you";
   const invitationGame=["snake","chess","uno"].includes(x.gameType)?x.gameType:"snake";detail.textContent=({snake:"Snake & Ladders invitation",chess:"Royal Chess invitation",uno:"Royal UNO invitation"})[invitationGame];
   left.append(name,document.createElement("br"),detail);
   const actions=document.createElement("div"),accept=document.createElement("button"),decline=document.createElement("button");
   accept.className="sh-btn sh-primary";accept.textContent="Accept";
   accept.onclick=async()=>{accept.disabled=true;accept.textContent="Joining…";try{const gameType=["snake","chess","uno"].includes(x.gameType)?x.gameType:"snake";await joinRoom(x.roomId);if(gameType==="chess"||gameType==="uno"){const started=await royalApi("/api/board-games/"+encodeURIComponent(x.roomId)+"/start",{});window.__royalOpenBoardGame?.(gameType,"online");window.__royalBoardGameSetOnline?.(gameType,x.roomId,started);msay("Challenge accepted. "+({chess:"Royal Chess",uno:"Royal UNO"}[gameType])+" is live.");}else{openSocialPage("match","home");msay("Challenge accepted. You joined "+(x.fromName||"your friend")+"'s Snake & Ladders room.");}await remove(ref(db,"challenges/"+me.uid+"/"+c.key));}catch(e){accept.disabled=false;accept.textContent="Accept";say("Could not complete challenge: "+e.message)}};
   decline.className="sh-btn";decline.textContent="Decline";
   decline.onclick=async()=>{decline.disabled=true;try{await remove(ref(db,"challenges/"+me.uid+"/"+c.key));}catch(e){decline.disabled=false;say("Could not decline challenge: "+e.message)}};
   actions.append(accept,decline);row.append(left,actions);box.append(row);
  });
  if(!box.children.length)box.textContent="No challenges yet";
 },e=>say("Challenges: "+e.message)));
 socialStops.push(onValue(ref(db,"friends/"+me.uid),s=>{
  stopFriendPresenceListeners();$("shFriends").replaceChildren();
  s.forEach(c=>renderFriendCard(c.key,c.val()||{}));
  if(!$("shFriends").children.length)$("shFriends").textContent="No friends yet";
 },e=>say("Friends: "+e.message)));
}
function stopFriendPresenceListeners(){Object.values(friendPresenceStops).forEach(stop=>{try{stop()}catch{}});friendPresenceStops={};}
async function royalApi(path,body={}){
 const user=auth.currentUser;
 if(!user)throw new Error("Sign in before performing this action.");
 const token=await user.getIdToken();
 const response=await fetch("https://royal-arena-multiplayer-api.onrender.com"+path,{
  method:"POST",
  headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},
  body:JSON.stringify(body),
  cache:"no-store"
 });
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||("Multiplayer service returned "+response.status+"."));
 return data;
}
async function royalApiGet(path){
 const user=auth.currentUser;if(!user)throw new Error("Sign in before performing this action.");
 const token=await user.getIdToken();const response=await fetch("https://royal-arena-multiplayer-api.onrender.com"+path,{headers:{"Authorization":"Bearer "+token},cache:"no-store"});
 const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||("Multiplayer service returned "+response.status+"."));return data;
}
window.__royalApiGet=royalApiGet;
window.__royalBoardGameAction=(roomId,action)=>royalApi("/api/board-games/"+encodeURIComponent(roomId)+"/action",action);
window.__royalBoardGameRoomState=async(type,roomId)=>{const result=await royalApiGet("/api/board-games/"+encodeURIComponent(roomId)+"/state");if(window.__royalBoardGameActive)window.__royalBoardGameReceiveState?.(result.state,result.hand);else{window.__royalOpenBoardGame?.(type,"online");window.__royalBoardGameSetOnline?.(type,roomId,result);}return result};
window.__royalBoardGameChallengeByCode=async(type,code)=>{if(!["chess","uno"].includes(type))throw new Error("Choose Chess or UNO.");const clean=String(code||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,"");if(clean.length!==8)throw new Error("Enter the full 8-character friend code.");const snap=await get(ref(db,"friendCodes/"+clean)),owner=snap.val();if(!owner?.uid||owner.uid===me.uid)throw new Error("No player was found with that friend code.");await ensureFriendship(owner.uid);await challenge(owner.uid,type);return {sent:true,name:owner.name||"your friend"};};

async function ensureFriendship(friendUid){
 const user=auth.currentUser;
 if(!user)throw new Error("Sign in before opening a private conversation.");
 if(!friendUid||friendUid===user.uid)throw new Error("Choose another player.");
 return royalApi("/api/friends/ensure",{friendUid});
}
window.__royalEnsureFriendship=ensureFriendship;

async function openFriendConversation(uid,name){
 if(!uid||uid===me?.uid)throw new Error("Choose an accepted friend to chat with.");
 await ensureFriendship(uid);
 const [mine,theirs]=await Promise.all([get(ref(db,"friends/"+me.uid+"/"+uid)),get(ref(db,"friends/"+uid+"/"+me.uid))]);
 if(!mine.exists()||!theirs.exists())throw new Error("This friendship could not be verified on both accounts.");
 if(stopFriendChat){stopFriendChat();stopFriendChat=null;}
 const pair=[me.uid,uid].sort(),path="friendChats/"+pair[0]+"/"+pair[1]+"/messages";
 activeFriendChat=path;activeFriendUid=uid;
 markFriendChatRead(uid);
 $("shFriendProfile").hidden=true;
 $("shFriendChatTitle").textContent="Private chat • "+(name||"Friend");
 const box=$("shFriendChatMessages");box.replaceChildren();box.textContent="Loading messages…";
 $("shFriendChatPanel").hidden=false;
 const messagesQuery=query(ref(db,path),orderByChild("at"),limitToLast(100));
 stopFriendChat=onValue(messagesQuery,snapshot=>{
  box.replaceChildren();
  snapshot.forEach(child=>{
   const message=child.val()||{},line=document.createElement("div"),meta=document.createElement("small"),body=document.createElement("div");
   line.className="sh-msg"+(message.uid===me.uid?" mine":"");
   meta.textContent=(message.name||"Player")+(message.uid===me.uid?" • You":"");
   body.textContent=String(message.text||"");
   line.append(meta,body);box.append(line);
  });
  if(!snapshot.exists())box.textContent="No messages yet. Start the conversation.";
  box.scrollTop=box.scrollHeight;
 },error=>{box.textContent="Chat unavailable: "+error.message;say("Private chat connection failed: "+error.message);});
}
async function royalSendPush(targetUid,eventType,title,body,eventId){
 try{
  const user=auth.currentUser;if(!user||!targetUid||targetUid===user.uid)return;
  const idToken=await user.getIdToken();
  await fetch("https://snake-and-ladder-pshr.onrender.com/api/notifications/send",{method:"POST",headers:{"Authorization":"Bearer "+idToken,"Content-Type":"application/json"},body:JSON.stringify({targetUid,eventType,title,body,eventId:String(eventId||Date.now())})});
 }catch(error){console.warn("Phone push delivery could not be requested:",error.message)}
}
async function sendFriendChat(){
 const path=activeFriendChat,uid=activeFriendUid;
 if(!path||!uid)throw new Error("Open an accepted friend’s private chat first.");
 const input=$("shFriendChatInput"),message=String(input.value||"").trim();
 if(!message)return;
 if(message.length>240)throw new Error("Messages must be 240 characters or fewer.");
 const [mine,theirs]=await Promise.all([get(ref(db,"friends/"+me.uid+"/"+uid)),get(ref(db,"friends/"+uid+"/"+me.uid))]);
 if(!mine.exists()||!theirs.exists())throw new Error("This friendship is no longer active.");
 await set(push(ref(db,path)),{uid:me.uid,name:profile?.name||"Player",text:message,at:Date.now()});
 input.value="";
}
function openPlayerProfile(uid,name){
 if(!uid||uid===me?.uid)return;if(stopFriendChat){stopFriendChat();stopFriendChat=null;}activeFriendChat=null;activeFriendUid=null;const box=$("shFriendProfile");if(!box)return;box.hidden=false;box.replaceChildren();$("shFriendChatPanel").hidden=true;
 const title=document.createElement("h3"),meta=document.createElement("p"),actions=document.createElement("div"),action=document.createElement("button"),chatAction=document.createElement("button"),close=document.createElement("button");chatAction.className="sh-btn sh-primary";chatAction.textContent="Open private chat";chatAction.onclick=()=>openFriendConversation(uid,name).catch(e=>say("Could not open private chat: "+e.message));
 title.textContent=name||"Royal Arena player";meta.className="sh-muted";meta.textContent="Fresher profile";actions.className="sh-row";action.className="sh-btn sh-primary";close.className="sh-btn";close.textContent="Close profile";close.onclick=()=>{box.hidden=true;box.replaceChildren()};actions.append(action,close);box.append(title,meta,actions);
 Promise.all([get(ref(db,"friends/"+me.uid+"/"+uid)),get(ref(db,"outgoingRequests/"+me.uid+"/"+uid)),get(ref(db,"friendRequests/"+me.uid))]).then(([friend,pending,incoming])=>{
 if(box.hidden)return;
 if(friend.exists()){actions.insertBefore(chatAction,action);action.textContent="Remove Friend";action.className="sh-btn";action.onclick=async()=>{if(!confirm("Remove "+(name||"this player")+" from your friends?"))return;action.disabled=true;try{await royalApi("/api/friends/remove",{friendUid:uid});box.hidden=true;say("Friend removed.")}catch(e){action.disabled=false;say("Could not remove friend: "+e.message)}}}
 else if(pending.exists()){action.textContent="Request Sent";action.disabled=true}
 else{let rid=null;incoming.forEach(x=>{if(x.val()?.from===uid)rid=x.key});if(rid){action.textContent="Accept Request";action.onclick=async()=>{action.disabled=true;try{await ensureFriendship(uid);say("Friend request accepted.");openPlayerProfile(uid,name)}catch(e){action.disabled=false;say("Could not accept request: "+e.message)}}}else{action.textContent="Add Friend";action.onclick=()=>sendRequestTo(uid,name).then(()=>{action.textContent="Request Sent";action.disabled=true}).catch(e=>say("Friend request failed: "+e.message))}}
 }).catch(e=>say("Could not load player profile: "+e.message));
}
function renderFriendCard(uid,data){
 const row=document.createElement("div");row.className="sh-item";row.dataset.friendUid=uid;const left=document.createElement("div"),name=document.createElement("button"),status=document.createElement("small"),view=document.createElement("button");
 name.type="button";name.className="sh-profile-link";name.textContent=data.name||"Royal Arena player";name.onclick=()=>openPlayerProfile(uid,data.name);status.className="sh-muted";status.textContent="Checking status…";left.append(name,document.createElement("br"),status);
 view.className="sh-btn";view.textContent="View profile";view.onclick=()=>openPlayerProfile(uid,data.name);const challengeBtn=document.createElement("button");challengeBtn.className="sh-btn sh-primary";challengeBtn.textContent="⚔ Challenge";challengeBtn.onclick=async()=>{const game=["snake","chess","uno"].includes(window.__royalSocialGameContext)?window.__royalSocialGameContext:"snake";challengeBtn.disabled=true;challengeBtn.textContent="Sending…";try{await challenge(uid,game);const label={snake:"Snake & Ladders",chess:"Chess",uno:"UNO"}[game];$("shFriendStatus").textContent=label+" challenge sent to "+(data.name||"your friend")+". They will see it in their shared Friends area.";}catch(e){$("shFriendStatus").textContent="Challenge not sent: "+e.message;}finally{challengeBtn.disabled=false;challengeBtn.textContent="⚔ Challenge";}};const call=document.createElement("button");call.className="sh-btn voice-friend-call";call.textContent="📞 Call";call.title="Call accepted friend";call.onclick=()=>window.royalVoiceCallFriend?.(uid,data.name);row.append(left,view,challengeBtn,call);$("shFriends").append(row);
 friendPresenceStops[uid]=onValue(ref(db,"presence/"+uid),s=>{const online=s.val()?.online===true;status.className=online?"sh-online":"sh-offline";status.textContent=online?"● ONLINE":"● OFFLINE"});
}
async function cancelOutgoingRequest(uid,requestId,name,button){if(!uid||!requestId)return;button.disabled=true;try{await remove(ref(db,"friendRequests/"+uid+"/"+requestId));await remove(ref(db,"outgoingRequests/"+me.uid+"/"+uid));say("Friend request to "+(name||"player")+" cancelled.")}catch(e){button.disabled=false;say("Could not cancel request: "+e.message)}}
async function searchPlayers(onlineOnly=false){
 const term=String($("shPlayerSearch").value||"").trim().toLowerCase();if(!onlineOnly&&!term){$("shPlayerResults").textContent="Enter a fresher name, or tap Show online.";return}
 const [ps,os,fs,rs]=await Promise.all([get(ref(db,"players")),get(ref(db,"presence")),get(ref(db,"friends/"+me.uid)),get(ref(db,"outgoingRequests/"+me.uid))]);const presence=os.val()||{},friends=fs.val()||{},outgoing=rs.val()||{},matches=[];
 ps.forEach(x=>{if(x.key===me.uid)return;const p=x.val()||{},name=String(p.name||""),online=presence[x.key]?.online===true;if(onlineOnly&&!online)return;if(term&&!name.toLowerCase().includes(term))return;matches.push({uid:x.key,name,online,pending:!!outgoing[x.key]})});
 matches.sort((a,b)=>Number(b.online)-Number(a.online)||a.name.localeCompare(b.name));const box=$("shPlayerResults");box.replaceChildren();if(!matches.length){box.textContent=onlineOnly?"No other players are online right now.":"No players match that name.";return}
 matches.slice(0,40).forEach(p=>{const row=document.createElement("div");row.className="sh-item";const left=document.createElement("div"),name=document.createElement("button"),status=document.createElement("small"),btn=document.createElement("button");name.type="button";name.className="sh-profile-link";name.textContent=p.name||"Royal Arena player";name.onclick=()=>openPlayerProfile(p.uid,p.name);status.className=p.online?"sh-online":"sh-offline";status.textContent=p.online?"● ONLINE":"● OFFLINE";left.append(name,document.createElement("br"),status);btn.className="sh-btn";btn.textContent=p.pending?"Request Sent":"View profile";btn.onclick=()=>openPlayerProfile(p.uid,p.name);row.append(left,btn);box.append(row)});
}
async function sendRequestTo(uid,name){
 if(!uid||uid===me.uid)return say("Choose another player.");
 const existing=await get(ref(db,"friends/"+me.uid+"/"+uid));
 if(existing.exists())return say("You are already friends with "+(name||"this player")+".");
 const pending=await get(ref(db,"outgoingRequests/"+me.uid+"/"+uid));
 if(pending.exists())return say("A friend request is already pending.");
 const rid=push(ref(db,"friendRequests/"+uid)).key;
 const updates={};
 updates["friendRequests/"+uid+"/"+rid]={from:me.uid,fromName:profile.name,at:Date.now()};
 updates["outgoingRequests/"+me.uid+"/"+uid]={requestId:rid,toName:name||"Player",at:Date.now()};
 await update(ref(db),updates);
 say("Friend request sent to "+(name||"player")+". They must accept it.");
}
async function sendRequest(){
 const p=await findPlayerByName($("shPlayerSearch").value);
 if(!p)return say("Fresher not found. Check the exact display name.");
 await sendRequestTo(p.uid,p.name);
}
function makeRoomCode(){const letters="ABCDEFGHJKLMNPQRSTUVWXYZ",digits="0123456789";let code="";for(let i=0;i<3;i++)code+=letters[Math.floor(Math.random()*letters.length)];for(let i=0;i<3;i++)code+=digits[Math.floor(Math.random()*digits.length)];return code}
function installOnlineGameHandlers(){
 window.__royalOnlineClaimTurn=async()=>{
  if(!activeRoom||!me)throw new Error("Your room connection is not ready.");
  const roomId=activeRoom,uid=me.uid;
  window.__royalLocalOnlineRollInProgress=true;
  window.__royalPendingServerGameState=null;
  try{
   const result=await royalApi("/api/matches/"+encodeURIComponent(roomId)+"/roll",{actionId:uid+"-"+Date.now()+"-"+Math.random().toString(36).slice(2,10)});
   if(!result.state||!Number.isInteger(Number(result.roll)))throw new Error("The server did not return a completed dice result.");
   window.__royalPendingServerGameState=result.state;
   return {value:Number(result.roll),id:result.state.lastAction?.id,roomId};
  }catch(error){window.__royalLocalOnlineRollInProgress=false;window.__royalPendingServerGameState=null;throw error}
 };
 window.__royalPublishOnlineGame=async(_players,_current,_lastRoll,_finished,_blockedSquares=[],_powerupTilesRemaining=[],expectedRoomId=null)=>{
  const roomId=expectedRoomId||activeRoom;
  if(!roomId||!me||activeRoom!==roomId)throw new Error("Your match room changed before the move was completed.");
  const state=window.__royalPendingServerGameState;
  window.__royalPendingServerGameState=null;
  window.__royalLocalOnlineRollInProgress=false;
  if(state)window.__royalLoadOnlineGame?.(state);
 };
 window.__royalUseOnlinePower=async(powerIndex)=>{
  if(!activeRoom||!me)throw new Error("Room connection is not ready.");
  const result=await royalApi("/api/matches/"+encodeURIComponent(activeRoom)+"/power",{actionId:me.uid+"-"+Date.now()+"-"+Math.random().toString(36).slice(2,10),powerIndex});
  if(!result.state)throw new Error("The server did not return the updated match state.");
  window.__royalLoadOnlineGame?.(result.state);
  return result.state;
 };
}
async function createRoom(privateRoom,gameType=null){
 const format=gameType==="chess"?"1v1":gameType==="uno"?"4p":$("shFormat").value,dice=gameType?1:Number($("shDice").value),id=push(ref(db,"matches")).key,now=Date.now();
 let code=null;
 if(privateRoom){
  for(let attempt=0;attempt<20;attempt++){
   const candidate=makeRoomCode();
   const reservation=await runTransaction(ref(db,"roomCodes/"+candidate),current=>current===null?{roomId:id,host:me.uid,at:now}:undefined,{applyLocally:false});
   if(reservation.committed){code=candidate;break}
  }
  if(!code)throw new Error("Could not reserve a unique room code. Please try again.");
 }
 const room={host:me.uid,hostName:profile.name,format,diceCount:dice,visibility:privateRoom?"private":"public",joinCode:code,status:"waiting",createdAt:now,players:{[me.uid]:{name:profile.name,team:0,joinedAt:now}},...(gameType?{gameType}: {})};
 const updates={["matches/"+id]:room};
 if(!privateRoom)updates["publicRooms/"+id]={roomId:id,host:me.uid,hostName:profile.name,format,diceCount:dice,status:"waiting",createdAt:now};
 try{await update(ref(db),updates)}catch(error){if(code)await remove(ref(db,"roomCodes/"+code)).catch(()=>{});throw error}
 activeRoom=id;window.__arenaRoomPlayers=room.players;
 window.dispatchEvent(new CustomEvent("royal:room",{detail:{roomId:id,uid:me.uid,name:profile.name}}));
 msay(privateRoom?"Private room created. Code: "+code:"Public room created. Room ID: "+id);
 listenChat(id);listenRoom(id);return id;
}
async function joinRoom(id,code=""){
 if(!me?.uid)throw new Error("Your player account is not ready.");
 const base="matches/"+id;
 const [statusSnap,playersSnap,formatSnap]=await Promise.all([
  get(ref(db,base+"/status")),get(ref(db,base+"/players")),get(ref(db,base+"/format"))
 ]);
 if(!statusSnap.exists()||!formatSnap.exists())throw new Error("Room not found.");
 const players=playersSnap.val()||{},alreadyJoined=!!players[me.uid];
 if(!alreadyJoined){
  if(statusSnap.val()!=="waiting")throw new Error("This room is no longer accepting players.");
  await royalApi("/api/matches/"+encodeURIComponent(id)+"/join",{code:String(code||"").toUpperCase()});
 }
 const refreshed=await get(ref(db,base+"/players")),roster=refreshed.val()||{};
 if(!roster[me.uid])throw new Error("The server did not confirm your place in this room.");
 activeRoom=id;window.__arenaRoomPlayers=roster;
 window.dispatchEvent(new CustomEvent("royal:room",{detail:{roomId:id,uid:me.uid,name:profile.name}}));
 window.__royalOnlineUid=me.uid;
 installOnlineGameHandlers();listenChat(id);listenRoom(id);
 msay(alreadyJoined?"You are already in this room.":"Joined "+formatSnap.val()+" room. Room chat is ready.");
}
function roomCapacity(format){return ({"1v1":2,"2v1":3,"2v2":4,"3p":3,"4p":4})[format]||4}
function renderRoster(room){const box=$("shRoomRoster");box.replaceChildren();const roster=room.players||{};const ids=Object.keys(roster);ids.sort((a,b)=>(roster[a].joinedAt||0)-(roster[b].joinedAt||0));ids.forEach((uid,i)=>item("shRoomRoster",(roster[uid].name||"Player")+(uid===room.host?" • HOST":""),"Team "+(Number(roster[uid].team)+1)+(uid===me.uid?" • You":""),null,null));if(!ids.length)box.textContent="Waiting for players…";$("shStartMatch").disabled=room.host!==me.uid||room.status!=="waiting"||ids.length<roomCapacity(room.format);$("shStartMatch").textContent=room.host===me.uid?"▶ Start match ("+ids.length+"/"+roomCapacity(room.format)+")":"Waiting for host to start";$("shLeaveRoom").disabled=false}
function clearLocalRoom(){window.dispatchEvent(new CustomEvent("royal:room",{detail:null}));clearTyping();if(stopChat){stopChat();stopChat=null}if(stopGameState){stopGameState();stopGameState=null}if(stopTyping){stopTyping();stopTyping=null}if(stopRoom){stopRoom();stopRoom=null}activeRoom=null;window.__royalOnlineGameActive=false;window.__arenaRoomPlayers={};$("leaveGameBtn").hidden=true;$("gameChatPanel").hidden=true;markChatRead();$("shRoomRoster").textContent="No room joined yet.";$("shStartMatch").disabled=true;$("shLeaveRoom").disabled=true;$("shMatchStatus").textContent="You are not in a room.";$("socialHub").classList.remove("open")}async function resetRoomForRematch(id,room){
 const state=room.gameState;if(!state||!Array.isArray(state.players)||room.host!==me.uid)return;
 const result=await royalApi("/api/matches/"+encodeURIComponent(id)+"/rematch",{round:String(state.startedAt||"0")});
 if(result.state)window.__royalLoadOnlineGame?.(result.state);
 if(result.reset)msay("Both players accepted. The secure rematch has started!");
}
window.__royalRequestRematch=async()=>{
 if(!activeRoom||!me)throw new Error("You are no longer connected to the match.");
 const roomSnap=await get(ref(db,"matches/"+activeRoom+"/gameState"));if(!roomSnap.exists())throw new Error("This match room no longer exists.");
 const round=String(roomSnap.val()?.startedAt||"0");
 const result=await royalApi("/api/matches/"+encodeURIComponent(activeRoom)+"/rematch",{round});
 if(result.state)window.__royalLoadOnlineGame?.(result.state);
 const status=$("rematchStatus");if(status)status.textContent="Rematch accepted. Waiting for the other player…";
 $("modal").innerHTML='<h2>🔁 Rematch requested</h2><p>Your acceptance has been sent. The game will restart when the other player accepts.</p><button id="rematchWaitClose">CLOSE</button>';
 $("rematchWaitClose").onclick=()=>$("overlay").hidden=true;
};
function listenRoom(id){
 registerRoomPresence(id).catch(e=>console.warn("Room presence unavailable:",e.message));
 if(stopRoom)stopRoom();
 if(stopGameState){stopGameState();stopGameState=null;}
 const base="matches/"+id;
 const stops=[];
 let roomMeta={},roomStatus="waiting",roomPlayers={},roomPresence={},roomVotes={},roomGameState=null;
 stopRoom=()=>{stops.splice(0).forEach(stop=>{try{stop()}catch{}})};
 const refreshRoomView=()=>{
  if(activeRoom!==id||!roomMeta.host||!roomMeta.format)return;
  const room={...roomMeta,status:roomStatus,players:roomPlayers,presence:roomPresence,rematchVotes:roomVotes,gameState:roomGameState};
  if(roomStatus==="playing"&&!roomGameState?.finished){
   const departed=Object.entries(roomPresence).find(([peer,p])=>peer!==me.uid&&p?.online===false);
   if(departed)finishMatchForDeparture(id,departed[0]).catch(e=>console.warn("Could not finish disconnected match:",e.message));
  }
  if(roomStatus==="closed"){
   if(activeRoom===id){msay("The host closed this room.");clearLocalRoom()}
   return;
  }
  window.__arenaRoomPlayers=roomPlayers;
  if(roomPlayers[me.uid])window.__royalOnlineUid=me.uid;
  renderRoster(room);
  if(roomStatus==="playing"&&roomGameState?.finished&&!roomMeta.gameType){
   const round=String(roomGameState.startedAt||"0"),votes=roomVotes[round]||{},uids=Object.keys(roomPlayers);
   const accepted=uids.filter(peer=>votes[peer]?.accepted===true);
   if(uids.length&&accepted.length===uids.length&&roomMeta.host===me.uid&&rematchResettingRoom!==id){
    rematchResettingRoom=id;
    resetRoomForRematch(id,room).catch(e=>msay("Could not start rematch: "+e.message)).finally(()=>{rematchResettingRoom=null});
    return;
   }
   const otherAccepted=accepted.some(peer=>peer!==me.uid),mine=!!votes[me.uid]?.accepted;
   const promptKey=id+":"+round+":"+accepted.join(",");
   if(otherAccepted&&!mine&&rematchPromptedFor!==promptKey){
    rematchPromptedFor=promptKey;
    $("overlay").hidden=false;
    $("modal").innerHTML='<h2>🔁 Rematch invitation</h2><p>Your opponent wants another round. Do you accept?</p><button class="primary" id="acceptRematch">ACCEPT REMATCH</button><button id="declineRematch">NOT NOW</button>';
    $("acceptRematch").onclick=()=>window.__royalRequestRematch().catch(e=>msay(e.message));
    $("declineRematch").onclick=()=>{$("overlay").hidden=true;set(ref(db,base+"/rematchVotes/"+round+"/"+me.uid),{accepted:false,at:Date.now()}).catch(e=>msay(e.message))};
   }
   if(mine&&accepted.length<uids.length)msay("You accepted the rematch. Waiting for the other player…");
  }
 };
 Promise.all([get(ref(db,base+"/host")),get(ref(db,base+"/format")),get(ref(db,base+"/gameType"))]).then(([hostSnap,formatSnap,typeSnap])=>{
  roomMeta={host:hostSnap.val(),format:formatSnap.val(),gameType:typeSnap.val()||null};
  if(roomMeta.gameType&&roomGameState&&["chess","uno"].includes(roomMeta.gameType))window.__royalBoardGameRoomState?.(roomMeta.gameType,id).catch(e=>console.warn("Board game sync:",e.message));
  refreshRoomView();
 }).catch(e=>msay("Room details could not be loaded: "+e.message));
 stops.push(onValue(ref(db,base+"/status"),snap=>{roomStatus=snap.val()||"waiting";refreshRoomView()},e=>msay("Room status update failed: "+e.message)));
 stops.push(onValue(ref(db,base+"/players"),snap=>{roomPlayers=snap.val()||{};refreshRoomView()},e=>msay("Room roster update failed: "+e.message)));
 stops.push(onValue(ref(db,base+"/presence"),snap=>{roomPresence=snap.val()||{};refreshRoomView()},e=>msay("Room presence update failed: "+e.message)));
 stops.push(onValue(ref(db,base+"/rematchVotes"),snap=>{roomVotes=snap.val()||{};refreshRoomView()},e=>msay("Rematch update failed: "+e.message)));
 stopGameState=onValue(ref(db,base+"/gameState"),snap=>{
  roomGameState=snap.val();
  if(activeRoom===id&&snap.exists()){if(roomMeta.gameType&&["chess","uno"].includes(roomMeta.gameType)){window.__royalBoardGameRoomState?.(roomMeta.gameType,id).catch(e=>console.warn("Board game sync:",e.message));}else window.__royalLoadOnlineGame?.(roomGameState);}
  refreshRoomView();
 },e=>msay("Game state update failed: "+e.message));
}
async function startRoomMatch(){
 if(!activeRoom||!me)throw new Error("Join a room before starting.");
 const roomId=activeRoom;
 const result=await royalApi("/api/matches/"+encodeURIComponent(roomId)+"/start",{});
 if(!result.state)throw new Error("The server did not return the secure match state.");
 window.__royalOnlineUid=me.uid;
 installOnlineGameHandlers();
 window.__royalLoadOnlineGame?.(result.state);
 msay("Match started. The server is controlling the game state.");
}
async function registerRoomPresence(id){
 const presenceRef=ref(db,"matches/"+id+"/presence/"+me.uid);
 await onDisconnect(presenceRef).set({online:false});
 await set(presenceRef,{online:true,seenAt:Date.now()});
}
async function finishMatchForDeparture(id,departedUid){
 const result=await royalApi("/api/matches/"+encodeURIComponent(id)+"/leave",{departedUid});
 return !!result.state?.finished;
}
async function leaveRoom(){
 if(!activeRoom||!me)return;
 const id=activeRoom;
 await royalApi("/api/matches/"+encodeURIComponent(id)+"/leave",{departedUid:me.uid});
 await remove(ref(db,"matches/"+id+"/presence/"+me.uid)).catch(()=>{});
 clearLocalRoom();
 msay("You left the room.");
 $("socialHub").classList.add("open");
}
const challengePending=new Set();
async function challenge(uid,gameType="snake"){
 if(!uid||uid===me.uid)throw new Error("Choose another fresher to challenge.");
 gameType=["snake","chess","uno"].includes(gameType)?gameType:"snake";
 const pendingKey=uid+":"+gameType;
 if(challengePending.has(pendingKey))throw new Error("Your challenge is already being sent. Please wait.");
 challengePending.add(pendingKey);
 let id=null;
 try{
  await ensureFriendship(uid);
  const [friend,theirs,existing]=await Promise.all([
   get(ref(db,"friends/"+me.uid+"/"+uid)),
   get(ref(db,"friends/"+uid+"/"+me.uid)),
   get(ref(db,"challenges/"+uid))
  ]);
  if(!friend.exists()||!theirs.exists())throw new Error("You can challenge only an accepted friend.");
  let duplicate=false;
  existing.forEach(child=>{const item=child.val()||{};if(item.from===me.uid&&(["snake","chess","uno"].includes(item.gameType)?item.gameType:"snake")===gameType)duplicate=true;});
  if(duplicate)throw new Error("You already have a pending "+({snake:"Snake & Ladders",chess:"Chess",uno:"UNO"}[gameType])+" challenge with this friend.");
  id=await createRoom(true,gameType);
  try{
   await set(ref(db,"challenges/"+uid+"/"+id),{from:me.uid,fromName:profile.name,roomId:id,at:Date.now(),gameType});
    royalSendPush(uid,"challenge","New "+({snake:"Snake & Ladders",chess:"Chess",uno:"UNO"}[gameType])+" challenge",profile.name+" challenged you to a game.",id);
  }catch(error){
   await remove(ref(db,"challenges/"+uid+"/"+id)).catch(()=>{});
   await royalApi("/api/matches/"+encodeURIComponent(id)+"/close",{}).catch(()=>{});
   if(activeRoom===id)clearLocalRoom();
   throw new Error("The invitation could not be saved. The unused room was closed. "+error.message);
  }
  msay("Challenge sent to "+(friend.val()?.name||"your friend")+". "+$("shMatchStatus").textContent);
  return id;
 }finally{challengePending.delete(pendingKey);}
}
function markChatRead(){unreadChatCount=0;const badge=$("gameChatBadge");badge.hidden=true;badge.textContent="0"}
function clearTyping(){if(typingTimer)clearTimeout(typingTimer);typingTimer=null;if(activeRoom&&me)remove(ref(db,"matches/"+activeRoom+"/typing/"+me.uid)).catch(()=>{})}
function updateTyping(){if(!activeRoom||!me)return;const typingRef=ref(db,"matches/"+activeRoom+"/typing/"+me.uid);set(typingRef,{name:profile?.name||"Player",at:Date.now()}).then(()=>onDisconnect(typingRef).remove()).catch(e=>console.warn("Typing presence unavailable:",e.message));if(typingTimer)clearTimeout(typingTimer);typingTimer=setTimeout(()=>remove(typingRef).catch(()=>{}),1800)}
function listenChat(id){
 if(stopChat)stopChat();
 if(stopTyping)stopTyping();
 chatPrimed=false;
 chatSeenKeys=new Set();
 markChatRead();
 stopChat=onValue(query(ref(db,"matches/"+id+"/chat"),orderByChild("at"),limitToLast(100)),snapshot=>{
  $("shChat").replaceChildren();
  $("gameChatFeed").replaceChildren();
  let incoming=0;
  snapshot.forEach(child=>{
   const message=child.val()||{};
   const myTeam=Number((window.__arenaRoomPlayers||{})[me.uid]?.team||0);
   if(message.audience==="team"&&message.team!==myTeam)return;
   if(message.audience==="opponents"&&message.team===myTeam)return;
   if(!chatSeenKeys.has(child.key)){
    if(chatPrimed&&message.uid!==me.uid)incoming++;
    chatSeenKeys.add(child.key);
   }
   const bubble=document.createElement("div");
   bubble.className="sh-msg"+(message.uid===me.uid?" mine":"");
   const meta=document.createElement("small");
   meta.textContent=(message.name||"Player")+(message.uid===me.uid?" • You":"");
   const body=document.createElement("div");
   body.textContent=message.text||"";
   bubble.append(meta,body);
   $("shChat").append(bubble);
   const line=document.createElement("p");
   line.className=message.uid===me.uid?"mine":"";
   const who=document.createElement("strong");
   who.textContent=(message.name||"Player")+": ";
   line.append(who,document.createTextNode(message.text||""));
   $("gameChatFeed").append(line);
  });
  if(chatPrimed&&incoming>0&&$("gameChatPanel").hidden){
   unreadChatCount+=incoming;
   const badge=$("gameChatBadge");
   badge.textContent=unreadChatCount>99?"99+":String(unreadChatCount);
   badge.hidden=false;
  }
  chatPrimed=true;
  $("shChat").scrollTop=$("shChat").scrollHeight;
  $("gameChatFeed").scrollTop=$("gameChatFeed").scrollHeight;
 },error=>msay("Chat connection failed: "+error.message));
 stopTyping=onValue(ref(db,"matches/"+id+"/typing"),snapshot=>{
  const names=[];
  snapshot.forEach(child=>{
   const value=child.val();
   if(child.key!==me.uid&&value?.name)names.push(value.name);
  });
  const message=names.length?names.slice(0,2).join(" and ")+(names.length>2?" and others":"")+" typing…":"";
  $("shTyping").textContent=message;
  $("gameChatTyping").textContent=message;
 },error=>console.warn("Typing listener:",error.message));
}
async function sendChat(){
 if(!activeRoom)return msay("Create or join a room first.");
 const text=$("shMessage").value.trim();if(!text)return;
 if(text.length>240)throw new Error("Room messages must be 240 characters or fewer.");
 const playerSnap=await get(ref(db,"matches/"+activeRoom+"/players/"+me.uid));
 if(!playerSnap.exists())throw new Error("You are no longer a member of this room.");
 const audience=$("shAudience").value,team=Number(playerSnap.val()?.team)||0;
 await set(push(ref(db,"matches/"+activeRoom+"/chat")),{uid:me.uid,name:profile.name,text,audience,team,at:Date.now()});
 $("shMessage").value="";$("gameChatMessage").value="";clearTyping();
}
async function quickMatch(){if(queueTimeout)clearTimeout(queueTimeout);const format=$("shFormat").value;if(format!=="1v1")return msay("Quick Match currently pairs 1v1 players. For 2v1, 2v2 or 3–4 players, create a public lobby so the host can fill the room.");const diceCount=Number($("shDice").value),qref=ref(db,"matchQueue/"+format+"/"+me.uid),now=Date.now();await set(qref,{uid:me.uid,name:profile.name,diceCount,at:now});msay("Searching for an opponent… 15 seconds.");let finished=false,stopQueue=null;const finish=()=>{if(stopQueue)stopQueue();if(queueTimeout)clearTimeout(queueTimeout)};stopQueue=onValue(qref,s=>{const v=s.val();if(!v||!v.matchedRoomId||finished)return;if(v.matchedBy!==me.uid){finished=true;finish();joinRoom(v.matchedRoomId).then(()=>remove(qref)).catch(e=>msay(e.message));}});const snap=await get(ref(db,"matchQueue/"+format));let rival=null;snap.forEach(c=>{const v=c.val();if(c.key!==me.uid&&!rival&&v&&v.diceCount===diceCount&&!v.matchedRoomId&&!v.claimed&&now-(v.at||now)<30000)rival={uid:c.key,...v}});if(rival){const claim=await runTransaction(ref(db,"matchQueue/"+format+"/"+rival.uid),v=>v&&!v.claimed&&!v.matchedRoomId?{...v,claimed:me.uid}:undefined);if(claim.committed){const id=push(ref(db,"matches")).key,created=Date.now(),room={host:me.uid,hostName:profile.name,format,diceCount,visibility:"public",status:"waiting",createdAt:created,players:{[me.uid]:{name:profile.name,team:0,joinedAt:created},[rival.uid]:{name:rival.name,team:1,joinedAt:created}}};await set(ref(db,"matches/"+id),room);await set(ref(db,"publicRooms/"+id),{roomId:id,host:me.uid,hostName:profile.name,format,diceCount,status:"waiting",createdAt:created});await update(ref(db,"matchQueue/"+format+"/"+rival.uid),{matchedRoomId:id,matchedBy:me.uid});await remove(qref);finished=true;finish();activeRoom=id;window.__arenaRoomPlayers=room.players;window.dispatchEvent(new CustomEvent("royal:room",{detail:{roomId:id,uid:me.uid,name:profile.name}}));window.__royalOnlineUid=me.uid;installOnlineGameHandlers();;listenChat(id);listenRoom(id);await startRoomMatch();msay("Opponent found: "+rival.name+". The online match is starting.");return}}queueTimeout=setTimeout(async()=>{if(finished)return;finished=true;finish();await remove(qref);const id=await createRoom(false);msay("No opponent found yet. Your public lobby is open; another player can still join from the lobby list.");},15000)}
function loadPublicRooms(){
 if(stopPublicRooms){stopPublicRooms();stopPublicRooms=null;}
 stopPublicRooms=onValue(query(ref(db,"publicRooms"),orderByChild("createdAt"),limitToLast(30)),s=>{
  $("shPublicRooms").replaceChildren();const rooms=[];
  s.forEach(c=>{const v=c.val();if(v&&v.status==="waiting")rooms.push(v)});
  rooms.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  rooms.forEach(r=>item("shPublicRooms",r.hostName+" • "+r.format,r.diceCount+" dice • "+new Date(r.createdAt).toLocaleTimeString(),"Join",()=>joinRoom(r.roomId).catch(e=>msay("Join failed: "+e.message))));
  if(!rooms.length)$("shPublicRooms").textContent="No open public rooms. Create one or use Quick match.";
 },e=>{$("shPublicRooms").textContent="Lobby unavailable: "+e.message;});
}
$("shCode").addEventListener("input",e=>{const v=e.target.value.replace(/[^a-z0-9]/gi,"").toUpperCase().slice(0,6);e.target.value=v});$("shCode").addEventListener("paste",()=>setTimeout(()=>{$("shCode").value=$("shCode").value.replace(/[^a-z0-9]/gi,"").toUpperCase().slice(0,6)},0));$("shSaveName").onclick=async()=>{const btn=$("shSaveName");const name=safeName($("shName").value);if(!me||!auth.currentUser){say("Still connecting to your player account. Wait a moment and try again.");return}if(name.length<3){say("Choose a name with at least 3 characters.");return}btn.disabled=true;const oldLabel=btn.textContent;btn.textContent="Saving…";try{await saveAccountName(auth.currentUser,name);say("Name saved successfully to your Firebase profile and leaderboard.");}catch(e){console.error("Profile save failed:",e);say("Name was NOT saved: "+(e?.message||"Unknown Firebase error"));}finally{btn.disabled=false;btn.textContent=oldLabel}};
$("shSearchPlayers").onclick=()=>searchPlayers(false).catch(e=>say("Fresher search failed: "+e.message));$("shOnlinePlayers").onclick=()=>searchPlayers(true).catch(e=>say("Online player search failed: "+e.message));$("shPlayerSearch").addEventListener("keydown",e=>{if(e.key==="Enter")searchPlayers(false).catch(x=>say(x.message))});$("shAddByCode").onclick=()=>addFriendByCode().catch(e=>say("Friend request failed: "+e.message));$("shChallengeByCode").onclick=()=>challengeByCode().catch(e=>say("Challenge failed: "+e.message));$("shRetryFriendCode").onclick=()=>{const box=$("shMyFriendCode");if(box)box.textContent="Creating your code…";ensureFriendCode().catch(e=>{if(box)box.textContent="Code unavailable — tap Retry";say("Friend code: "+e.message)});};$("shCopyFriendCode").onclick=async()=>{const code=$("shMyFriendCode").textContent;if(!/^[A-Z0-9]{8}$/.test(code))return say("Your friend code is not ready. Tap Retry.");try{await navigator.clipboard.writeText(code);say("Friend code copied.");}catch{say("Your friend code is "+code);}};$("shFriendChatSend").onclick=()=>sendFriendChat().catch(e=>say("Message not sent: "+e.message));$("shFriendChatInput").addEventListener("keydown",e=>{if(e.key==="Enter")sendFriendChat().catch(x=>say(x.message))});$("shFriendChatClose").onclick=()=>{if(stopFriendChat){stopFriendChat();stopFriendChat=null}activeFriendChat=null;activeFriendUid=null;$("shFriendChatPanel").hidden=true};
$("shPublic").onclick=()=>createRoom(false).catch(e=>msay(e.message));$("shPrivate").onclick=()=>createRoom(true).catch(e=>msay(e.message));$("shJoin").onclick=async()=>{const code=$("shCode").value.replace(/[^a-z0-9]/gi,"").toUpperCase().slice(0,6);$("shCode").value=code; if(!/^[A-Z]{3}[0-9]{3}$/.test(code))return msay("Enter a room code in the format ABC123.");const codeSnap=await get(ref(db,"roomCodes/"+code));const id=codeSnap.exists()?codeSnap.val().roomId:null;if(!id)return msay("No room matches that code.");joinRoom(id,code).catch(e=>msay(e.message))};$("shQuick").onclick=()=>quickMatch().catch(e=>msay(e.message));$("shStartMatch").onclick=()=>startRoomMatch().catch(e=>msay("Could not start match: "+e.message));$("shLeaveRoom").onclick=()=>{if(confirm("Leave this room? If the match has started, your opponent will win."))leaveRoom().catch(e=>msay("Could not leave room: "+e.message))};$("leaveGameBtn").onclick=()=>{if(confirm("Leave this match? Your opponent will be declared the winner."))leaveRoom().catch(e=>say("Could not leave the match: "+e.message))};$("shSendChat").onclick=()=>sendChat().catch(e=>msay(e.message));$("gameChatToggle").onclick=()=>{const panel=$("gameChatPanel");panel.hidden=!panel.hidden;if(!panel.hidden)markChatRead()};$("gameChatClose").onclick=()=>$("gameChatPanel").hidden=true;$("gameChatSend").onclick=async()=>{try{$("shMessage").value=$("gameChatMessage").value;$("shAudience").value=$("gameAudience").value;await sendChat();$("gameChatMessage").value=""}catch(e){msay("Chat: "+e.message)}};$("gameChatMessage").addEventListener("input",updateTyping);$("shMessage").addEventListener("input",updateTyping);$("gameChatMessage").addEventListener("blur",clearTyping);$("shMessage").addEventListener("blur",clearTyping);$("gameChatMessage").addEventListener("keydown",e=>{if(e.key==="Enter")$("gameChatSend").click()});$("shMessage").addEventListener("keydown",e=>{if(e.key==="Enter")sendChat().catch(x=>msay(x.message))});
window.__royalAuthReady=(async()=>{try{try{await setPersistence(auth,browserLocalPersistence)}catch(persistenceError){console.warn("Could not enable persistent Firebase sign-in; continuing with the available browser persistence:",persistenceError)}let user=auth.currentUser;if(!user){const cred=await signInAnonymously(auth);user=cred.user}await ensurePlayerProfile(user);const globalPresenceRef=ref(db,"presence/"+user.uid);let globalPresenceConnected=false;onValue(ref(db,".info/connected"),connected=>{globalPresenceConnected=connected.val()===true;if(globalPresenceConnected){onDisconnect(globalPresenceRef).set({online:false,lastSeen:Date.now()}).then(()=>set(globalPresenceRef,{online:true,lastSeen:Date.now()})).catch(e=>console.warn("Global presence unavailable:",e.message));}});setInterval(()=>{if(globalPresenceConnected&&auth.currentUser?.uid===user.uid)set(globalPresenceRef,{online:true,lastSeen:Date.now()}).catch(e=>console.warn("Presence heartbeat unavailable:",e.message));},30000);$("shName").value=profile.name;localStorage.setItem("royalPlayerName",profile.name);$("shIdentity").textContent=profile.name+" • ELO "+profile.elo+" • ⭐ "+(profile.starRating||"5.0");$("shSaveName").disabled=false;showAuthState(user);say(user.isAnonymous?"Connected as a guest. Create a permanent email account to keep your profile across devices.":"Welcome back! Your permanent Royal Arena account is connected.");loadLeaderboard();refreshSocial();initSocialNotifications();loadPublicRooms();return true}catch(e){console.error("Firebase startup failed:",e);say("Firebase sign-in/database error: "+e.message+" — enable Anonymous and Email/Password sign-in in Firebase Authentication.");throw e}})();
