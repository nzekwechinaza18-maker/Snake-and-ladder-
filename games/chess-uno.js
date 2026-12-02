import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
const $=id=>document.getElementById(id), root=document.createElement("section");
root.id="royalBoardGame";root.hidden=true;root.setAttribute("aria-live","polite");document.body.appendChild(root);
const style=document.createElement("style");
style.textContent="#royalBoardGame{position:fixed;inset:0;z-index:10050;overflow:auto;background:radial-gradient(circle at 50% 0%,#34302a,#151515 55%,#090909);color:#f8f2e7;font-family:inherit;padding:clamp(12px,3vw,28px)}#royalBoardGame *{box-sizing:border-box}.rg-shell{max-width:1100px;margin:auto}.rg-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;gap:12px}.rg-brand{font-weight:1000;letter-spacing:.16em;color:#e8c77e;font-size:12px}.rg-btn{border:1px solid #a8894d;background:linear-gradient(145deg,#29251d,#111);color:#f8edcf;border-radius:12px;padding:10px 14px;font-weight:800;cursor:pointer}.rg-btn:disabled{opacity:.35}.rg-btn.primary{background:linear-gradient(145deg,#e9cc86,#98702e);color:#17120a}.rg-card{background:linear-gradient(145deg,#24211c,#111);border:1px solid #715c36;border-radius:20px;padding:clamp(14px,3vw,24px);box-shadow:0 14px 40px #0008}.rg-heading{font-size:clamp(25px,5vw,42px);margin:0 0 5px;font-weight:1000}.rg-sub{color:#c8bda8;margin:0 0 18px}.rg-chess-layout{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(220px,.75fr);gap:18px}.rg-board{display:grid;grid-template-columns:repeat(8,1fr);width:min(100%,640px);aspect-ratio:1;margin:auto;border:5px solid #9b7940;border-radius:10px;overflow:hidden}.rg-square{border:0;border-radius:0;display:grid;place-items:center;position:relative;min-width:0;aspect-ratio:1;font-size:clamp(23px,5.4vw,56px);cursor:pointer;color:#111}.rg-square.light{background:#e8d8b7}.rg-square.dark{background:#756047}.rg-square.selected{outline:4px solid #e6bd5d;outline-offset:-4px}.rg-square.target:after{content:'';width:22%;height:22%;border-radius:50%;background:#1d5e3c99;position:absolute}.rg-square.capture:after{width:78%;height:78%;background:transparent;border:4px solid #b12e2e99}.rg-piece.white{color:#fffdf4;text-shadow:0 2px 3px #292929}.rg-piece.black{color:#191512;text-shadow:0 1px 1px #e9d7ad}.rg-side{display:grid;gap:12px}.rg-status{font-weight:900;color:#f1d38d}.rg-history{max-height:230px;overflow:auto;color:#cfc5b5;font-size:13px;line-height:1.7}.rg-hand{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0}.rg-cardface{width:clamp(54px,10vw,76px);height:clamp(82px,15vw,112px);border:3px solid #fff6e8;border-radius:11px;color:white;font-size:24px;font-weight:1000;display:flex;align-items:center;justify-content:center;position:relative;box-shadow:0 5px 12px #0008;cursor:pointer}.rg-cardface:before{content:'';position:absolute;inset:7px 10px;border:2px solid #ffffffaa;border-radius:50%;transform:rotate(-25deg)}.rg-cardface span{z-index:1;text-shadow:0 2px 3px #0008}.rg-cardface.red{background:#d62f35}.rg-cardface.blue{background:#1674c9}.rg-cardface.green{background:#178d56}.rg-cardface.yellow{background:#e9bd22;color:#1b1710}.rg-cardface.wild{background:conic-gradient(#d62f35 0 25%,#1674c9 0 50%,#178d56 0 75%,#e9bd22 0)}.rg-cardback{background:linear-gradient(145deg,#27231d,#0b0b0b);border-color:#c7a15d}.rg-cardface:disabled{opacity:.45;cursor:not-allowed}.rg-uno-table{display:grid;gap:16px}.rg-opponents,.rg-uno-actions{display:flex;justify-content:center;gap:10px;flex-wrap:wrap}.rg-player{border:1px solid #6f5c3c;border-radius:14px;padding:10px 14px;background:#211e19;text-align:center;min-width:90px}.rg-player.active{border-color:#f0cc76;box-shadow:0 0 0 2px #c79a4a55}.rg-note{font-size:12px;color:#c9bda7;text-align:center}.rg-color{width:44px;height:44px;border:3px solid #fff;border-radius:50%;cursor:pointer}.rg-color.red{background:#d62f35}.rg-color.blue{background:#1674c9}.rg-color.green{background:#178d56}.rg-color.yellow{background:#e9bd22}@media(max-width:760px){.rg-chess-layout{grid-template-columns:1fr}.rg-side{grid-template-columns:1fr 1fr}.rg-side .rg-card:first-child{grid-column:1/-1}}";
document.head.appendChild(style);
const chess3dStyle=document.createElement("style");chess3dStyle.textContent="#royalBoardGame .rg-chess-layout>div:first-child{perspective:1100px;perspective-origin:50% 42%;padding:12px 8px 30px;overflow:visible}\n#royalBoardGame .rg-board{position:relative;overflow:visible;transform-style:preserve-3d;transform:rotateX(42deg) rotateZ(0deg);transition:transform .12s ease-out;box-shadow:0 28px 26px #000b,0 38px 0 -8px #4b351b,0 44px 0 -9px #17110b,inset 0 0 0 5px #e3c27c;touch-action:none;user-select:none;cursor:grab}\n#royalBoardGame .rg-board:before{content:\"\";position:absolute;z-index:-1;left:0;right:0;bottom:-28px;height:28px;background:linear-gradient(90deg,#493018,#b38a4b 45%,#3a2717);transform:rotateX(-90deg);transform-origin:top;box-shadow:0 10px 18px #0009}\n#royalBoardGame .rg-board:after{content:\"\";position:absolute;z-index:-1;top:0;bottom:0;right:-28px;width:28px;background:linear-gradient(180deg,#b58b4c,#493018);transform:rotateY(90deg);transform-origin:left}\n#royalBoardGame .rg-board.dragging{cursor:grabbing;transition:none}\n#royalBoardGame .rg-square{transform:translateZ(2px);box-shadow:inset 0 1px 2px #fff5,inset 0 -3px 5px #0004}\n#royalBoardGame .rg-piece{position:relative;display:grid;place-items:center;width:88%;height:88%;border-radius:42% 42% 30% 30%;transform:translateZ(15px);font-size:clamp(25px,5.8vw,60px);line-height:1;isolation:isolate;filter:drop-shadow(0 7px 3px #000b);text-shadow:0 1px 0 #fff9,0 2px 0 #b6a98f,0 4px 0 #786b55,0 6px 0 #40382d,0 8px 3px #000d;background:radial-gradient(ellipse at 32% 18%,#ffffffb8 0,#ffffff30 20%,transparent 42%);-webkit-text-stroke:.35px #554b3a}\n#royalBoardGame .rg-piece:before{content:\"\";position:absolute;z-index:-1;left:12%;right:12%;bottom:3%;height:17%;border-radius:50%;background:linear-gradient(180deg,#f8e9c7,#8e744a 48%,#302315);box-shadow:0 3px 0 #24190f,0 5px 5px #000b;transform:translateZ(-2px)}\n#royalBoardGame .rg-piece:after{content:\"\";position:absolute;z-index:-2;left:22%;right:22%;bottom:15%;height:45%;border-radius:48% 48% 25% 25%;background:linear-gradient(90deg,#51432f,#f8e7bf 28%,#b99c69 60%,#392a19);box-shadow:inset 2px 0 3px #fff8,inset -3px 0 4px #0008;transform:translateZ(-3px)}\n#royalBoardGame .rg-piece.white{color:#fff9e8}\n#royalBoardGame .rg-piece.black{color:#17130e;text-shadow:0 1px 0 #c8b58f,0 2px 0 #756448,0 4px 0 #3d3020,0 6px 0 #17110a,0 8px 3px #000d;-webkit-text-stroke:.4px #d1bd91}\n#royalBoardGame .rg-piece.black:before{background:linear-gradient(180deg,#d2b982,#55452c 48%,#100c08);box-shadow:0 3px 0 #090705,0 5px 5px #000c}\n#royalBoardGame .rg-piece.black:after{background:linear-gradient(90deg,#090806,#5c4a2d 28%,#b39a6b 55%,#100c08);box-shadow:inset 2px 0 3px #fff5,inset -3px 0 4px #000b}\n#royalBoardGame .rg-square.selected{box-shadow:inset 0 0 0 5px #f5d36f,0 0 18px #f5d36f88}\n#royalBoardGame .rg-board-hint{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin:10px auto;color:#d8c69f;font-size:11px;text-align:center}\n#royalBoardGame .rg-board-hint button{font-size:11px;padding:7px 10px}\n@media(max-width:760px){#royalBoardGame .rg-chess-layout>div:first-child{padding:5px 0 22px}#royalBoardGame .rg-board:before{height:18px;bottom:-18px}#royalBoardGame .rg-board:after{width:18px;right:-18px}}";document.head.appendChild(chess3dStyle);
const chessPerfStyle=document.createElement("style");
chessPerfStyle.textContent=`#royalBoardGame .rg-board{transition:none!important;will-change:auto;backface-visibility:hidden}
#royalBoardGame .rg-square{transform:translateZ(1px);box-shadow:inset 0 1px 1px #fff4,inset 0 -1px 2px #0003}
#royalBoardGame .rg-piece{width:82%;height:91%;border-radius:0;background:none;filter:none!important;-webkit-text-stroke:.25px #4a3a25;text-shadow:0 1px 0 #fff9,0 2px 0 #b9a783,0 3px 0 #756348,0 4px 2px #17100a;transform:translateZ(7px);font-size:clamp(28px,6vw,62px);line-height:1;display:grid;place-items:center}
#royalBoardGame .rg-piece:before{left:7%;right:7%;bottom:0;height:15%;border-radius:50%;background:linear-gradient(180deg,#fff0c8 0%,#b89a66 38%,#49351e 72%,#1b120a 100%);box-shadow:0 2px 0 #171009,0 3px 2px #0008;transform:none}
#royalBoardGame .rg-piece:after{left:28%;right:28%;bottom:11%;height:30%;border-radius:45% 45% 18% 18%;background:linear-gradient(90deg,#49351f 0%,#f8e7c1 27%,#b79a68 55%,#342414 100%);box-shadow:inset 1px 0 2px #fff8,inset -2px 0 2px #0007;transform:none}
#royalBoardGame .rg-piece.white{color:#fff8e6;text-shadow:0 1px 0 #fff,0 2px 0 #d6c6a5,0 4px 0 #88714d,0 6px 2px #21170c}
#royalBoardGame .rg-piece.black{color:#21190f;-webkit-text-stroke:.45px #d5bd8c;text-shadow:0 1px 0 #d9c69f,0 2px 0 #8e7650,0 4px 0 #40301b,0 6px 2px #080604}
#royalBoardGame .rg-piece.black:before{background:linear-gradient(180deg,#cbb27f,#75603e 45%,#171009)}
#royalBoardGame .rg-piece.black:after{background:linear-gradient(90deg,#100c07,#65502f 30%,#c0a574 55%,#100c07)}
#royalBoardGame .rg-piece.kind-p{font-size:clamp(30px,6.2vw,64px)}
#royalBoardGame .rg-piece.kind-k,#royalBoardGame .rg-piece.kind-q{font-size:clamp(31px,6.4vw,66px)}
#royalBoardGame .rg-board-hint{display:none!important}`;
document.head.appendChild(chessPerfStyle);
const chessModelStyle=document.createElement("style");chessModelStyle.textContent="#royalBoardGame .rg-piece-model{width:100%;height:100%;max-width:74px;max-height:82px;overflow:visible;display:block;filter:drop-shadow(0 5px 3px #000b);transform:translateZ(13px) rotateX(-42deg);transform-origin:50% 100%;pointer-events:none}#royalBoardGame .rg-piece{width:100%;height:100%;display:grid;place-items:center;transform:translateZ(8px);background:none!important;text-shadow:none!important;-webkit-text-stroke:0!important;filter:none!important}#royalBoardGame .rg-piece:before,#royalBoardGame .rg-piece:after{content:none!important}#royalBoardGame .rg-square{overflow:visible}";document.head.appendChild(chessModelStyle);

/* Royal Arena mobile-first product UI refresh */
const royalProductUI=document.createElement("style");
royalProductUI.textContent=`
#royalBoardGame{
  --ra-ink:#172b43;--ra-muted:#718198;--ra-blue:#258bd2;--ra-blue-deep:#176da9;
  --ra-line:#e3ebf3;--ra-surface:#fff;--ra-canvas:#f3f7fb;
  padding: max(12px,env(safe-area-inset-top)) 14px max(22px,env(safe-area-inset-bottom));
  overflow-x:hidden;overflow-y:auto;
  background:linear-gradient(180deg,#f8fbff 0%,#eef4fa 100%);
  color:var(--ra-ink);font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
}
#royalBoardGame .rg-shell{width:min(100%,920px);margin:0 auto;display:grid;gap:14px}
#royalBoardGame .rg-top{
  position:sticky;top:0;z-index:4;margin:0;padding:9px 11px;
  border:1px solid #e4edf6;border-radius:18px;background:#ffffffed;
  box-shadow:0 5px 18px #2946650c;backdrop-filter:blur(16px);
}
#royalBoardGame .rg-brand{color:#287eb9;font-size:10px;letter-spacing:.13em;font-weight:900}
#royalBoardGame .rg-btn{
  min-height:42px;border:1px solid #dce7f1;border-radius:13px;
  background:#fff;color:#31516e;padding:9px 14px;font-size:12px;font-weight:800;
  box-shadow:0 2px 5px #2449690b;
}
#royalBoardGame .rg-btn.primary{
  color:#fff;background:linear-gradient(135deg,#36a5e8,#1979bd);
  border:0;box-shadow:0 5px 12px #238bd22b;
}
#royalBoardGame .rg-shell>.rg-card{
  padding:0;background:transparent;border:0;border-radius:0;box-shadow:none;overflow:visible;
}
#royalBoardGame .rg-heading{margin:2px 2px 4px;color:#173653;font-size:clamp(24px,6vw,32px);letter-spacing:-.045em;line-height:1.1}
#royalBoardGame .rg-sub{margin:0 2px 14px;color:#7a8da2;font-size:12px;line-height:1.5}
#royalBoardGame .rg-chess-layout{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
#royalBoardGame .rg-chess-layout>div:first-child{
  min-width:0;padding:clamp(10px,2.5vw,18px);border:1px solid var(--ra-line);
  border-radius:22px;background:linear-gradient(180deg,#fff,#fafdff);
  box-shadow:0 10px 28px #2449690d;perspective:none;overflow:hidden;
}
#royalBoardGame .rg-board{
  width:min(100%,540px);margin:0 auto;aspect-ratio:1;transform:none!important;
  transform-style:flat;overflow:hidden;border:5px solid #fff;border-radius:13px;
  background:#d9eaf7;box-shadow:0 8px 22px #315c7b22,0 0 0 1px #dce8f2;
  touch-action:manipulation;cursor:pointer;
}
#royalBoardGame .rg-board:before,#royalBoardGame .rg-board:after{display:none!important}
#royalBoardGame .rg-square{
  transform:none!important;aspect-ratio:1;min-width:0;border:0;border-radius:0;
  box-shadow:none!important;
}
#royalBoardGame .rg-square.light{background:#edf5fc}
#royalBoardGame .rg-square.dark{background:#a9d4f1}
#royalBoardGame .rg-square.selected{outline:3px solid #238bd2;outline-offset:-3px;background:#c7e7ff}
#royalBoardGame .rg-square.target:after{background:#218a68aa}
#royalBoardGame .rg-square.capture:after{border-color:#df6670}
#royalBoardGame .rg-piece-model{max-width:78%;max-height:82%;transform:none;filter:drop-shadow(0 3px 2px #1d34432b)}
#royalBoardGame .rg-chess-layout>.rg-side,
#royalBoardGame .rg-side{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
#royalBoardGame .rg-side>.rg-card{
  min-width:0;padding:14px;border:1px solid var(--ra-line);border-radius:18px;
  background:#fff;color:var(--ra-ink);box-shadow:0 5px 18px #2449690a;
}
#royalBoardGame .rg-side>.rg-card:first-child{grid-column:1/-1}
#royalBoardGame .rg-side b{color:#254766;font-size:13px}
#royalBoardGame .rg-status{color:#147bb9;font-size:15px;line-height:1.35}
#royalBoardGame .rg-note{color:#7b8da1;font-size:11px;line-height:1.5}
#royalBoardGame .rg-history{max-height:180px;color:#536a80;font-size:12px;line-height:1.8}
#royalBoardGame .rg-uno-actions{gap:8px}
#royalBoardGame .rg-player{border:1px solid var(--ra-line);border-radius:15px;background:#fff;color:#28445f}
#royalBoardGame .rg-player.active{border-color:#55a9df;background:#eff8ff;box-shadow:0 0 0 3px #4da5dc1c}
#royalBoardGame .rg-uno-table>.rg-card{background:#fff;border:1px solid var(--ra-line);border-radius:20px;color:var(--ra-ink);box-shadow:0 8px 24px #2449690d}
#royalBoardGame input,#royalBoardGame select{max-width:100%;font:inherit}
#royalBoardGame input{
  min-height:44px;border:1px solid #dce7f1!important;border-radius:12px!important;
  background:#f8fbfe!important;color:#203b55!important;padding:11px 13px!important;
}
#royalBoardGame .rg-cardface{box-shadow:0 5px 12px #1c38502b}
@media(max-width:520px){
  #royalBoardGame{padding-left:10px;padding-right:10px}
  #royalBoardGame .rg-shell{gap:11px}
  #royalBoardGame .rg-top{border-radius:15px;padding:8px}
  #royalBoardGame .rg-brand{font-size:9px;letter-spacing:.09em}
  #royalBoardGame .rg-btn{min-height:40px;padding:8px 11px}
  #royalBoardGame .rg-chess-layout>div:first-child{padding:8px;border-radius:18px}
  #royalBoardGame .rg-board{width:100%;border-width:4px;border-radius:10px}
  #royalBoardGame .rg-side{gap:8px}
  #royalBoardGame .rg-side>.rg-card{padding:11px;border-radius:15px}
  #royalBoardGame .rg-side>.rg-card:first-child{padding:13px}
  #royalBoardGame .rg-side>.rg-card:last-child{grid-column:1/-1}
}
@media(min-width:760px){
  #royalBoardGame .rg-chess-layout{grid-template-columns:minmax(0,1.2fr) minmax(250px,.8fr);align-items:start}
  #royalBoardGame .rg-chess-layout>div:first-child{position:sticky;top:76px}
  #royalBoardGame .rg-side{grid-template-columns:1fr}
  #royalBoardGame .rg-side>.rg-card:first-child{grid-column:auto}
}
`;
document.head.appendChild(royalProductUI);

let activeGame=null,chess=null,chessMode="local",selected=null,legalTargets=[],chessBotTimer=null,uno=null,unoBotTimer=null,onlineSession=false,onlineRoomId=null,onlineBusy=false;
let chessRotation={x:42,z:0},chessDrag=null,chessWasDragged=false;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function shell(title,sub,body){root.dataset.screen=title;root.innerHTML='<div class="rg-shell"><div class="rg-top"><div class="rg-brand">♛ ROYAL ARENA · TABLETOP</div><button class="rg-btn" id="rgExit">← Back to games</button></div><div class="rg-card"><h1 class="rg-heading">'+title+'</h1><p class="rg-sub">'+sub+'</p>'+body+'</div></div>';$("rgExit").onclick=closeGame;}
function closeGame(){clearTimeout(chessBotTimer);clearTimeout(unoBotTimer);root.hidden=true;activeGame=null;onlineSession=false;onlineRoomId=null;onlineBusy=false;window.__royalBoardGameActive=false;window.__royalSetBackContext?.("modes");}
window.__royalCloseBoardGame=closeGame;
function showOnlineLobby(game){onlineSession=false;onlineRoomId=null;window.__royalBoardGameActive=false;shell(game==="chess"?"ROYAL CHESS ONLINE":"ROYAL UNO ONLINE","Challenge an accepted friend using their shared Royal Arena friend code.",'<div class="rg-side"><div class="rg-card"><b>Challenge a friend</b><p class="rg-note">Enter their 8-character friend code. They will receive an invitation in your shared Friends area.</p><input id="rgFriendCode" maxlength="8" placeholder="FRIEND CODE" style="width:100%;padding:13px;border-radius:10px;background:#15120e;color:#fff;border:1px solid #9b7940;text-transform:uppercase;letter-spacing:.14em;margin:8px 0"><button class="rg-btn primary" id="rgSendChallenge">Send '+game.toUpperCase()+' challenge</button><p class="rg-note" id="rgOnlineStatus">Waiting for a friend invitation to be sent.</p></div><div class="rg-card"><b>How online play works</b><p class="rg-note">Your friend accepts the invitation. The server then starts the match and synchronises each legal move in real time.</p></div></div>');$("rgSendChallenge").onclick=async()=>{const button=$("rgSendChallenge"),status=$("rgOnlineStatus");button.disabled=true;status.textContent="Sending invitation…";try{const result=await window.__royalBoardGameChallengeByCode?.(game,$("rgFriendCode").value);if(!result)throw new Error("Multiplayer connection is still loading.");status.textContent="Challenge sent to "+result.name+". Waiting for them to accept…";$("rgFriendCode").value="";}catch(e){status.textContent=e.message;button.disabled=false;}};}
function showGame(game,mode){activeGame=game;root.hidden=false;if(mode==="online"){showOnlineLobby(game);return;}onlineSession=false;onlineRoomId=null;window.__royalBoardGameActive=false;if(game==="chess")startChess(mode);else startUno(mode);}
window.__royalOpenBoardGame=showGame;
async function submitOnlineAction(action){if(!onlineSession||!onlineRoomId||onlineBusy)throw new Error("Online game is not ready for an action.");onlineBusy=true;try{const result=await window.__royalBoardGameAction?.(onlineRoomId,{...action,actionId:"bg_"+Date.now()+"_"+Math.random().toString(36).slice(2,10)});if(!result?.state)throw new Error("The server did not return the updated game.");applyOnlineSnapshot(result.state,result.hand||[]);return result;}finally{onlineBusy=false;}}
function applyOnlineSnapshot(state,hand=[]){if(!state||!activeGame)return;if(activeGame==="chess"){if(!chess)chess=new Chess();chess.load(state.fen);selected=null;legalTargets=[];renderChess();}else{const me=window.__royalOnlineUid,meIndex=(state.players||[]).findIndex(p=>p.uid===me);uno={players:(state.players||[]).map((p,i)=>({name:p.name,bot:false,hand:i===meIndex?hand:Array.from({length:state.handCounts?.[i]||0},()=>({color:"back",value:"back"}))})),deck:Array.from({length:state.deckCount||0},()=>({color:"back",value:"back"})),discard:state.topCard?[state.topCard]:[],current:state.current,direction:state.direction,color:state.color,drawn:!!state.drawn,drawnCard:state.drawnCard,finished:!!state.finished,winner:state.players?.findIndex(p=>p.uid===state.winnerUid),mode:"online",penalty:0,unoPending:state.unoPending,meIndex,onlineState:state};renderUno();}if(state.finished)window.__royalRecordBoardGame?.(onlineRoomId,activeGame,state);}
window.__royalBoardGameSetOnline=(game,roomId,result)=>{activeGame=game;root.hidden=false;onlineSession=true;onlineRoomId=roomId;window.__royalBoardGameActive=true;if(game==="chess"){chessMode="online";chess=new Chess();}else{uno=null;}applyOnlineSnapshot(result.state,result.hand||[]);};
window.__royalBoardGameReceiveState=(state,hand)=>{if(onlineSession)applyOnlineSnapshot(state,hand||[]);};
function startChess(mode){chessMode=mode;chess=new Chess();selected=null;legalTargets=[];renderChess();}
function pieceSvg(piece,square){
 if(!piece)return "";
 const light=piece.color==="w",uid="piece-"+square,metal=light?"#fff5d9":"#1c1a17",edge=light?"#8d7040":"#c9ad78",shadow=light?"#6d5430":"#080706";
 const tops={p:'<circle cx="50" cy="28" r="13"/>',r:'<path d="M29 17h10V8h9v9h5V8h9v9h9v15H29z"/>',n:'<path d="M30 43c1-14 7-23 20-29l8-7 2 12 13 8-5 9 8 10-8 7H36z"/>',b:'<path d="M50 7c-17 12-19 28-7 39h14C69 35 67 19 50 7z"/><path d="M43 23l14 13" fill="none" stroke="EDGE" stroke-width="3"/>',q:'<path d="M27 30l-5-17 16 10 12-17 12 17 16-10-5 17-5 20H32z"/><circle cx="22" cy="12" r="5"/><circle cx="50" cy="6" r="5"/><circle cx="78" cy="12" r="5"/>',k:'<path d="M45 5h10v13h13v9H55v13h-10V27H32v-9h13z"/>'};
 const body=piece.type==="p"?'M38 53c0-7 5-12 12-12s12 5 12 12l8 34H30z':piece.type==="r"?'M31 39h38l-4 47H35z':piece.type==="n"?'M35 48c5-12 18-17 30-9l7 15-9 31H34z':piece.type==="b"?'M39 43h22l12 44H27z':piece.type==="q"?'M33 48h34l9 39H24z':'M40 40h20l9 47H31z';
 const top=tops[piece.type].replaceAll("EDGE",edge).replaceAll("/>"," fill=\"url(#"+uid+"-m)\" stroke=\""+shadow+"\" stroke-width=\"2\"/>");
 return '<svg class="rg-piece-model" viewBox="0 0 100 112" aria-label="'+(light?"White ":"Black ")+({p:"pawn",r:"rook",n:"knight",b:"bishop",q:"queen",k:"king"}[piece.type])+'" role="img"><defs><linearGradient id="'+uid+'-m" x1="0" x2="1"><stop stop-color="'+shadow+'"/><stop offset=".24" stop-color="'+metal+'"/><stop offset=".52" stop-color="'+edge+'"/><stop offset=".78" stop-color="'+metal+'"/><stop offset="1" stop-color="'+shadow+'"/></linearGradient><linearGradient id="'+uid+'-b" x1="0" x2="0" y1="0" y2="1"><stop stop-color="'+metal+'"/><stop offset=".55" stop-color="'+edge+'"/><stop offset="1" stop-color="'+shadow+'"/></linearGradient></defs><ellipse cx="50" cy="103" rx="30" ry="5" fill="#0009"/><path d="M22 91Q50 82 78 91l-4 11H26z" fill="url(#'+uid+'-b)" stroke="'+shadow+'" stroke-width="2"/><path d="M30 88Q50 82 70 88l-3 5H33z" fill="url(#'+uid+'-m)"/><path d="'+body+'" fill="url(#'+uid+'-m)" stroke="'+shadow+'" stroke-width="2.2" stroke-linejoin="round"/>'+top+'<path d="M38 51Q31 68 38 83" fill="none" stroke="'+metal+'" stroke-width="2" opacity=".65"/></svg>';
}
function renderChess(){
 if(!chess)return;const files="abcdefgh",board=chess.board(),over=chess.isGameOver();
 const squares=board.map((row,r)=>row.map((piece,c)=>{const sq=files[c]+(8-r),target=legalTargets.find(m=>m.to===sq);return '<button type="button" class="rg-square '+((r+c)%2?"dark":"light")+(selected===sq?" selected":"")+(target?(target.captured?" capture":" target"):"")+'" data-square="'+sq+'" aria-label="'+sq+(piece?", "+piece.color+" "+piece.type:" empty")+'"><span class="rg-piece kind-'+(piece?.type||"empty")+' '+(piece?.color==="w"?"white":"black")+'">'+pieceSvg(piece,sq)+'</span></button>'}).join("")).join("");
 const turn=chess.turn()==="w"?"White":"Black";let status=over?(chess.isCheckmate()?turn+" is checkmated. "+(turn==="White"?"Black":"White")+" wins.":chess.isStalemate()?"Draw by stalemate.":chess.isThreefoldRepetition()?"Draw by threefold repetition.":chess.isInsufficientMaterial()?"Draw: insufficient material.":"Game drawn."):turn+" to move"+(chess.isCheck()?" · CHECK!":"");
 const history=chess.history();
 if(root.dataset.screen!=="ROYAL CHESS"){shell("ROYAL CHESS","Dedicated 8×8 chessboard · legal moves · castling · en passant · promotion",'<div class="rg-chess-layout"><div><div class="rg-board" id="rgChessBoard">'+squares+'</div><p class="rg-note">White moves first. Select a piece, then a highlighted legal square.</p></div><div class="rg-side"><div class="rg-card"><div class="rg-status">'+status+'</div><p class="rg-note">'+(chessMode==="ai"?"You are White. Computer plays Black.":chessMode==="online"?"Online match · server-validated moves.":"Local pass & play · two players on this device.")+'</p><div class="rg-uno-actions"><button class="rg-btn" id="rgChessNew" ${chessMode==="online"?"disabled":""}>New game</button><button class="rg-btn" id="rgChessUndo" ${chessMode==="online"?"disabled":""}>Undo</button></div></div><div class="rg-card"><b>Move history</b><div class="rg-history">'+(history.map((m,i)=>(i%2===0?Math.floor(i/2)+1+". ":"")+esc(m)).join(" ")||"No moves yet.")+'</div></div><div class="rg-card"><b>Game rules</b><p class="rg-note">Win by checkmate. Your king cannot be left in check. Draws include stalemate, threefold repetition and insufficient material.</p></div></div></div>');}
 else{
  $("rgChessBoard").innerHTML=squares;
  const statusEl=root.querySelector(".rg-status");if(statusEl)statusEl.textContent=status;
  const historyEl=root.querySelector(".rg-history");if(historyEl)historyEl.textContent=history.map((m,i)=>(i%2===0?Math.floor(i/2)+1+". ":"")+m).join(" ")||"No moves yet.";
 }
 const boardEl=$("rgChessBoard");
 boardEl.style.transform="rotateX("+chessRotation.x+"deg) rotateZ("+chessRotation.z+"deg)";
 // Fixed viewing angle keeps the raised chessboard smooth on mobile devices.
 // Static raised board: disabling continuous pointer-driven 3D transforms avoids mobile GPU churn.
 boardEl.querySelectorAll("[data-square]").forEach(b=>b.onclick=()=>{if(chessWasDragged){chessWasDragged=false;return;}chessClick(b.dataset.square);});
 $("rgChessNew").onclick=()=>startChess(chessMode);
 $("rgChessUndo").onclick=()=>{if(chess.history().length){chess.undo();if(chessMode==="ai"&&chess.history().length)chess.undo();selected=null;legalTargets=[];renderChess();}};
}
function chessClick(square){
 if(chess.isGameOver()||(chessMode==="ai"&&chess.turn()==="b"))return;if(onlineSession){const players=window.__arenaRoomPlayers||{},ordered=Object.entries(players).sort((a,b)=>(a[1].joinedAt||0)-(b[1].joinedAt||0)),myIndex=ordered.findIndex(x=>x[0]===window.__royalOnlineUid);if((chess.turn()==="w"?0:1)!==myIndex)return;}const piece=chess.get(square);
 if(!selected){if(piece&&piece.color===chess.turn()){selected=square;legalTargets=chess.moves({square,verbose:true});renderChess();}return;}
 if(selected===square){selected=null;legalTargets=[];renderChess();return;}
 const move=legalTargets.find(m=>m.to===square);
 if(move){let promotion="q";if(move.flags.includes("p")){const answer=(prompt("Promote to q (queen), r (rook), b (bishop), or n (knight)","q")||"q").toLowerCase();promotion=["q","r","b","n"].includes(answer)?answer:"q";}if(onlineSession){submitOnlineAction({kind:"move",from:selected,to:square,promotion}).catch(e=>{const el=root.querySelector(".rg-status");if(el)el.textContent=e.message;});return;}try{chess.move({from:selected,to:square,promotion});selected=null;legalTargets=[];renderChess();if(chessMode==="ai"&&!chess.isGameOver()&&chess.turn()==="b")chessBotTimer=setTimeout(chessBotMove,500);}catch(e){selected=null;legalTargets=[];renderChess();}}
 else if(piece&&piece.color===chess.turn()){selected=square;legalTargets=chess.moves({square,verbose:true});renderChess();}else{selected=null;legalTargets=[];renderChess();}
}
function chessBotMove(){if(!chess||chess.isGameOver()||chess.turn()!=="b")return;const moves=chess.moves({verbose:true});if(!moves.length)return;moves.sort((a,b)=>(b.captured?1:0)-(a.captured?1:0)+(b.san.includes("+")?.4:0)-(a.san.includes("+")?.4:0));const pool=moves.slice(0,Math.min(5,moves.length)),m=pool[Math.floor(Math.random()*pool.length)];chess.move({from:m.from,to:m.to,promotion:"q"});renderChess();}
const colors=["red","blue","green","yellow"],symbols={skip:"⊘",reverse:"↶",draw2:"+2",wild:"W",wild4:"+4"};
function makeDeck(){const d=[];for(const color of colors){d.push({color,value:"0"});for(let n=1;n<=9;n++){d.push({color,value:String(n)},{color,value:String(n)});}for(const v of ["skip","reverse","draw2"])for(let i=0;i<2;i++)d.push({color,value:v});}for(let i=0;i<4;i++)d.push({color:"wild",value:"wild"},{color:"wild",value:"wild4"});return d;}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function startUno(mode){clearTimeout(unoBotTimer);const n=mode==="ai"?4:2,d=shuffle(makeDeck()),players=Array.from({length:n},(_,i)=>({name:i===0?(localStorage.getItem("royalPlayerName")||"You"):(mode==="ai"?"Bot "+i:"Player "+(i+1)),hand:[],bot:mode==="ai"&&i>0}));for(let k=0;k<7;k++)for(const p of players)p.hand.push(d.pop());let first=d.pop();while(first.value==="wild"||first.value==="wild4"){d.unshift(first);first=d.pop();}uno={players,deck:d,discard:[first],current:0,direction:1,color:first.color,drawn:false,drawnCard:null,finished:false,mode,penalty:0,unoPending:null};if(first.value==="draw2"){uno.penalty=2;uno.current=1;}else if(first.value==="skip")uno.current=1;else if(first.value==="reverse"){uno.direction=-1;if(n===2)uno.current=1;}renderUno();scheduleUnoBot();}
function topCard(){return uno.discard[uno.discard.length-1];}
function canPlay(card,hand){const top=topCard();if(card.value==="wild4"&&hand&&hand.some(c=>c.color===uno.color))return false;return card.color==="wild"||card.color===uno.color||card.value===top.value;}
function label(card){return symbols[card.value]||card.value;}
function cardHtml(card,i,disabled){return '<button class="rg-cardface '+(card.color==="wild"?"wild":card.color)+'" data-card="'+i+'" '+(disabled?"disabled":"")+'><span>'+label(card)+'</span></button>';}
function renderUno(){
 if(!uno)return;
 const current=uno.players[uno.current],top=topCard(),my=onlineSession?uno.players[uno.meIndex]:current,isMyTurn=!onlineSession||uno.current===uno.meIndex;
 const opponents=uno.players.map((p,i)=>i===(onlineSession?uno.meIndex:uno.current)?"":'<div class="rg-player '+(i===uno.current?"active":"")+'"><b>'+esc(p.name)+'</b><div>'+p.hand.length+' cards</div></div>').join("");
 const status=uno.finished?esc(uno.players[uno.winner]?.name||"A player")+" wins this round!":current.bot?esc(current.name)+" is thinking…":(esc(current.name)+" · "+(isMyTurn?"Your turn. ":"Waiting for "+current.name+". ")+(uno.penalty?"Draw "+uno.penalty+" cards; turn is skipped.":"Match colour, number or symbol."));
 const catchPending=uno.unoPending!==null&&uno.unoPending!==undefined;
 shell("ROYAL UNO","Classic 108-card UNO · 2–4 players · colour, number and action matching",
 '<div class="rg-uno-table"><div class="rg-opponents">'+opponents+'</div><div class="rg-card" style="text-align:center"><div class="rg-status">'+status+'</div><div style="display:flex;justify-content:center;align-items:center;gap:24px;margin:16px 0"><div><div class="rg-note">DRAW PILE</div><button class="rg-cardface rg-cardback" id="rgDraw"><span>UNO</span></button><small>'+uno.deck.length+' left</small></div><div><div class="rg-note">DISCARD · '+uno.color.toUpperCase()+'</div><div class="rg-cardface '+(top.color==="wild"?"wild":top.color)+'" style="cursor:default"><span>'+label(top)+'</span></div></div></div><div class="rg-uno-actions"><button class="rg-btn primary" id="rgDrawAction" '+(uno.finished||!isMyTurn||current.bot||uno.drawn?"disabled":"")+'>Draw card</button><button class="rg-btn" id="rgPass" '+(uno.finished||!isMyTurn||current.bot||!uno.drawn?"disabled":"")+'>End turn</button><button class="rg-btn" id="rgUnoCall" '+(onlineSession||!catchPending?"disabled":"")+'>Call UNO for previous player</button><button class="rg-btn" id="rgCatch" '+(onlineSession||!catchPending||uno.unoPending===uno.current||current.bot?"disabled":"")+'>Catch missed UNO (+2)</button><button class="rg-btn" id="rgUnoNew" '+(onlineSession?"disabled":"")+'>New round</button></div></div><div class="rg-card"><b>'+esc(my.name)+' · Your hand ('+my.hand.length+')</b><div class="rg-hand">'+my.hand.map((c,i)=>cardHtml(c,i,uno.finished||!isMyTurn||current.bot||!canPlay(c,my.hand)||uno.penalty>0||(uno.drawn&&uno.drawnCard!==c))).join("")+'</div><p class="rg-note">'+(uno.drawn?"You drew a card. You may play that drawn card if legal, or end your turn.":"Tap a playable card. If no legal card is available, draw one.")+'</p></div></div>');
 $("rgDraw").onclick=unoDraw;$("rgDrawAction").onclick=unoDraw;$("rgPass").onclick=endUnoTurn;
 $("rgUnoCall").onclick=()=>{uno.unoPending=null;renderUno();};
 $("rgCatch").onclick=()=>{if(catchPending){drawCards(uno.players[uno.unoPending],2);uno.unoPending=null;renderUno();}};
 $("rgUnoNew").onclick=()=>startUno(uno.mode);
 root.querySelectorAll("[data-card]").forEach(btn=>btn.onclick=()=>playUnoCard(Number(btn.dataset.card)));
}
function drawCards(player,n){const out=[];for(let i=0;i<n;i++){if(!uno.deck.length){const top=uno.discard.pop();uno.deck=shuffle(uno.discard);uno.discard=[top];}if(uno.deck.length){const c=uno.deck.pop();player.hand.push(c);out.push(c);}}return out;}
function unoDraw(){if(!uno||uno.finished||uno.players[uno.current].bot||uno.drawn||(onlineSession&&uno.current!==uno.meIndex))return;if(onlineSession){submitOnlineAction({kind:"draw"}).catch(e=>{const el=root.querySelector(".rg-status");if(el)el.textContent=e.message;});return;}const p=uno.players[uno.current];if(uno.unoPending!==null&&uno.unoPending!==uno.current)uno.unoPending=null;if(uno.penalty){drawCards(p,uno.penalty);uno.penalty=0;uno.drawn=false;uno.drawnCard=null;advanceUno();renderUno();scheduleUnoBot();return;}const c=drawCards(p,1)[0];uno.drawn=true;uno.drawnCard=c;if(c&&canPlay(c,p.hand)){renderUno();}else{advanceUno();uno.drawn=false;renderUno();scheduleUnoBot();}}
function playUnoCard(i){if(!uno||uno.finished||uno.players[uno.current].bot||uno.penalty||(onlineSession&&uno.current!==uno.meIndex))return;const p=onlineSession?uno.players[uno.meIndex]:uno.players[uno.current],c=p.hand[i];if(onlineSession){let color;if(c?.color==="wild"){color=(prompt("Choose a colour: red, blue, green or yellow","red")||"").toLowerCase();if(!colors.includes(color))return;}submitOnlineAction({kind:"play",cardIndex:i,color}).catch(e=>{const el=root.querySelector(".rg-status");if(el)el.textContent=e.message;});return;}if(uno.unoPending!==null&&uno.unoPending!==uno.current)uno.unoPending=null;if(!c||!canPlay(c,p.hand)||(uno.drawn&&uno.drawnCard!==c))return;applyCard(p,i);}
function applyCard(player,i){const c=player.hand.splice(i,1)[0];uno.discard.push(c);uno.drawn=false;uno.drawnCard=null;if(player.hand.length===1)uno.unoPending=player.bot?null:uno.players.indexOf(player);if(player.hand.length===0){uno.finished=true;uno.winner=uno.players.indexOf(player);renderUno();return;}if(c.color!=="wild")uno.color=c.color;if(c.value==="wild"||c.value==="wild4"){chooseColor(player,c);return;}if(c.value==="draw2"){uno.penalty+=2;advanceUno();}else if(c.value==="skip"){advanceUno();advanceUno();}else if(c.value==="reverse"){uno.direction*=-1;if(uno.players.length===2)advanceUno();advanceUno();}else advanceUno();uno.drawn=false;renderUno();scheduleUnoBot();}
function chooseColor(player,c){if(player.bot){uno.color=colors[Math.floor(Math.random()*4)];resolveWild(c);return;}const box=document.createElement("div");box.className="rg-card";box.style.cssText="position:fixed;z-index:10060;left:50%;top:50%;transform:translate(-50%,-50%);width:min(330px,90vw);text-align:center";box.innerHTML='<b>Choose the next colour</b><div class="rg-uno-actions" style="margin-top:14px">'+colors.map(x=>'<button class="rg-color '+x+'" data-color="'+x+'" aria-label="'+x+'"></button>').join("")+'</div>';root.appendChild(box);box.querySelectorAll("[data-color]").forEach(b=>b.onclick=()=>{uno.color=b.dataset.color;box.remove();resolveWild(c);});}
function resolveWild(c){if(c.value==="wild4"){uno.penalty+=4;advanceUno();}else advanceUno();uno.drawn=false;renderUno();scheduleUnoBot();}
function advanceUno(){uno.current=(uno.current+uno.direction+uno.players.length)%uno.players.length;}
function endUnoTurn(){if(!uno||uno.players[uno.current].bot||!uno.drawn||(onlineSession&&uno.current!==uno.meIndex))return;if(onlineSession){submitOnlineAction({kind:"pass"}).catch(e=>{const el=root.querySelector(".rg-status");if(el)el.textContent=e.message;});return;}uno.drawn=false;uno.drawnCard=null;advanceUno();renderUno();scheduleUnoBot();}
function scheduleUnoBot(){clearTimeout(unoBotTimer);if(!uno||uno.finished||!uno.players[uno.current].bot)return;unoBotTimer=setTimeout(()=>{if(!uno||uno.finished)return;const p=uno.players[uno.current];if(uno.unoPending!==null&&uno.unoPending!==uno.current)uno.unoPending=null;if(uno.penalty){drawCards(p,uno.penalty);uno.penalty=0;advanceUno();renderUno();scheduleUnoBot();return;}const candidates=p.hand.map((c,i)=>({c,i})).filter(x=>canPlay(x.c,p.hand));if(candidates.length){candidates.sort((a,b)=>(a.c.value==="wild4"?1:0)-(b.c.value==="wild4"?1:0));applyCard(p,candidates[0].i);}else{const drawn=drawCards(p,1)[0];if(drawn&&canPlay(drawn,p.hand)){applyCard(p,p.hand.indexOf(drawn));}else{advanceUno();renderUno();scheduleUnoBot();}}},700);}

/* Android WebView stability fix:
   Keep the chessboard in a single, flat compositing layer. The previous
   perspective/rotateX/preserve-3d stack intermittently lost its painted
   contents on mobile GPUs while the surrounding page remained visible. */
const chessWebViewStabilityStyle=document.createElement("style");
chessWebViewStabilityStyle.id="royal-chess-webview-stability";
chessWebViewStabilityStyle.textContent=`
#royalBoardGame .rg-chess-layout>div:first-child{
  perspective:none!important;
  perspective-origin:initial!important;
  transform:none!important;
  overflow:visible!important;
  padding:8px 4px 18px!important;
}
#royalBoardGame .rg-board{
  position:relative!important;
  display:grid!important;
  grid-template-columns:repeat(8,minmax(0,1fr))!important;
  width:min(100%,640px)!important;
  aspect-ratio:1!important;
  height:auto!important;
  overflow:hidden!important;
  transform:none!important;
  transform-style:flat!important;
  perspective:none!important;
  backface-visibility:visible!important;
  will-change:auto!important;
  contain:layout paint style!important;
  isolation:isolate!important;
  border:5px solid #ffd36b!important;
  border-radius:12px!important;
  background:#a9dafa!important;
  box-shadow:0 8px 0 #9b633a,0 15px 26px #152d4933,inset 0 0 0 2px #fff8!important;
  transition:none!important;
  touch-action:manipulation!important;
}
#royalBoardGame .rg-board:before,
#royalBoardGame .rg-board:after{content:none!important;display:none!important}
#royalBoardGame .rg-square{
  display:grid!important;
  position:relative!important;
  min-width:0!important;
  min-height:0!important;
  aspect-ratio:1!important;
  overflow:hidden!important;
  transform:none!important;
  transform-style:flat!important;
  backface-visibility:visible!important;
  opacity:1!important;
  visibility:visible!important;
  filter:none!important;
  box-shadow:inset 0 1px 2px #fff7,inset 0 -2px 3px #0002!important;
}
#royalBoardGame .rg-square.light{background:#f7fcff!important}
#royalBoardGame .rg-square.dark{background:#a9dafa!important}
#royalBoardGame .rg-piece{
  position:relative!important;
  display:grid!important;
  place-items:center!important;
  width:100%!important;
  height:100%!important;
  min-width:0!important;
  min-height:0!important;
  transform:none!important;
  transform-style:flat!important;
  backface-visibility:visible!important;
  opacity:1!important;
  visibility:visible!important;
  filter:none!important;
  background:none!important;
  pointer-events:none!important;
}
#royalBoardGame .rg-piece-model{
  display:block!important;
  width:88%!important;
  height:88%!important;
  max-width:74px!important;
  max-height:82px!important;
  overflow:visible!important;
  transform:none!important;
  transform-style:flat!important;
  backface-visibility:visible!important;
  filter:none!important;
  opacity:1!important;
  visibility:visible!important;
}
#royalBoardGame .rg-square.selected{
  outline:4px solid #ffb7d8!important;
  outline-offset:-4px!important;
}
@media(max-width:760px){
  #royalBoardGame .rg-chess-layout>div:first-child{padding:4px 0 14px!important}
  #royalBoardGame .rg-board{width:min(100%,560px)!important;border-width:3px!important}
}
`;
document.head.appendChild(chessWebViewStabilityStyle);
