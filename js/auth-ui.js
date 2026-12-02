
(()=>{const flow=document.getElementById('introFlow'),panel=document.getElementById('introPanel'),app=document.querySelector('.app');const wait=ms=>new Promise(r=>setTimeout(r,ms));let currentName='';
window.__royalAuthModuleState="script-loading";
window.addEventListener("error",event=>{
 if(window.__royalCreateAccount&&window.__royalLogin)return;
 const detail=event.error?.message||event.message||"A script or module resource failed to load";
 window.__royalAuthModuleError=detail;
 window.__royalAuthModuleState="runtime-error";
 console.error("[Royal Arena] Startup script error:",event.error||event);
 const status=document.getElementById("shAuthStatus");
 if(status)status.textContent="Royal Arena sign-in startup error: "+detail;
});
window.addEventListener("unhandledrejection",event=>{
 const detail=String(event.reason?.message||event.reason||"Unhandled startup rejection");
 // Voice is an optional subsystem: never let its startup failure poison the main sign-in loader.
 if(/Voice module waiting for Firebase failed|voice.*Firebase initialization|Shared Firebase initialization/i.test(detail)){
  console.error("[Royal Arena] Optional voice startup failed; keeping sign-in available:",event.reason);
  const voiceStatus=document.getElementById("royalVoiceStatus");
  if(voiceStatus)voiceStatus.textContent="Voice services are temporarily unavailable. Game sign-in can continue.";
  return;
 }
 if(window.__royalCreateAccount&&window.__royalLogin)return;
 window.__royalAuthModuleError=detail;
 window.__royalAuthModuleState="runtime-error";
 console.error("[Royal Arena] Startup promise rejected:",event.reason);
 const status=document.getElementById("shAuthStatus");
 if(status)status.textContent="Royal Arena sign-in startup error: "+detail;
});
async function waitForAuth(){
 const deadline=Date.now()+20000;
 while(!window.__royalCreateAccount||!window.__royalLogin){
  if(window.__royalAuthModuleError)throw new Error("Firebase module import failed: "+window.__royalAuthModuleError);
  if(Date.now()>=deadline)throw new Error("Firebase authentication did not initialise within 20 seconds. Module state: "+(window.__royalAuthModuleState||"not-started")+". Check the browser console and Firebase CDN requests.");
  await new Promise(resolve=>setTimeout(resolve,100));
 }
}
function safeText(v){return String(v||'').replace(/[&<>"]/g,'')}
let royalBackContext='home';
function setRoyalBackVisible(visible){const b=document.getElementById('royalBackButton');if(b)b.hidden=!visible;}
function royalGoBack(){
 const hub=document.getElementById('socialHub'),overlay=document.getElementById('overlay'),flow=document.getElementById('introFlow'),app=document.querySelector('.app');
 if(hub&&hub.classList.contains('open')){hub.classList.remove('open');if(royalBackContext==='home'){window.__royalReturnHome?.();}else if(royalBackContext==='modes'){app.hidden=true;flow.hidden=false;showModes(currentName);}else{setRoyalBackVisible(false);}return;}
 if(overlay&&!overlay.hidden){overlay.hidden=true;app.hidden=true;flow.hidden=false;showModes(currentName);return;}
 if(!flow.hidden&&royalBackContext==='modes'){showHome(currentName);return;}
 setRoyalBackVisible(false);
}
// Expose the lobby's back-navigation controls to the Firebase module script.
window.__royalGoBack=royalGoBack;
window.__royalSetBackContext=(context)=>{royalBackContext=context||'home';setRoyalBackVisible(true);};
function showAuth(mode='register'){
 const gameNav=document.getElementById('royalGameNav');if(gameNav)gameNav.style.display='none';
 royalBackContext='auth';setRoyalBackVisible(false);
 const isLogin=mode==='login';
 panel.innerHTML='<div class="intro-kicker">WELCOME TO THE ROYAL TABLETOP</div><h1>'+(isLogin?'Welcome back':'Create your Royal Arena account')+'</h1><p>'+(isLogin?'Log in to restore your saved fresher profile.':'Choose your fresher name and add your email and password. Your profile will be saved to Royal Arena.')+'</p>'+(isLogin?'':'<input class="intro-input" id="introName" maxlength="18" autocomplete="nickname" placeholder="Choose a username">')+'<input class="intro-input" id="introEmail" type="email" autocomplete="email" placeholder="Gmail address or email address"><div class="intro-password-wrap" style="position:relative;width:100%;"><input class="intro-input" id="introPassword" type="password" autocomplete="'+(isLogin?'current-password':'new-password')+'" placeholder="Password (at least 6 characters)" style="padding-right:76px;width:100%;box-sizing:border-box;"><button type="button" id="toggleIntroPassword" aria-label="Show password" aria-pressed="false" title="Show password" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);border:0;background:transparent;color:inherit;cursor:pointer;padding:8px;display:flex;align-items:center;justify-content:center;" ><svg id="introPasswordEye" xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></button></div><button class="intro-primary" id="introSubmit">'+(isLogin?'LOG IN':'CREATE ACCOUNT')+'</button><p class="intro-note" id="introAuthStatus">Your email is used for sign-in and is not displayed on the public leaderboard.</p><div class="intro-actions"><button class="intro-back" id="introSwitch">'+(isLogin?'← New player? Create an account':'Already have an account? Log in')+'</button></div>';
 const name=document.getElementById('introName'),email=document.getElementById('introEmail'),password=document.getElementById('introPassword'),status=document.getElementById('introAuthStatus'),submit=document.getElementById('introSubmit');
 const passwordToggle=document.getElementById('toggleIntroPassword');passwordToggle.onclick=()=>{const visible=password.type==='password';password.type=visible?'text':'password';passwordToggle.innerHTML=visible?'<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a16.7 16.7 0 0 1-4 4.8"/><path d="M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.7 10.7 0 0 0 4.2-.9"/></svg>':'<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';passwordToggle.setAttribute('aria-label',visible?'Hide password':'Show password');passwordToggle.setAttribute('title',visible?'Hide password':'Show password');passwordToggle.setAttribute('aria-pressed',String(visible));};
 if(name)name.value=localStorage.getItem('royalPlayerName')||'';
 email.value=localStorage.getItem('royalEmail')||'';
 submit.onclick=async()=>{
  submit.disabled=true;submit.textContent=isLogin?'LOGGING IN…':'CREATING ACCOUNT…';status.textContent='Connecting securely to Royal Arena…';
  let notice="";
  try{
   await waitForAuth();
   if(isLogin){
    const result=await window.__royalLogin(email.value,password.value);
    currentName=result.name;
    localStorage.setItem('royalEmail',email.value.trim().toLowerCase());
   }else{
    const result=await window.__royalCreateAccount(name.value,email.value,password.value);
    currentName=result.name;
    notice=result.profileWarning||"";
    localStorage.setItem('royalPlayerName',currentName);
    localStorage.setItem('royalEmail',email.value.trim().toLowerCase());
   }
   localStorage.setItem('royalPlayerName',currentName);
   showHome(currentName);
   if(notice)window.setTimeout(()=>alert("Your account was created successfully, but one profile step needs attention: "+notice+" You can log in normally; try saving your username again later."),100);
  }catch(e){
   console.error('Royal Arena account flow:',e);
   status.textContent=e.code==='auth/email-already-in-use'?'This email already has an account. Choose Log in instead.':e.code==='auth/invalid-credential'?'Email or password is incorrect. Please check and try again.':e.message||'Could not complete account setup. Please try again.';
  }finally{submit.disabled=false;submit.textContent=isLogin?'LOG IN':'CREATE ACCOUNT';}
 };
 document.getElementById('introSwitch').onclick=()=>showAuth(isLogin?'register':'login');
 document.getElementById('introPassword').addEventListener('keydown',e=>{if(e.key==='Enter')submit.click()});
 if(isLogin){const reset=document.createElement('button');reset.className='intro-back';reset.textContent='Forgot password?';reset.onclick=async()=>{try{await window.__royalResetPassword(email.value);status.textContent='Password reset email sent. Check your inbox.';}catch(e){status.textContent=e.message;}};panel.querySelector('.intro-actions').prepend(reset);}
}
function showGuestName(){panel.innerHTML='<div class="intro-kicker">GUEST PLAY</div><h1>Choose your fresher name</h1><p>You can play without creating an account, but guest progress may not follow you to another device.</p><input class="intro-input" id="guestName" maxlength="18" autocomplete="nickname" placeholder="Enter a fresher name"><button class="intro-primary" id="guestContinue">CONTINUE AS GUEST</button><button class="intro-back" id="guestBack">← Back to account options</button>';const input=document.getElementById('guestName');input.value=localStorage.getItem('royalPlayerName')||'';document.getElementById('guestContinue').onclick=async()=>{const n=input.value.trim().replace(/[.#$\[\]\/\\]/g,'').slice(0,18);if(n.length<3){input.focus();input.setCustomValidity('Please enter at least 3 characters.');input.reportValidity();return}try{await window.__royalAuthReady;await window.__royalSaveGuestName(n);localStorage.setItem('royalPlayerName',n);currentName=n;showHome(n);}catch(e){document.getElementById('guestBack').textContent='Could not save: '+e.message;}};document.getElementById('guestBack').onclick=()=>showAuth('register')}
function showName(){showAuth('register')}
function showHome(name){
 window.__royalSelectedGame='snake';ensureRoyalGameNav();
 royalBackContext='home';setRoyalBackVisible(false);
 // Always clear the game/social overlay before showing the home lobby.
 document.getElementById('socialHub')?.classList.remove('open');
 document.getElementById('overlay').hidden=true;
 currentName=name||currentName||localStorage.getItem('royalPlayerName')||'Player';
 app.hidden=true;flow.hidden=false;
 panel.innerHTML='<div class="lobby-shell"><button type="button" class="lobby-theme-toggle" id="lobbyThemeToggle" aria-label="Switch colour theme" title="Switch colour theme">🌙</button><div class="lobby-top"><div><div class="intro-kicker">THE ROYAL TABLETOP</div><div class="intro-brand">♛ ROYAL ARENA</div><div class="lobby-edition">YOUR KINGDOM. YOUR NEXT MOVE.</div></div><div class="lobby-crown">♔</div></div><div class="lobby-welcome"><div class="lobby-eyebrow">WELCOME BACK</div><h1>'+safeText(currentName)+'</h1><p>Your arena is ready. Choose your next adventure, fresher.</p></div><div class="lobby-profile"><div class="lobby-avatar">♟</div><div class="lobby-player-copy"><b>'+safeText(currentName)+'</b><span>FRESHER PROFILE • YOUR PROGRESS IS SAVED</span></div><button class="lobby-profile-link" id="lobbyMusicOpen" type="button" title="Open your personal music player">🎵 MY MUSIC</button><button class="lobby-profile-link" data-home="profile">VIEW PROFILE <span>→</span></button></div><div class="lobby-section-heading"><span>EXPLORE THE ARENA</span><i>CHOOSE YOUR DESTINATION</i></div><div class="intro-actions lobby-actions"><button class="intro-choice lobby-feature" data-home="play"><span class="lobby-card-icon">⚔</span><b>PLAY A GAME</b><span>Quick Match, AI, Bots, Local Play and Online Rooms</span><strong class="lobby-card-arrow">→</strong></button><button class="intro-choice lobby-card lobby-leaderboard" data-home="leaderboard"><span class="lobby-card-icon">🏆</span><b>GLOBAL LEADERBOARD</b><span>View fresher rankings and standings</span></button><button class="intro-choice lobby-card lobby-friends" data-home="friends"><span class="lobby-card-icon">🤝</span><b>FRIENDS & CHALLENGES</b><span>Connect and challenge friends</span></button></div><button class="intro-choice lobby-admin" id="adminHomeOpen" hidden><span class="lobby-card-icon">👑</span><b>SUPER ADMIN DASHBOARD</b><span>Private management area for the verified Super Admin.</span><strong class="lobby-card-arrow">→</strong></button><div class="lobby-footer"><span>♛ ROYAL ARENA <i>•</i> PLAY FAIR. PLAY ROYALLY.</span><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button type="button" class="intro-back" id="lobbyAppInfo">App Info / Credits</button><button class="intro-back" id="lobbySwitch">Switch account / Log out</button></div></div></div>';
 panel.onclick=(event)=>{
  const b=event.target.closest('[data-home]');
  if(!b||!panel.contains(b))return;
  const action=b.dataset.home;
  if(action==='play'){document.getElementById('socialHub').classList.remove('open');showModes(currentName);return}
  if(action==='match'||action==='online'){window.__royalOpenSocialPage('match','home');return}
  if(action==='friends'){window.__royalOpenSocialPage('friends','home');return}
  if(action==='profile'){window.__royalOpenSocialPage('profile','home');return}
  if(action==='leaderboard'){window.__royalOpenSocialPage('leaderboard','home');return}
  if(action==='settings'){window.__royalOpenSocialPage('profile','home');return}
 };
 document.getElementById('lobbyThemeToggle').onclick=()=>window.__royalSetTheme?.(document.body.dataset.theme==="dark"?"light":"dark");
 window.__royalSetTheme?.(localStorage.getItem("royalTheme")||"dark");
 document.getElementById('lobbyAppInfo').onclick=()=>alert('ROYAL ARENA\\n\\nProducer: Nzekwe Chinaza Somtochukwu\\nCredit to: Ezeigwe Simon Chisom\\nPowered by: simonsays.ai');
 document.getElementById('lobbySwitch').onclick=()=>showAuth('login');
 document.getElementById('adminHomeOpen').onclick=async()=>{flow.hidden=true;app.hidden=false;if(window.__royalOpenAdmin)await window.__royalOpenAdmin();else{app.hidden=true;flow.hidden=false;alert('Admin access is still checking. Please wait a moment and try again.')}};
 if(window.__royalCheckAdmin)window.__royalCheckAdmin().then(ok=>{const button=document.getElementById('adminHomeOpen');if(button)button.hidden=!ok}).catch(()=>{});
}
function ensureRoyalGameNav(){
 let nav=document.getElementById("royalGameNav");
 if(!nav){
  nav=document.createElement("nav");nav.id="royalGameNav";nav.setAttribute("aria-label","Royal Arena game navigation");
  nav.innerHTML='<button type="button" data-royal-game="snake" aria-label="Snake and Ladders"><span>🐍</span><small>SNAKE</small></button><button type="button" data-royal-game="chess" aria-label="Chess"><span>♟</span><small>CHESS</small></button><button type="button" data-royal-game="uno" aria-label="UNO"><span>🃏</span><small>UNO</small></button>';
  document.body.append(nav);
  nav.querySelectorAll("[data-royal-game]").forEach(b=>b.onclick=()=>{window.__royalCloseBoardGame?.();showModes(currentName,b.dataset.royalGame);});
 }
 nav.style.display="grid";
 nav.querySelectorAll("[data-royal-game]").forEach(b=>b.classList.toggle("active",b.dataset.royalGame===window.__royalSelectedGame));
}
function showModes(name,game="snake"){
 royalBackContext="modes";setRoyalBackVisible(true);currentName=name||currentName||"Player";
 document.getElementById("socialHub")?.classList.remove("open");app.hidden=true;flow.hidden=false;
 const selected=["snake","chess","uno"].includes(game)?game:"snake";window.__royalSelectedGame=selected;ensureRoyalGameNav();
 const details={
  snake:{title:"SNAKE & LADDERS",icon:"🐍",copy:"The original fully 3D tabletop. Rotate the board, create rooms or join friends.",actions:'<button type="button" class="intro-primary" data-mode="online">🌐 ONLINE MATCH</button><button type="button" class="intro-choice" data-mode="ai">🤖 PLAY WITH AI</button><button type="button" class="intro-choice" data-mode="local">👥 LOCAL PASS & PLAY</button>'},
  chess:{title:"ROYAL CHESS",icon:"♟",copy:"A raised 3D chessboard with rotatable camera, realistic pieces and complete legal chess rules.",actions:'<button type="button" class="intro-primary" data-boardgame="chess" data-playmode="local">▶ PLAY GAME · LOCAL</button><button type="button" class="intro-choice" data-boardgame="chess" data-playmode="ai">🤖 PLAY VS AI</button><button type="button" class="intro-choice" data-game-social="chess">🤝 CHALLENGE A FRIEND</button>'},
  uno:{title:"ROYAL UNO",icon:"🃏",copy:"A dedicated UNO table with red, blue, green and yellow cards, action cards and wild cards.",actions:'<button type="button" class="intro-primary" data-boardgame="uno" data-playmode="local">▶ PLAY GAME · LOCAL</button><button type="button" class="intro-choice" data-boardgame="uno" data-playmode="ai">🤖 PLAY VS AI</button><button type="button" class="intro-choice" data-game-social="uno">🤝 CHALLENGE A FRIEND</button>'}
 };
 const d=details[selected];
 panel.innerHTML='<div class="lobby-shell royal-game-lobby"><div class="lobby-top"><div><div class="intro-kicker">ROYAL ARENA · GAME LOBBY</div><div class="intro-brand">'+d.icon+' '+d.title+'</div><div class="lobby-edition">YOUR OWN GAME. YOUR OWN LOBBY.</div></div><div class="lobby-crown">'+d.icon+'</div></div><div class="lobby-welcome"><div class="lobby-eyebrow">WELCOME, '+safeText(currentName).toUpperCase()+'</div><h1>'+d.title+'</h1><p>'+d.copy+'</p></div><div class="royal-lobby-social-nav"><button type="button" data-lobby-social="profile">👤<b>PROFILE</b><small>Your player account</small></button><button type="button" data-lobby-social="friends">🤝<b>FRIENDS</b><small>Shared friend list</small></button><button type="button" data-lobby-social="challenge">⚔<b>CHALLENGE</b><small>Invite a friend to this game</small></button><button type="button" data-lobby-social="leaderboard">🏆<b>LEADERBOARD</b><small>Player standings</small></button></div><div class="royal-game-lobby-actions">'+d.actions+'</div><button class="intro-back" id="introBack">← BACK TO HOME LOBBY</button></div>';
 panel.querySelectorAll("[data-boardgame]").forEach(b=>b.onclick=()=>{if(window.__royalOpenBoardGame)window.__royalOpenBoardGame(b.dataset.boardgame,b.dataset.playmode);else alert("The game module is still loading. Please try again in a moment.");});
 panel.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>launch(b.dataset.mode,currentName));
 panel.querySelectorAll("[data-game-social]").forEach(b=>b.onclick=()=>{window.__royalOpenBoardGame?.(b.dataset.gameSocial,"online");});
 panel.querySelectorAll("[data-lobby-social]").forEach(b=>b.onclick=()=>{const action=b.dataset.lobbySocial;window.__royalChallengeMode=action==="challenge";window.__royalOpenSocialPage?.(action==="challenge"||action==="friends"?"friends":action,"modes",selected);});
 document.getElementById("introBack").onclick=()=>showHome(currentName);
}
function launch(mode,name){royalBackContext='modes';setRoyalBackVisible(true);document.querySelector('#shName').value=name;const save=document.querySelector('#shSaveName');if(save&&!save.disabled)save.click();flow.hidden=true;app.hidden=false;if(window.__royalInit3D)requestAnimationFrame(()=>{try{window.__royalInit3D()}catch(error){console.error('[Royal Arena] Board initialisation failed:',error);say('The 3D board could not load: '+(error?.message||error));}});const socialHub=document.getElementById('socialHub');socialHub.classList.remove('open');if(mode==='quick'||mode==='online'){window.__royalOpenSocialPage('match','modes');if(mode==='quick')setTimeout(()=>document.getElementById('shQuick').click(),450);return}const count=document.getElementById('playerCount'),bots=document.getElementById('botCount'),level=document.getElementById('botLevel');if(mode==='ai'){count.value='2';bots.value='1';level.value='smart'}else if(mode==='local'){count.value='2';bots.value='0'}else if(mode==='bots'){count.value='4';bots.value='3';level.value='smart'}else if(mode==='team'){window.__royalOpenSocialPage('match','modes');document.getElementById('shFormat').value='2v2';return}document.getElementById('overlay').hidden=false;document.getElementById('modal').innerHTML='<div class="hero-orbit"><span class="hero-bishop">♗</span><span class="hero-die">⚄</span><span class="orbit-star s1">✦</span><span class="orbit-star s2">✧</span></div><div class="sub">THE ULTIMATE BOARD GAME</div><h2>Set up your match</h2><div class="field"><label>PLAYERS</label><select id="playerCount"><option value="2">2 Freshers</option><option value="3">3 Freshers</option><option value="4">4 Freshers</option></select></div><div class="field"><label>COMPUTER OPPONENTS</label><select id="botCount"><option value="0">No bots</option><option value="1">1 bot</option><option value="2">2 bots</option><option value="3">3 bots</option></select></div><div class="field"><label>BOT DIFFICULTY</label><select id="botLevel"><option value="easy">Easy</option><option value="smart">Medium</option><option value="expert">Hard</option></select></div><button class="primary" id="startBtn">▶ START GAME</button><button id="backModes">Back to modes</button>';document.getElementById('playerCount').value=mode==='bots'?'4':'2';document.getElementById('botCount').value=mode==='bots'?'3':mode==='ai'?'1':'0';document.getElementById('botLevel').value='smart';document.getElementById('startBtn').onclick=()=>{try{window.__royalStartGame()}catch(e){console.error('[Royal Arena] Snake & Ladders start failed:',e);const message=e?.message||String(e);alert('Snake & Ladders could not start: '+message);}};document.getElementById('backModes').onclick=()=>{document.getElementById('overlay').hidden=true;app.hidden=true;flow.hidden=false;showModes(name)}}
const minimumLoadingTime=wait(7000);
window.addEventListener('load',()=>{minimumLoadingTime.then(()=>{if(authStateReady()){const userLabel=localStorage.getItem('royalPlayerName');showHome(userLabel||'Player');}else{showAuth('register');}});});
window.__royalReturnHome=()=>{app.hidden=true;flow.hidden=false;showHome(currentName||localStorage.getItem('royalPlayerName')||'Player')};
document.getElementById("royalBackButton").addEventListener("click",royalGoBack);
function authStateReady(){const status=document.getElementById('shAuthStatus')?.textContent||'';return status.includes('Permanent account active')||status.includes('Super Admin account signed in')}
})();;

