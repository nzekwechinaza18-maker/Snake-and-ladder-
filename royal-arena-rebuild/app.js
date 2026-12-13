import {SNAKES,LADDERS,POWERUPS,createSnakeGame,rollSnake,createUnoGame,playUno,drawUno,passUno,callUno,catchUno,challengeWildFour,canPlayUno,createChessGame,chessLegalMoves,moveChess,chessPieceSymbol,chooseChessMove} from "./engines.js";
import {setMusicEnabled,playSfx} from "./audio.js";

// Cache the app shell and static assets for faster repeat launches and offline loading.
// Live multiplayer, account and Firebase data remain network-only.
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(error => {
      console.warn("Royal Arena offline cache could not be registered:", error);
    });
  }, { once: true });
}
const screens=[...document.querySelectorAll(".screen")],nav=[...document.querySelectorAll("[data-screen-target]")];
function showScreen(name){screens.forEach(s=>s.classList.toggle("active",s.dataset.screen===name));nav.forEach(n=>n.classList.toggle("selected",n.dataset.screenTarget===name));window.scrollTo({top:0,behavior:"instant"});}
nav.forEach(el=>el.addEventListener("click",()=>showScreen(el.dataset.screenTarget)));
document.querySelectorAll('[data-screen-target="arena"]').forEach(el=>el.addEventListener("click",()=>showScreen("arena")));
const rankBands=[["Fresher",0,200],["Beta",200,500],["Alpha",500,1000],["Elite",1000,2000],["Grandmaster",2000,3000],["Legend",3000,Infinity]];
let cloudProfile=null;
function readXp(){
 const profile=cloudProfile||{};
 return {xp:Math.max(0,Number(profile.xp)||0),history:Array.isArray(profile.xpHistory)?profile.xpHistory:[]};
}
function currentRank(xp){return [...rankBands].reverse().find(r=>xp>=r[1])||rankBands[0];}
function renderProgress(){
 const data=readXp(),rank=currentRank(data.xp),next=rankBands[rankBands.indexOf(rank)+1];
 const within=next?data.xp-rank[1]:0,span=next?next[1]-rank[1]:1,pct=next?Math.min(100,Math.floor(within/span*100)):100;
 const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value;};
 set("progressRank",rank[0].toUpperCase());set("progressXp",data.xp);set("progressNext",next?Math.max(0,next[1]-data.xp)+" XP to "+next[0]:"Top rank achieved");set("progressPercent",pct+"%");
 const fill=document.getElementById("progressFill");if(fill)fill.style.width=pct+"%";
 const history=document.getElementById("xpHistory");if(history&&data.history?.length)history.textContent=data.history.slice(-5).reverse().map(x=>x.game+" · "+x.place+" place · +"+x.points+" XP").join("  |  ");
 const badge=document.querySelector(".fresh-rank");if(badge)badge.textContent="✦ "+rank[0].toUpperCase();
}
renderProgress();
document.querySelectorAll("[data-game]").forEach(el=>el.addEventListener("click",()=>showScreen(el.dataset.game)));
document.getElementById("profileButton").addEventListener("click",()=>showScreen("profile"));
document.getElementById("settingsButton").addEventListener("click",()=>showScreen("settings"));
let noticeTimer;
function announce(message){
 const notice=document.getElementById("appNotice");
 notice.textContent=message;notice.hidden=false;
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{notice.hidden=true;},4200);
}
document.querySelectorAll("[data-practice]").forEach(button=>button.addEventListener("click",()=>{
 const name=button.dataset.practice;showScreen(name);
 document.querySelector(`[data-screen="${name}"] .practice-panel`)?.scrollIntoView({behavior:"smooth",block:"center"});
 announce("Local practice only — online matches are not connected yet.");
}));
document.querySelectorAll("[data-online-only]").forEach(button=>button.addEventListener("click",()=>{
 announce("Online multiplayer is not connected in this build. No live match or friend challenge has been created.");
}));
let selectedPlayers=2;
const playerNames=["You","Rival","Challenger 3","Challenger 4"];
let snake=createSnakeGame(playerNames.slice(0,selectedPlayers));

function drawSnakeBoardArt(track){
 const old=track.querySelector(".board-art-overlay");if(old)old.remove();
 const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
 svg.setAttribute("class","board-art-overlay");svg.setAttribute("viewBox","0 0 1000 1000");svg.setAttribute("preserveAspectRatio","none");svg.setAttribute("aria-hidden","true");
 const center=n=>{const row=Math.floor((n-1)/10),offset=(n-1)%10,col=row%2?9-offset:offset;return{x:col*100+50,y:950-row*100};};
 const path=(d,stroke,width)=>{const p=document.createElementNS(ns,"path");p.setAttribute("d",d);p.setAttribute("fill","none");p.setAttribute("stroke",stroke);p.setAttribute("stroke-width",width);p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");svg.append(p);};
 Object.entries(LADDERS).forEach(([start,end],i)=>{const a=center(+start),b=center(+end),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,px=-dy/len*13,py=dx/len*13;
  path("M "+(a.x+px)+" "+(a.y+py)+" L "+(b.x+px)+" "+(b.y+py)+" M "+(a.x-px)+" "+(a.y-py)+" L "+(b.x-px)+" "+(b.y-py),i%2?"#8b5a28":"#9c6a32",9);
  for(let k=1;k<=4;k++){const t=k/5,x=a.x+dx*t,y=a.y+dy*t;path("M "+(x-px)+" "+(y-py)+" L "+(x+px)+" "+(y+py),"#e5c27b",6);}
 });
 Object.entries(SNAKES).forEach(([start,end],i)=>{const a=center(+start),b=center(+end),mx=(a.x+b.x)/2+(i%2?55:-55),my=(a.y+b.y)/2;
  path("M "+a.x+" "+a.y+" C "+mx+" "+(a.y-70)+", "+mx+" "+(b.y+70)+", "+b.x+" "+b.y,i%3===0?"#a52e50":"#28785d",17);
  const head=document.createElementNS(ns,"circle");head.setAttribute("cx",a.x);head.setAttribute("cy",a.y);head.setAttribute("r","16");head.setAttribute("fill",i%3===0?"#c44c68":"#3c9b73");head.setAttribute("stroke","#f5dfbd");head.setAttribute("stroke-width","4");svg.append(head);
  const eye=document.createElementNS(ns,"circle");eye.setAttribute("cx",a.x-5);eye.setAttribute("cy",a.y-6);eye.setAttribute("r","4.5");eye.setAttribute("fill","#fff7dc");svg.append(eye);
  const pupil=document.createElementNS(ns,"circle");pupil.setAttribute("cx",a.x-4);pupil.setAttribute("cy",a.y-6);pupil.setAttribute("r","2");pupil.setAttribute("fill","#172a2a");svg.append(pupil);
  const tongue=document.createElementNS(ns,"path");tongue.setAttribute("d","M "+(a.x+8)+" "+(a.y+8)+" l 12 5 m -5 -5 l 4 7");tongue.setAttribute("fill","none");tongue.setAttribute("stroke","#d94862");tongue.setAttribute("stroke-width","3");tongue.setAttribute("stroke-linecap","round");svg.append(tongue);
 });
 track.append(svg);
}
function renderSnake(){
 const track=document.getElementById("snakeTrack");track.innerHTML="";
 for(let row=9;row>=0;row--){for(let col=0;col<10;col++){
  const n=row*10+(row%2?10-col:col+1);
  const cell=document.createElement("div");cell.className="track-cell";const number=document.createElement("span");number.className="cell-number";number.textContent=n;cell.append(number);
  if(SNAKES[n]){cell.classList.add("snake-start");cell.title="Snake to "+SNAKES[n];}
  if(LADDERS[n]){cell.classList.add("ladder-start");cell.title="Ladder to "+LADDERS[n];}if((snake.remainingPowerups||POWERUPS).includes(n)){cell.classList.add("powerup-start");cell.title="Power-up: move forward three squares";}
  snake.positions.forEach((pos,i)=>{if(pos===n){const token=document.createElement("i");token.className="token token-"+i;token.textContent=i?"P"+(i+1):"Y";cell.append(token);}});
  track.append(cell);
 }}
 drawSnakeBoardArt(track);
 document.getElementById("snakeTurn").textContent=snake.finished?snake.names[snake.winner]+" wins":snake.names[snake.turn]+"'s turn";
 document.getElementById("snakeMessage").textContent=snake.history.length?("Last roll: "+snake.lastRoll+". "+(snake.history.at(-1).kind==="snake"?"A snake sent the token down.":snake.history.at(-1).kind==="ladder"?"A ladder moved the token up.":snake.history.at(-1).kind==="powerup"?"Power-up collected! Move forward three squares.":"Token moved.")):"Roll to move. First to 100 wins.";
}
let activeOnlineRoomId=null, stopOnlineSnake=null, lastRecordedSnakeRoom=null;
function renderOnlineSnake(state){
 const track=document.getElementById("snakeTrack");if(!track)return;track.innerHTML="";
 for(let row=9;row>=0;row--){for(let col=0;col<10;col++){
  const n=row*10+(row%2?10-col:col+1),cell=document.createElement("div");cell.className="track-cell";const number=document.createElement("span");number.className="cell-number";number.textContent=n;cell.append(number);
  if(SNAKES[n])cell.classList.add("snake-start");if(LADDERS[n])cell.classList.add("ladder-start");
  (state.players||[]).forEach((player,index)=>{if(Number(player.position)===n){const token=document.createElement("i");token.className="token token-"+index;token.textContent=player.name?.slice(0,1)||"P";cell.append(token);}});
  track.append(cell);
 }}
 drawSnakeBoardArt(track);
 const current=state.players?.[state.current],winner=state.players?.find(p=>p.uid===state.winnerUid);
 document.getElementById("snakeTurn").textContent=state.finished?(winner?.name||"Player")+" wins":(current?.name||"Player")+"'s turn";
 document.getElementById("snakeMessage").textContent=state.finished?"Match complete. Recording verified placement XP…":("Online match · Last roll: "+(state.lastRoll||"—")+". "+(state.lastAction?.effect?.type||"Waiting for next move."));
 if(state.finished&&activeOnlineRoomId&&lastRecordedSnakeRoom!==activeOnlineRoomId){
  const room=activeOnlineRoomId;lastRecordedSnakeRoom=room;
  cloud.recordSnakeMatch(room).then(()=>announce("Match result verified. Your XP and rank have been updated.")).catch(error=>{lastRecordedSnakeRoom=null;announce(error.message||"Match result could not be recorded yet.");});
 }
}
function activateOnlineSnake(roomId){
 if(stopOnlineSnake){try{stopOnlineSnake();}catch{}stopOnlineSnake=null;}
 if(stopOnlineBoard){try{stopOnlineBoard();}catch{}stopOnlineBoard=null;}
 activeOnlineBoard=null;activeOnlineBoardRoomId=null;activeOnlineRoomId=roomId;lastRecordedSnakeRoom=null;showScreen("snake");
 stopOnlineSnake=cloud.watchSnakeMatch(roomId,state=>renderOnlineSnake(state));
 announce("Online Snake room connected. Waiting for the other player or the next turn.");
}
function setDiceFace(value){
 const el=document.getElementById("diceValue");if(!el)return;
 const n=Number(value);el.replaceChildren();el.classList.add("dice-cube");
 if(!Number.isInteger(n)||n<1||n>6){const empty=document.createElement("span");empty.className="dice-empty";empty.textContent="—";el.append(empty);el.setAttribute("aria-label","Dice ready");return;}
 const positions={1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]}[n];
 for(let i=1;i<=9;i++){const pip=document.createElement("i");if(positions.includes(i))pip.className="pip";el.append(pip);}
 el.setAttribute("aria-label","Dice showing "+n);
}
function runCpuTurns(){
 if(snake.finished||snake.turn===0){renderSnake();return;}
 setTimeout(()=>{if(!snake.finished&&snake.turn!==0){snake=rollSnake(snake);setDiceFace(snake.lastRoll);renderSnake();runCpuTurns();}},420);
}
document.getElementById("rollDice").addEventListener("click",()=>{
 if(activeOnlineRoomId){cloud.rollSnakeOnline(activeOnlineRoomId).then(result=>{setDiceFace(result.roll||0);}).catch(error=>announce(error.message||"Online dice roll failed."));return;}
 if(snake.finished||snake.turn!==0)return;
 snake=rollSnake(snake);if(preferences.sfx)playSfx("dice");setDiceFace(snake.lastRoll);renderSnake();runCpuTurns();
});
document.getElementById("resetSnake").addEventListener("click",()=>{
 if(activeOnlineRoomId){announce("An online match cannot be restarted from the local practice control.");return;}
 snake=createSnakeGame(playerNames.slice(0,selectedPlayers));setDiceFace(0);renderSnake();
});
renderSnake();
let activeOnlineBoard=null,activeOnlineBoardRoomId=null,stopOnlineBoard=null,lastRecordedBoardRoom=null,onlineChessPick=null;
async function sendOnlineBoardAction(action){
 if(!activeOnlineBoardRoomId)throw new Error("No online board game is open.");
 const result=await cloud.boardGameAction(activeOnlineBoardRoomId,{...action,actionId:signedInUser.uid+"-"+crypto.randomUUID()});
 activeOnlineBoard={...result,gameType:activeOnlineBoard.gameType};
 if(activeOnlineBoard.gameType==="chess")renderChess();else renderUno();
 return result;
}
function recordOnlineBoardIfFinished(){
 if(!activeOnlineBoard?.state?.finished||!activeOnlineBoardRoomId||lastRecordedBoardRoom===activeOnlineBoardRoomId)return;
 const room=activeOnlineBoardRoomId;lastRecordedBoardRoom=room;
 cloud.recordBoardGameMatch(room).then(()=>announce("Completed board match verified. XP and rank updated.")).catch(error=>{lastRecordedBoardRoom=null;announce(error.message||"Match result could not be recorded.");});
}
function renderOnlineChess(){
 const board=document.getElementById("chessBoard"),state=activeOnlineBoard?.state;if(!board||!state)return;
 board.innerHTML="";const rows=(state.fen||"").split(" ")[0].split("/"),symbols={K:"♔",Q:"♕",R:"♖",B:"♗",N:"♘",P:"♙",k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
 rows.forEach((row,r)=>{let cells=[];for(const ch of row){if(/[1-8]/.test(ch))for(let n=0;n<Number(ch);n++)cells.push("");else cells.push(ch);}
  cells.forEach((piece,col)=>{const sq=document.createElement("button");sq.type="button";sq.className="chess-square "+((r+col)%2?"dark":"light");if(piece)sq.classList.add(piece===piece.toUpperCase()?"piece-white":"piece-black");sq.textContent=symbols[piece]||"";const name="abcdefgh"[col]+(8-r);sq.dataset.onlineSquare=name;if(onlineChessPick===name)sq.classList.add("picked");sq.addEventListener("click",()=>clickOnlineChessSquare(name));board.append(sq);});
 });
 const active=state.players?.find(p=>p.color===state.turn);
 document.getElementById("chessStatus").textContent=state.finished?(state.draw?"Draw":(state.winnerUid===signedInUser.uid?"You won":"Opponent won")):(active?.name||"Player")+"'s turn";
 document.querySelector(".chess-match-panel .match-topline b").textContent="ONLINE CHESS";
 recordOnlineBoardIfFinished();
}
async function clickOnlineChessSquare(square){
 if(!onlineChessPick){onlineChessPick=square;renderOnlineChess();return;}
 const from=onlineChessPick;onlineChessPick=null;if(from===square){renderOnlineChess();return;}
 const fenRows=(activeOnlineBoard?.state?.fen||"").split(" ")[0].split("/");
 const row=fenRows[Number(square[1])?8-Number(square[1]):0]||"";
 let expanded="";for(const ch of row){if(/[1-8]/.test(ch))expanded+=".".repeat(Number(ch));else expanded+=ch;}
 const sourceRow=fenRows[8-Number(from[1])]||"";let sourceExpanded="";for(const ch of sourceRow){if(/[1-8]/.test(ch))sourceExpanded+=".".repeat(Number(ch));else sourceExpanded+=ch;}
 const sourcePiece=sourceExpanded["abcdefgh".indexOf(from[0])];
 const promotes=sourcePiece==="P"&&square[1]==="8"||sourcePiece==="p"&&square[1]==="1";
 const commit=async promotion=>{try{await sendOnlineBoardAction({kind:"move",from,to:square,...(promotion?{promotion:promotion.toLowerCase()}: {})});}catch(error){announce(error.message||"That chess move was not accepted.");renderOnlineChess();}};
 if(promotes)chooseChessPromotion(commit);else await commit(null);
}
function renderOnlineUno(){
 const state=activeOnlineBoard?.state;if(!state)return;const top=state.topCard;
 const topEl=document.getElementById("unoTopCard");topEl.className="uno-card "+(top?.color||"wild");topEl.textContent=String(top?.value||"").toUpperCase();
 const meIndex=state.players?.findIndex(p=>p.uid===signedInUser?.uid)??-1;
 const opponentEntries=(state.players||[]).map((player,index)=>({player,index})).filter(entry=>entry.index!==meIndex);
 [1,2,3].forEach((slot)=>{const card=document.querySelectorAll("#unoOpponents .uno-opponent")[slot-1],entry=opponentEntries[slot-1];if(!card)return;card.style.display=entry?"grid":"none";if(entry){const name=document.getElementById("unoOpponentName"+slot),count=document.getElementById("unoOpponentCount"+(slot===1?"":slot));if(name)name.textContent=entry.player.name||"OPPONENT";if(count)count.textContent=state.handCounts?.[entry.index]??0;} });
 document.getElementById("unoStatus").textContent=state.finished?(state.winnerUid===signedInUser?.uid?"You win!":"Match complete"):(state.current===meIndex?"Your turn":(state.players?.[state.current]?.name||"Opponent")+"'s turn");
 document.getElementById("unoMessage").textContent=state.finished?"Match complete. Recording verified XP…":("Online UNO · "+(state.color||top?.color||"wild").toUpperCase()+" is active.");callUnoButton.hidden=!(state.unoPending===meIndex);catchUnoButton.hidden=!(state.unoPending!==null&&state.unoPending!==undefined&&state.unoPending!==meIndex&&state.current===meIndex);challengeUnoButton.hidden=!(state.pendingWild4&&state.current===meIndex);
 const hand=document.getElementById("unoHand");hand.innerHTML="";
 (activeOnlineBoard.hand||[]).forEach((card,index)=>{const b=document.createElement("button");b.className="uno-card "+card.color;b.textContent=card.value.toUpperCase();b.disabled=state.current!==meIndex||state.finished||(state.drawn&&index!==state.drawnCard)||!canPlayUno(card,top,state.color,activeOnlineBoard.hand||[]);b.addEventListener("click",()=>{const play=color=>sendOnlineBoardAction({kind:"play",cardIndex:index,color}).catch(error=>announce(error.message||"Card could not be played."));if(card.color==="wild")chooseUnoColour(play);else play(card.color);});hand.append(b);});
 recordOnlineBoardIfFinished();
}
function activateOnlineBoardGame(roomId,gameType){
 if(stopOnlineBoard){try{stopOnlineBoard();}catch{}stopOnlineBoard=null;}
 if(stopOnlineSnake){try{stopOnlineSnake();}catch{}stopOnlineSnake=null;}
 activeOnlineRoomId=null;activeOnlineBoardRoomId=roomId;activeOnlineBoard={gameType,state:null,hand:[]};lastRecordedBoardRoom=null;onlineChessPick=null;showScreen(gameType);
 stopOnlineBoard=cloud.watchBoardGameState(roomId,result=>{if(result.error){announce(result.error);return;}activeOnlineBoard={...result,gameType};if(gameType==="chess")renderChess();else renderUno();});
 announce("Online "+gameType.toUpperCase()+" session connected.");
}
let chess=createChessGame(),chessPick=null,chessFlipped=false;
function renderChess(){if(activeOnlineBoard?.gameType==="chess"){renderOnlineChess();return;}const board=document.getElementById("chessBoard");board.innerHTML="";const ranks=chessFlipped?[7,6,5,4,3,2,1,0]:[0,1,2,3,4,5,6,7],files=chessFlipped?[7,6,5,4,3,2,1,0]:[0,1,2,3,4,5,6,7];for(const r of ranks)for(const c of files){const sq=document.createElement("button"),piece=chess.board[r][c];sq.className="chess-square "+((r+c)%2?"dark":"light");sq.type="button";sq.dataset.square=FILES[c]+(8-r);if(piece)sq.classList.add(piece[0]==="w"?"piece-white":"piece-black");sq.textContent=chessPieceSymbol(piece);sq.setAttribute("aria-label",FILES[c]+(8-r)+(piece?" "+piece:""));if(chessPick&&chessPick[0]===r&&chessPick[1]===c)sq.classList.add("picked");if(chessPick&&chess.legal.some(([x,y])=>x===r&&y===c))sq.classList.add("legal");sq.addEventListener("click",()=>clickChess(r,c));board.append(sq);}document.getElementById("chessStatus").textContent=chess.status;}
const FILES="abcdefgh";
function animateChessMove(to,sourceRect,glyph){
 const target=document.querySelector('#chessBoard [data-square="'+FILES[to[1]]+(8-to[0])+'"]');
 if(!target||!sourceRect||!glyph||typeof Element.prototype.animate!=="function")return;
 const rect=target.getBoundingClientRect(),flight=document.createElement("span");
 flight.className="chess-flight-piece";flight.textContent=glyph;
 Object.assign(flight.style,{position:"fixed",left:sourceRect.left+"px",top:sourceRect.top+"px",width:sourceRect.width+"px",height:sourceRect.height+"px",display:"grid",placeItems:"center",fontFamily:'"Noto Sans Symbols 2","DejaVu Sans",serif',fontSize:Math.min(42,sourceRect.width*.78)+"px",lineHeight:"1",zIndex:"9999",pointerEvents:"none",color:"#f6edda",textShadow:"0 3px 5px #0009"});
 target.classList.add("piece-arriving");document.body.append(flight);
 const animation=flight.animate([{transform:"translate(0,0) scale(1.06)"},{transform:"translate("+(rect.left-sourceRect.left)+"px,"+(rect.top-sourceRect.top)+"px) scale(1)"}],{duration:280,easing:"cubic-bezier(.18,.72,.22,1)"});
 animation.onfinish=()=>{flight.remove();target.classList.remove("piece-arriving");};
 animation.oncancel=()=>{flight.remove();target.classList.remove("piece-arriving");};
}
function runChessCpu(){
 if(chess.turn!=="b"||chess.finished)return;
 const chosen=chooseChessMove(chess,"b");
 if(!chosen){renderChess();return;}
 try{const movingPiece=chess.board[chosen.from[0]][chosen.from[1]],source=document.querySelector('#chessBoard [data-square="'+FILES[chosen.from[1]]+(8-chosen.from[0])+'"]');const sourceRect=source?.getBoundingClientRect();chess=moveChess(chess,chosen.from,chosen.to);chessPick=null;renderChess();animateChessMove(chosen.to,sourceRect,chessPieceSymbol(movingPiece));}
 catch(error){announce(error.message||"The Chess opponent could not make a move.");}
}
function chooseChessPromotion(onChoose){
 const layer=document.createElement("div");layer.className="overlay";layer.setAttribute("role","dialog");layer.setAttribute("aria-modal","true");layer.setAttribute("aria-label","Choose promotion piece");
 const panel=document.createElement("section");panel.className="modal";
 const heading=document.createElement("h2");heading.textContent="Promote your pawn";
 const description=document.createElement("p");description.textContent="Choose the piece your pawn becomes.";
 const choices=document.createElement("div");choices.className="choice";
 [["Q","QUEEN"],["R","ROOK"],["B","BISHOP"],["N","KNIGHT"]].forEach(([piece,label])=>{
  const button=document.createElement("button");button.type="button";button.className="secondary";button.textContent=label;
  button.addEventListener("click",()=>{layer.remove();onChoose(piece);});choices.append(button);
 });
 panel.append(heading,description,choices);layer.append(panel);document.body.append(layer);
}
function clickChess(r,c){
 if(chess.turn!=="w")return;
 if(chessPick&&chess.legal.some(([x,y])=>x===r&&y===c)){
  const from=chessPick,piece=chess.board[from[0]][from[1]],promotes=piece==="wP"&&r===0;
  const commit=promotion=>{
   try{const movingPiece=chess.board[from[0]][from[1]],source=document.querySelector('#chessBoard [data-square="'+FILES[from[1]]+(8-from[0])+'"]');const sourceRect=source?.getBoundingClientRect();chess=moveChess(chess,from,[r,c],promotion||"Q");if(preferences.sfx)playSfx("move");chessPick=null;renderChess();animateChessMove([r,c],sourceRect,chessPieceSymbol(movingPiece));if(chess.turn==="b")setTimeout(runChessCpu,450);}
   catch(error){announce(error.message||"That chess move could not be made.");renderChess();}
  };
  chessPick=null;
  if(promotes)chooseChessPromotion(commit);else commit("Q");
 }else if(chess.board[r][c]?.[0]===chess.turn){
  chessPick=[r,c];chess={...chess,selected:[r,c],legal:chessLegalMoves(chess,r,c)};renderChess();
 }else{chessPick=null;chess={...chess,legal:[]};renderChess();}
}
document.getElementById("resetChess").addEventListener("click",()=>{if(activeOnlineBoard?.gameType==="chess"){announce("An online Chess match cannot be reset from the local practice control.");return;}chess=createChessGame();chessPick=null;chessFlipped=false;renderChess();});document.getElementById("flipChess").addEventListener("click",()=>{chessFlipped=!chessFlipped;chessPick=null;chess={...chess,legal:[]};renderChess();});renderChess();
let uno=createUnoGame(["You","William","Nelson","Milo"]);
function renderUno(){if(activeOnlineBoard?.gameType==="uno"){renderOnlineUno();return;}const top=uno.discard.at(-1),topEl=document.getElementById("unoTopCard");topEl.className="uno-card "+top.color;topEl.textContent=top.value.toUpperCase();document.querySelectorAll("#unoOpponents .uno-opponent").forEach(card=>card.style.display="grid");[1,2,3].forEach((player)=>{const count=document.getElementById("unoOpponentCount"+(player===1?"":player));if(count)count.textContent=uno.hands[player]?.length??0;const name=document.getElementById("unoOpponentName"+player);if(name)name.textContent=uno.names[player]||"CPU";});const handCount=document.querySelector(".uno-hand-count");if(handCount)handCount.textContent=uno.hands[0].length+" CARDS";document.getElementById("unoStatus").textContent=uno.finished?(uno.winner===0?"You win!":uno.names[uno.winner]+" wins"):(uno.turn===0?"Your turn":uno.names[uno.turn]+"'s turn");document.getElementById("unoMessage").textContent=uno.message;callUnoButton.hidden=!(uno.unoWindow?.player===0);catchUnoButton.hidden=!(uno.unoWindow&&uno.unoWindow.player!==0&&uno.turn===0);challengeUnoButton.hidden=!(uno.pendingWild4&&uno.turn===0);const hand=document.getElementById("unoHand");hand.innerHTML="";uno.hands[0].forEach((card,i)=>{const b=document.createElement("button");b.className="uno-card "+card.color;b.textContent=card.value.toUpperCase();b.disabled=uno.turn!==0||!canPlayUno(card,top,uno.chosenColor,uno.hands[0])||uno.finished;b.addEventListener("click",()=>playCard(i));hand.append(b);});}
const unoActions=document.querySelector(".uno-actions");const callUnoButton=document.createElement("button");callUnoButton.textContent="CALL UNO";const catchUnoButton=document.createElement("button");catchUnoButton.textContent="CATCH UNO";const challengeUnoButton=document.createElement("button");challengeUnoButton.textContent="CHALLENGE +4";unoActions.append(callUnoButton,catchUnoButton,challengeUnoButton);callUnoButton.addEventListener("click",()=>{if(activeOnlineBoard?.gameType==="uno"){sendOnlineBoardAction({kind:"callUno"}).catch(e=>announce(e.message));return;}try{uno=callUno(uno,0);renderUno();}catch(e){announce(e.message);}});catchUnoButton.addEventListener("click",()=>{if(activeOnlineBoard?.gameType==="uno"){sendOnlineBoardAction({kind:"catchUno"}).catch(e=>announce(e.message));return;}try{uno=catchUno(uno,0);renderUno();}catch(e){announce(e.message);}});challengeUnoButton.addEventListener("click",()=>{if(activeOnlineBoard?.gameType==="uno"){sendOnlineBoardAction({kind:"challengeWild4"}).catch(e=>announce(e.message));return;}try{uno=challengeWildFour(uno,0);renderUno();if(uno.turn!==0)setTimeout(opponentTurn,450);}catch(e){announce(e.message);}});
function chooseUnoColour(onChoose){
 const layer=document.createElement("div");layer.className="overlay";layer.setAttribute("role","dialog");layer.setAttribute("aria-modal","true");layer.setAttribute("aria-label","Choose a colour");
 const panel=document.createElement("section");panel.className="modal";
 const heading=document.createElement("h2");heading.textContent="Choose a colour";
 const description=document.createElement("p");description.textContent="Your wild card will change the active colour.";
 const choices=document.createElement("div");choices.className="choice";
 ["red","blue","green","yellow"].forEach(colour=>{
  const button=document.createElement("button");button.type="button";button.className="uno-card "+colour;button.textContent=colour.toUpperCase();button.style.cssText="min-height:58px;padding:6px 3px;font-size:10px;flex:1;transform:none";
  button.addEventListener("click",()=>{layer.remove();onChoose(colour);});choices.append(button);
 });
 panel.append(heading,description,choices);layer.append(panel);document.body.append(layer);
}
function playCard(i){
 try{
  const card=uno.hands[0][i];
  if(!card)return;
  const commit=(colour)=>{
   try{uno=playUno(uno,i,colour);if(preferences.sfx)playSfx("card");renderUno();if(!uno.finished&&uno.turn!==0)setTimeout(opponentTurn,500);}
   catch(e){document.getElementById("unoMessage").textContent=e.message;renderUno();}
  };
  if(card.color==="wild")chooseUnoColour(commit);else commit(card.color);
 }catch(e){document.getElementById("unoMessage").textContent=e.message;}
}
function chooseUnoBotCard(hand,top,activeColor,opponentCount){
 const playable=hand.map((card,index)=>({card,index})).filter(({card})=>canPlayUno(card,top,activeColor,hand));
 if(!playable.length)return -1;
 const counts=["red","blue","green","yellow"].map(color=>hand.filter(card=>card.color===color).length);
 const preferred=["red","blue","green","yellow"][counts.indexOf(Math.max(...counts))];
 const score=({card})=>{
  let value=0;
  if(card.color!=="wild")value+=card.color===preferred?18:4;
  else value-=card.value==="wild4"?8:12;
  if(/^\d+$/.test(card.value))value+=Number(card.value)*1.7;
  if(card.value==="draw2")value+=28;
  if(card.value==="skip"||card.value==="reverse")value+=24;
  if(opponentCount<=2&&(card.value==="draw2"||card.value==="skip"||card.value==="reverse"||card.value==="wild4"))value+=35;
  if(hand.length<=2&&card.color==="wild")value+=6;
  return value;
 };
 return playable.sort((a,b)=>score(b)-score(a))[0].index;
}
function opponentTurn(){
 const player=uno.turn;if(uno.finished||player===0||!uno.hands[player])return;
 if(uno.unoWindow?.player===0)uno=catchUno(uno,player);
 if(uno.drawPending){if(uno.pendingWild4?.illegal)uno=challengeWildFour(uno,player);else uno=drawUno(uno,player);renderUno();if(!uno.finished&&uno.turn!==0)setTimeout(opponentTurn,450);return;}
 const hand=uno.hands[player],top=uno.discard.at(-1),i=chooseUnoBotCard(hand,top,uno.chosenColor,uno.hands[0].length);
 const play=(index,card)=>{const currentHand=uno.hands[player];const counts=["red","blue","green","yellow"].map(color=>currentHand.filter(c=>c.color===color).length);const wildColor=["red","blue","green","yellow"][counts.indexOf(Math.max(...counts))];uno=playUno(uno,index,card.color==="wild"?wildColor:card.color,player);};
 if(i<0){uno=drawUno(uno,player);if(uno.drawnCard){const drawn=uno.drawnCardIndex,card=uno.hands[player][drawn];if(card&&canPlayUno(card,top,uno.chosenColor,uno.hands[player]))play(drawn,card);else uno=passUno(uno,player);}}
 else play(i,hand[i]);
 if(uno.unoWindow?.player===player)uno=callUno(uno,player);
 renderUno();if(!uno.finished&&uno.turn!==0)setTimeout(opponentTurn,450);
}
document.getElementById("drawUno").addEventListener("click",()=>{if(activeOnlineBoard?.gameType==="uno"){sendOnlineBoardAction({kind:"draw"}).catch(error=>announce(error.message||"Could not draw a card."));return;}try{uno=drawUno(uno);if(preferences.sfx)playSfx("card");if(uno.turn!==0)setTimeout(opponentTurn,500);renderUno();}catch(e){document.getElementById("unoMessage").textContent=e.message;}});
document.getElementById("passUno").addEventListener("click",()=>{if(activeOnlineBoard?.gameType==="uno"){sendOnlineBoardAction({kind:"pass"}).catch(error=>announce(error.message||"Could not pass this turn."));return;}try{uno=passUno(uno);renderUno();if(uno.turn===1)setTimeout(opponentTurn,450);}catch(e){announce(e.message);}});
document.getElementById("newUno").addEventListener("click",()=>{if(activeOnlineBoard?.gameType==="uno"){announce("An online UNO match cannot be reset from the local practice control.");return;}uno=createUnoGame(["You","William","Nelson","Milo"]);renderUno();});renderUno();

/* Player-count and board selections for the reference-led setup. */
document.querySelectorAll("[data-select-group]").forEach(group=>{
 group.querySelectorAll("[data-choice]").forEach(choice=>{
  choice.addEventListener("click",()=>{
   group.querySelectorAll("[data-choice]").forEach(item=>item.classList.remove("selected"));
   choice.classList.add("selected");
   if(group.dataset.selectGroup==="players"){
    selectedPlayers=Number(choice.dataset.choice);
    snake=createSnakeGame(playerNames.slice(0,selectedPlayers));
    setDiceFace(0);
    const playerArea=document.getElementById("setupPlayers");playerArea.innerHTML="";
    playerNames.slice(0,selectedPlayers).forEach((name,index)=>{const row=document.createElement("div");row.className="setup-player-row";const dot=document.createElement("span");dot.className="setup-dot"+(index%2?" blue-dot":"");const details=document.createElement("div");const title=document.createElement("b");title.textContent=name.toUpperCase();const sub=document.createElement("small");sub.textContent=index===0?"Player one":"Local CPU opponent";details.append(title,sub);const role=document.createElement("span");role.className="setup-role";role.textContent=index===0?"HUMAN":"CPU";row.append(dot,details,role);playerArea.append(row);});
    renderSnake();
    announce("Practice setup changed to "+selectedPlayers+" players. Other players are local CPU opponents.");
   }
  });
 });
});
document.getElementById("shuffleSnakeNames")?.addEventListener("click",()=>{
 const pool=["ZippyZara","Milo","NovaFox","PixelRex","LunaByte","RexRunner","CocoDash","NiaKnight"];
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 playerNames.splice(1,3,...pool.slice(0,3));
 const playerArea=document.getElementById("setupPlayers");playerArea.innerHTML="";
 playerNames.slice(0,selectedPlayers).forEach((name,index)=>{
  const row=document.createElement("div");row.className="setup-player-row";
  const dot=document.createElement("span");dot.className="setup-dot"+(index%2?" blue-dot":"");
  const details=document.createElement("div"),title=document.createElement("b"),sub=document.createElement("small");
  title.textContent=name.toUpperCase();sub.textContent=index===0?"Player one":"Computer opponent";
  details.append(title,sub);const role=document.createElement("span");role.className="setup-role";role.textContent=index===0?"HUMAN":"CPU";
  row.append(dot,details,role);playerArea.append(row);
 });
 snake=createSnakeGame(playerNames.slice(0,selectedPlayers));renderSnake();
 announce("Opponent names shuffled.");
});

/* Persist device preferences. Music and SFX controls are preference-only until their audio engine is built. */
const preferenceDefaults={sfx:true,music:false,autoGraphics:true,dark:true,themePrimary:"#00d98b",themeSecondary:"#168bff"};
let preferences={...preferenceDefaults};
try{preferences={...preferences,...JSON.parse(localStorage.getItem("royalArenaPreferences")||"{}")};}catch{}
if(preferences.themePrimary==="#168b83"&&preferences.themeSecondary==="#65c4d5"){preferences.themePrimary="#00d98b";preferences.themeSecondary="#168bff";}
const themePresets={
 emerald:["#00d98b","#168bff"],royal:["#633cff","#e15bff"],sunset:["#ff4f35","#ffc400"],
 ocean:["#006dff","#00d9ff"],rose:["#ff3f91","#ff9ecb"],forest:["#00b86b","#b5f000"]
};
function applyPreferences(){
 document.body.classList.toggle("light-arena",!preferences.dark);
 document.body.dataset.graphics=preferences.autoGraphics?"lightweight":"standard";
 document.documentElement.style.setProperty("--custom-primary",preferences.themePrimary);
 document.documentElement.style.setProperty("--custom-secondary",preferences.themeSecondary);
 document.querySelectorAll("[data-setting]").forEach(input=>{
  const key=input.dataset.setting;
  if(input.type==="checkbox")input.checked=!!preferences[key];
  else if(input.type==="color")input.value=preferences[key]||preferenceDefaults[key];
 });
 document.querySelectorAll("[data-theme-preset]").forEach(button=>{
  const pair=themePresets[button.dataset.themePreset];
  button.classList.toggle("selected",!!pair&&pair[0]===preferences.themePrimary&&pair[1]===preferences.themeSecondary);
 });
}
function savePreferences(){try{localStorage.setItem("royalArenaPreferences",JSON.stringify(preferences));}catch{}}
document.querySelectorAll("[data-setting]").forEach(input=>input.addEventListener("change",()=>{
 const key=input.dataset.setting,value=input.type==="checkbox"?input.checked:input.value;
 preferences[key]=value;savePreferences();applyPreferences();
 if(key==="music"){
  setMusicEnabled(input.checked).then(()=>announce(input.checked?"Royal Arena original background music is on.":"Background music is off.")).catch(error=>{preferences.music=false;input.checked=false;savePreferences();announce(error.message||"Music could not start on this device.");});
 }else if(key==="sfx")announce(input.checked?"Game sound effects are on.":"Game sound effects are off.");
 else if(key==="themePrimary"||key==="themeSecondary")announce("Your custom colour mix has been saved.");
 else announce("Your setting has been saved on this device.");
}));
document.querySelectorAll("[data-theme-preset]").forEach(button=>button.addEventListener("click",()=>{
 const pair=themePresets[button.dataset.themePreset];if(!pair)return;
 [preferences.themePrimary,preferences.themeSecondary]=pair;savePreferences();applyPreferences();announce("Colour mix changed to "+button.querySelector("b").textContent+".");
}));
document.getElementById("resetThemeColours")?.addEventListener("click",()=>{
 preferences.themePrimary=preferenceDefaults.themePrimary;preferences.themeSecondary=preferenceDefaults.themeSecondary;savePreferences();applyPreferences();announce("Green, blue and white colours restored.");
});
applyPreferences();


/* Firebase account + shared-friends integration (online actions remain server-authoritative). */
let cloud=null, signedInUser=null, socialStops=[], adminEnabled=false, adminRole="none";
const stopSocial=()=>{socialStops.forEach(stop=>{try{stop();}catch{}});socialStops=[];};
function setSection(name,html){const el=document.querySelector('[data-screen="'+name+'"]');if(el)el.innerHTML=html;}
function profileMarkup(){
 const back='<button class="back-button" data-screen-target="home">← ARENA</button>';
 if(!cloud)return back+'<p class="kicker">PLAYER IDENTITY</p><h1>Your profile</h1><div class="utility-card">Account service is loading…</div>';
 if(!signedInUser)return back+'<p class="kicker">PLAYER IDENTITY</p><h1>Your profile</h1><div class="utility-card"><h2>Enter Royal Arena</h2><p>Create an account or sign in to keep your player identity and friends list.</p><form id="royalAuthForm" class="royal-form"><input name="playerName" placeholder="Player name (new accounts)" maxlength="18"><input name="email" type="email" placeholder="Email address" required><input name="password" type="password" placeholder="Password (6+ characters)" minlength="6" required><div class="royal-form-actions"><button class="primary" name="intent" value="signin">SIGN IN</button><button class="secondary" name="intent" value="register">CREATE ACCOUNT</button></div></form><p id="authFeedback" class="muted">New accounts receive an email verification link.</p></div>';
 const currentName=cloudProfile?.name||signedInUser.displayName||"Player";
 return back+'<p class="kicker">PLAYER IDENTITY</p><h1>Your profile</h1><div class="utility-card"><div class="utility-icon">♛</div><h2>'+safeText(currentName)+'</h2><p>'+safeText(signedInUser.email||"")+'</p><p>'+(signedInUser.emailVerified?'Email verified':'Please verify your email address')+'</p><p class="muted">This is your permanent Royal Arena identity. Your progress and friends are linked to this account.</p><div class="utility-card friend-code-card"><h2>Your Friend Code</h2><p>Share this personal code so another player can search for you and send you a friend request.</p><div class="royal-friend-code"><strong>'+safeText(cloudProfile?.friendCode||"Not assigned")+'</strong><button class="secondary" type="button" data-copy-friend-code> COPY CODE </button></div><p class="muted">Friends can enter this code in Friends → Find a player, then tap ADD. You must accept their request.</p></div><form id="royalUsernameForm" class="royal-form"><label for="royalNewUsername">Change username</label><input id="royalNewUsername" name="username" minlength="3" maxlength="18" value="'+safeText(currentName)+'" placeholder="Choose a unique username" required><button class="secondary">SAVE USERNAME</button><p class="muted">Usernames must be unique. A name already claimed by another player cannot be used.</p></form>'+(adminEnabled?'<button class="primary" data-open-admin>ADMINISTRATION</button>':'')+'<button class="secondary" id="royalSignOut">SIGN OUT</button></div>';
}
function safeText(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderProfile(){setSection('profile',profileMarkup());}
async function openAdminChat(playerUid,playerName){
 try{
  const result=await cloud.getAdminConversation(signedInUser.uid,playerUid),messages=result.messages||[];
  const list=messages.map(m=>'<div class="royal-message '+(m.uid===signedInUser.uid?'mine':'')+'"><b>'+safeText(m.name||'Player')+'</b><p>'+safeText(m.text)+'</p><small>'+new Date(Number(m.at)||Date.now()).toLocaleString()+'</small></div>').join('')||'<p class="muted">No messages yet. Send the first message.</p>';
  setSection('profile','<button class="back-button" data-open-admin>← ADMINISTRATION</button><p class="kicker">ADMIN CONTACT</p><h1>'+safeText(playerName)+'</h1><div class="utility-card"><div class="royal-message-list">'+list+'</div><form id="royalAdminChatForm" class="royal-form"><input name="message" maxlength="240" placeholder="Message this player…" required><button class="primary">SEND</button></form></div>');
 }catch(error){announce(error.message||'Admin conversation could not be opened.');}
}
async function openAdminPanel(){
 try{
  const access=await cloud.getAdminOverview();adminEnabled=true;adminRole=access.role;
  const data=access.data||{},online=data.online||[],leaders=data.leaderboard||[],admins=data.admins||[];
  const onlineHtml=online.length?online.slice(0,30).map(p=>'<div class="royal-friend"><div><b>'+safeText(p.name)+'</b><small>Online</small></div><div class="royal-challenge"><button class="secondary" data-admin-call="'+safeText(p.uid)+'" data-admin-name="'+safeText(p.name)+'">CALL</button><button class="secondary" data-admin-message="'+safeText(p.uid)+'" data-admin-name="'+safeText(p.name)+'">MESSAGE</button></div></div>').join(''):'<p class="muted">No players currently online.</p>';
  const leadersHtml=leaders.length?leaders.slice(0,20).map(p=>'<div class="royal-friend"><div><b>#'+p.rank+' '+safeText(p.name)+'</b><small>'+p.wins+' wins · '+p.losses+' losses</small></div><strong>'+p.elo+' ELO</strong><div class="royal-challenge"><button class="secondary" data-admin-call="'+safeText(p.uid)+'" data-admin-name="'+safeText(p.name)+'">CALL</button><button class="secondary" data-admin-message="'+safeText(p.uid)+'" data-admin-name="'+safeText(p.name)+'">MESSAGE</button></div></div>').join(''):'<p class="muted">No leaderboard records yet.</p>';
  const adminsHtml=admins.length?admins.map(p=>'<div class="royal-friend"><div><b>'+safeText(p.email||p.uid)+'</b><small>Administrator</small></div>'+(adminRole==='super'?'<button class="secondary" data-revoke-admin="'+safeText(p.email)+'">REVOKE</button>':'')+'</div>').join(''):'<p class="muted">No additional administrators.</p>';
  setSection('profile','<button class="back-button" data-screen-target="profile">← PROFILE</button><p class="kicker">ROYAL ARENA CONTROL</p><h1>Administration</h1><div class="utility-card"><h2>Live overview</h2><p>'+Number(data.onlineCount||0)+' players online · '+Number(data.liveMatchCount||0)+' live matches · '+Number(data.matchCount||0)+' total rooms</p></div><div class="utility-card"><h2>Online players</h2>'+onlineHtml+'</div><div class="utility-card"><h2>Leaderboard</h2>'+leadersHtml+'</div><div class="utility-card"><h2>Administrators</h2>'+adminsHtml+'</div>'+(adminRole==='super'?'<div class="utility-card"><h2>Manage administrator access</h2><form id="royalAdminRoleForm" class="royal-form"><input name="email" type="email" placeholder="Verified player email" required><select name="action"><option value="grant">Grant administrator</option><option value="revoke">Revoke administrator</option></select><button class="primary">APPLY ROLE CHANGE</button></form><p class="muted">Only verified accounts can be appointed. The Super Admin role cannot be changed.</p></div>':''));
 }catch(error){adminEnabled=false;announce(error.message||'Administrator access is not available for this account.');renderProfile();}
}

let activeChatUid=null, stopFriendChat=null, activeChatMessages=[];
function renderChats(friends=[]){
 const back='<button class="back-button" data-screen-target="home">← ARENA</button>';
 if(!signedInUser){setSection('chats',back+'<p class="kicker">PRIVATE MESSAGES</p><h1>Chats</h1><div class="utility-card"><p>Sign in to message accepted friends.</p><button class="primary" data-screen-target="profile">SIGN IN</button></div>');return;}
 const selected=friends.find(friend=>friend.uid===activeChatUid);
 const list=friends.length?friends.map(friend=>'<button class="royal-friend" data-open-chat="'+safeText(friend.uid)+'"><b>'+safeText(friend.name||'Player')+'</b><small>'+(friend.uid===activeChatUid?'OPEN CHAT':'Open conversation')+'</small></button>').join(''):'<p class="muted">Add a friend first. Messages are available only between accepted friends.</p>';
 const messages=activeChatMessages.length?activeChatMessages.map(message=>'<div class="royal-message '+(message.uid===signedInUser.uid?'mine':'')+'"><b>'+safeText(message.name||'Player')+'</b><p>'+safeText(message.text)+'</p><small>'+new Date(Number(message.at)||Date.now()).toLocaleString()+'</small></div>').join(''):'<p class="muted">No messages yet. Start the conversation.</p>';
 const conversation=selected?'<div class="utility-card"><h2>'+safeText(selected.name||'Friend')+'</h2><div class="royal-message-list">'+messages+'</div><form id="royalChatForm" class="royal-form"><input name="message" maxlength="240" placeholder="Write a message…" required><button class="primary">SEND</button></form><p class="muted">Messages are limited to 240 characters and shared only with this accepted friend.</p></div>':'<div class="utility-card"><p class="muted">Choose a friend to open a private chat.</p></div>';
 setSection('chats',back+'<p class="kicker">PRIVATE MESSAGES</p><h1>Chats</h1><div class="utility-card"><h2>Your friends</h2>'+list+'</div>'+conversation);
}
function openFriendChat(uid){
 activeChatUid=uid;activeChatMessages=[];
 if(stopFriendChat){try{stopFriendChat();}catch{}stopFriendChat=null;}
 if(cloud&&uid)stopFriendChat=cloud.watchFriendMessages(uid,messages=>{activeChatMessages=messages;renderChats(lastFriends);});
 renderChats(lastFriends);
}
let lastFriends=[],lastRequests=[],lastChallenges=[],pendingChallengeGame="snake",friendPresence={},friendPresenceStops=new Map();
function stopFriendPresenceWatchers(){
 for(const stop of friendPresenceStops.values()){try{stop();}catch{}}
 friendPresenceStops.clear();friendPresence={};
}
function syncFriendPresence(friends){
 const ids=new Set(friends.map(friend=>friend.uid).filter(Boolean));
 for(const [uid,stop] of friendPresenceStops){if(!ids.has(uid)){try{stop();}catch{}friendPresenceStops.delete(uid);delete friendPresence[uid];}}
 for(const uid of ids){if(friendPresenceStops.has(uid))continue;
  const stop=cloud.watchPlayerPresence(uid,value=>{friendPresence[uid]=value||{};renderFriends(lastFriends,lastRequests,lastChallenges);});
  friendPresenceStops.set(uid,stop);
 }
}
function renderFriends(friends=[],requests=[],challenges=[]){
 const back='<button class="back-button" data-screen-target="home">← ARENA</button>';
 if(!signedInUser){setSection('friends',back+'<p class="kicker">YOUR CREW</p><h1>Friends &amp; challenges</h1><div class="utility-card"><h2>Sign in to connect</h2><p>Your friends list is shared across Snake &amp; Ladders, Chess and UNO.</p><button class="primary" data-screen-target="profile">SIGN IN / CREATE ACCOUNT</button></div>');return;}
 const requestHtml=requests.length?requests.map(r=>'<div class="royal-friend"><div><b>'+safeText(r.fromName||'Royal Arena player')+'</b><small>Friend request</small></div><button class="secondary" data-accept-request="'+safeText(r.id)+'" data-from="'+safeText(r.from)+'">ACCEPT</button></div>').join(''):'<p class="muted">No pending friend requests.</p>';
 const challengeHtml=challenges.length?challenges.map(x=>'<div class="royal-friend"><div><b>'+safeText(x.fromName||'Friend')+'</b><small>'+safeText(String(x.gameType||'snake').toUpperCase())+' challenge</small></div><button class="primary" data-accept-challenge="'+safeText(x.roomId||x.id)+'" data-game-type="'+safeText(x.gameType||'snake')+'">ACCEPT</button></div>').join(''):'<p class="muted">No incoming challenges.</p>';
 const friendHtml=friends.length?friends.map(f=>`<div class="royal-friend"><div><b>${safeText(f.name||'Arena player')}</b><small>${friendPresence[f.uid]?.online===true&&Date.now()-Number(friendPresence[f.uid]?.lastSeen||0)<120000?'● ONLINE':'OFFLINE'}</small></div><div class="royal-challenge"><select aria-label="Choose game" data-game-for="${safeText(f.uid)}"><option value="snake"${pendingChallengeGame==="snake"?" selected":""}>Snake &amp; Ladders</option><option value="chess"${pendingChallengeGame==="chess"?" selected":""}>Chess</option><option value="uno"${pendingChallengeGame==="uno"?" selected":""}>UNO</option></select><button class="primary" data-challenge-friend="${safeText(f.uid)}">CHALLENGE</button><button class="secondary" data-call-friend="${safeText(f.uid)}" data-friend-name="${safeText(f.name||'Friend')}">CALL</button></div></div>`).join(''):'<p class="muted">Your friends will appear here after they accept your request.</p>';
 setSection('friends',back+'<p class="kicker">YOUR CREW</p><h1>Friends &amp; challenges</h1><p class="muted">One shared friends list across all three games. Choose a friend first, then choose the game.</p><div class="utility-card"><h2>Find a player</h2><form id="royalFriendSearch" class="royal-form"><input name="term" placeholder="Player name or friend code" minlength="3" required><button class="primary">SEARCH PLAYERS</button></form><div id="friendSearchResults"></div></div><div class="utility-card"><h2>Friend requests</h2>'+requestHtml+'</div><div class="utility-card"><h2>Incoming challenges</h2>'+challengeHtml+'</div><div class="utility-card"><h2>Your friends · '+friends.length+'</h2>'+friendHtml+'</div>');
}
function renderRooms(){
 const back='<button class="back-button" data-screen-target="home">← ARENA</button>';
 if(!signedInUser){setSection('rooms',back+'<p class="kicker">PLAY TOGETHER</p><h1>Private rooms</h1><div class="utility-card"><p>Sign in to create or join a private match.</p><button class="primary" data-screen-target="profile">SIGN IN</button></div>');return;}
 setSection('rooms',back+'<p class="kicker">PLAY TOGETHER</p><h1>Private rooms</h1><div class="utility-card"><h2>Join with a room code</h2><p>Enter the six-character code shared by your friend: three letters followed by three numbers.</p><form id="royalJoinRoomForm" class="royal-form"><input name="code" aria-label="Private room code" placeholder="ABC123" minlength="6" maxlength="6" pattern="[A-Za-z]{3}[0-9]{3}" autocapitalize="characters" required><button class="primary">JOIN PRIVATE MATCH</button></form></div><div class="utility-card"><h2>Create a private match</h2><p>Open Friends, choose an accepted friend, then select Snake, Chess or UNO. Royal Arena will create a private room code automatically.</p><button class="secondary" data-screen-target="friends">CHOOSE A FRIEND</button></div>');
}
let newsCommentStops=[];
function renderNewsFeed(posts){
 newsCommentStops.forEach(stop=>{try{stop();}catch{}});newsCommentStops=[];
 const root=document.getElementById("royalNewsFeed");if(!root)return;
 const official={id:"official-update",name:"Royal Arena",headline:"Welcome to the Kingdom Feed",body:"Every match is a chance to rise. Start as a Fresher, earn experience through match placements, and climb the ranks.",at:0,official:true};
 const items=[official,...(Array.isArray(posts)?posts:[])].sort((a,b)=>Number(b.at||0)-Number(a.at||0));
 root.innerHTML=items.map(post=>{
  const id=safeText(post.id||"");const name=safeText(post.name||"Arena player");
  return '<article class="feed-post" data-news-post="'+id+'"><div class="feed-post-author"><span class="post-avatar">♙</span><div><b>'+name+'</b><small>'+(post.official?'Official arena update':new Date(Number(post.at)||Date.now()).toLocaleString())+'</small></div><span class="post-badge">NEWS</span></div><h3 class="news-post-headline">'+safeText(post.headline||"News")+'</h3><p>'+safeText(post.body||"")+'</p><div class="feed-post-actions"><span>ROYAL ARENA</span><button type="button" data-toggle-news-comments="'+id+'">◯ Comments</button></div><section class="news-comments" data-news-comments="'+id+'" hidden><h4>Comments</h4><div class="news-comment-list" data-news-comment-list="'+id+'"><p class="muted">Loading comments…</p></div><form class="royal-form" data-news-comment-form data-post-id="'+id+'"><input name="comment" maxlength="500" placeholder="Write a comment…" required><button class="primary">POST COMMENT</button></form></section></article>';
 }).join("");
 items.forEach(post=>{
  const id=post.id||"official-update",list=root.querySelector('[data-news-comment-list="'+CSS.escape(id)+'"]');
  if(!list)return;
  if(signedInUser&&cloud){
   const stop=cloud.watchFeedComments(id,comments=>{
    const target=root.querySelector('[data-news-comment-list="'+CSS.escape(id)+'"]');if(!target)return;
    target.innerHTML=comments.length?comments.map(item=>'<div class="royal-message"><b>'+safeText(item.name||"Player")+'</b><p>'+safeText(item.text)+'</p><small>'+new Date(Number(item.at)||Date.now()).toLocaleString()+'</small></div>').join(""):'<p class="muted">No comments yet. Start the conversation.</p>';
   });
   newsCommentStops.push(stop);
  }else list.innerHTML='<p class="muted">Sign in to view and join the discussion.</p>';
 });
}
document.addEventListener("click",event=>{
 const button=event.target.closest("[data-toggle-news-comments]");if(!button)return;
 const id=button.dataset.toggleNewsComments,section=document.querySelector('[data-news-comments="'+CSS.escape(id)+'"]');
 if(section)section.hidden=!section.hidden;
});
function initCloud(){
 cloud.authChanges(user=>{
  signedInUser=user||null;cloudProfile=null;adminEnabled=false;adminRole="none";lastFriends=[];stopFriendPresenceWatchers();activeChatUid=null;activeChatMessages=[];if(stopFriendChat){try{stopFriendChat();}catch{}stopFriendChat=null;}stopSocial();newsCommentStops.forEach(stop=>{try{stop();}catch{}});newsCommentStops=[];renderProfile();renderProgress();renderChats([]);renderRooms();
  if(user)cloud.getAdminOverview().then(access=>{adminEnabled=true;adminRole=access.role;renderProfile();}).catch(()=>{});
  if(user){
   socialStops.push(cloud.watchNewsPosts(posts=>renderNewsFeed(posts)));
   renderNewsFeed([]);
   let friends=[],requests=[],challenges=[];
   const refresh=()=>{lastFriends=friends;lastRequests=requests;lastChallenges=challenges;renderFriends(friends,requests,challenges);renderChats(friends);};
   socialStops.push(cloud.watchPlayerProfile(profile=>{cloudProfile=profile||{};renderProgress();if(!cloudProfile.friendCode&&signedInUser)cloud.ensureMyFriendCode().catch(error=>announce(error.message||'Could not assign your Friend Code.'));if(document.querySelector('.screen[data-screen="profile"].active'))renderProfile();}));
   socialStops.push(cloud.watchFriends(v=>{friends=v;syncFriendPresence(friends);refresh();}));
   socialStops.push(cloud.watchFriendRequests(v=>{requests=v;refresh();}));
   socialStops.push(cloud.watchChallenges(v=>{challenges=v;refresh();}));
  }else renderFriends();
 });
}
import('./firebase.js').then(module=>{cloud=module;initCloud();return import('./voice-calls.js');}).then(()=>{console.info('Royal Arena voice module loaded.');}).catch(error=>{console.warn('Royal Arena Firebase or voice module unavailable:',error);renderProfile();renderFriends();const status=document.getElementById('royalVoiceStatus');if(status)status.textContent='Voice calling could not start: '+(error.message||error);});
document.addEventListener('submit',async event=>{
 if(event.target.id==='royalNewsPostForm'){
  event.preventDefault();if(!cloud||!signedInUser){announce("Sign in to publish news.");return;}
  const form=event.target,button=form.querySelector("button");
  try{button.disabled=true;await cloud.createNewsPost(form.elements.headline.value,form.elements.body.value);form.reset();announce("Your news post has been published.");}
  catch(error){announce(error.message||"News post could not be published.");}
  finally{button.disabled=false;}
 }
 if(event.target.matches('[data-news-comment-form]')){
  event.preventDefault();if(!cloud||!signedInUser){announce("Sign in to comment.");return;}
  const form=event.target,button=form.querySelector("button"),postId=form.dataset.postId;
  try{button.disabled=true;await cloud.sendFeedComment(postId,form.elements.comment.value);form.reset();}
  catch(error){announce(error.message||"Comment could not be posted.");}
  finally{button.disabled=false;}
 }
 
 if(event.target.id==='royalJoinRoomForm'){
  event.preventDefault();if(!cloud||!signedInUser)return;
  const form=event.target,button=form.querySelector('button');
  try{
   button.disabled=true;
   const joined=await cloud.joinRoomByCode(new FormData(form).get('code'));
   window.dispatchEvent(new CustomEvent('royal:room',{detail:{roomId:joined.roomId,uid:signedInUser.uid,name:signedInUser.displayName||'Player'}}));
   if(joined.gameType==='snake')activateOnlineSnake(joined.roomId);
   else activateOnlineBoardGame(joined.roomId,joined.gameType);
   announce('Joined the private '+joined.gameType.toUpperCase()+' match.');
  }catch(error){announce(error.message||'Could not join that private room.');}
  finally{button.disabled=false;}
 }
 if(event.target.id==='royalUsernameForm'){
  event.preventDefault();if(!cloud||!signedInUser)return;
  const form=event.target,button=form.querySelector('button'),name=new FormData(form).get('username');
  try{button.disabled=true;await cloud.updateUsername(name);if(cloudProfile)cloudProfile.name=String(name).trim().replace(/\\s+/g," ");renderProfile();announce('Your unique username has been saved.');}
  catch(error){announce(error.message||'That username could not be saved.');}
  finally{button.disabled=false;}
 }
 if(event.target.id==='royalAuthForm'){
  event.preventDefault();if(!cloud)return;
  const form=event.target,data=new FormData(form),button=event.submitter,feedback=document.getElementById('authFeedback');
  try{if(feedback)feedback.textContent='Connecting securely…';if(button?.value==='register')await cloud.register(data.get('email'),data.get('password'),data.get('playerName'));else await cloud.signIn(data.get('email'),data.get('password'));renderProfile();announce('Account action completed.');}
  catch(error){if(feedback)feedback.textContent=error.message||'Could not complete account action.';if(signedInUser){renderProfile();announce(error.message||'Account created. Please choose an available username.');}}
 }
 if(event.target.id==='royalAdminChatForm'){
  event.preventDefault();const playerUid=window.__royalAdminChatPlayer;if(!playerUid)return;
  const data=new FormData(event.target);
  try{await cloud.sendAdminMessage(signedInUser.uid,playerUid,data.get('message'));await openAdminChat(playerUid,window.__royalAdminChatName||'Player');}
  catch(error){announce(error.message||'Admin message could not be sent.');}
 }
 if(event.target.id==='royalAdminRoleForm'){
  event.preventDefault();if(!cloud||adminRole!=='super')return;
  const data=new FormData(event.target);
  try{await cloud.setAdminRole(data.get('email'),data.get('action'));announce('Administrator role updated.');await openAdminPanel();}
  catch(error){announce(error.message||'Role change failed.');}
 }
 if(event.target.id==='royalChatForm'){
  event.preventDefault();if(!cloud||!activeChatUid)return;
  const form=event.target,field=form.elements.message,button=form.querySelector('button');
  try{button.disabled=true;await cloud.sendFriendMessage(activeChatUid,field.value);field.value='';}
  catch(error){announce(error.message||'Message could not be sent.');}
  finally{button.disabled=false;}
 }
 if(event.target.id==='royalFriendSearch'){
  event.preventDefault();if(!cloud)return;
  const results=document.getElementById('friendSearchResults'),term=new FormData(event.target).get('term');
  try{const players=await cloud.searchPlayers(term);results.innerHTML=players.length?players.map(p=>'<div class="royal-friend"><div><b>'+safeText(p.name)+'</b><small>Code '+safeText(p.friendCode)+'</small></div><button class="secondary" data-add-friend="'+safeText(p.uid)+'" data-player-name="'+safeText(p.name)+'">ADD</button></div>').join(''):'<p class="muted">No matching players found.</p>';}
  catch(error){results.textContent=error.message;}
 }
});
document.addEventListener('click',async event=>{
 const add=event.target.closest('[data-add-friend]'),accept=event.target.closest('[data-accept-request]'),challenge=event.target.closest('[data-challenge-friend]'),challengeGame=event.target.closest('[data-challenge-game]'),openChat=event.target.closest('[data-open-chat]'),revokeAdmin=event.target.closest('[data-revoke-admin]'),callFriend=event.target.closest('[data-call-friend]'),acceptChallenge=event.target.closest('[data-accept-challenge]'),adminCall=event.target.closest('[data-admin-call]'),adminMessage=event.target.closest('[data-admin-message]');
 try{

  const copyCode=event.target.closest('[data-copy-friend-code]');
  if(copyCode){const code=cloudProfile?.friendCode||"";if(!code)throw new Error("Your friend code is not available yet.");await navigator.clipboard.writeText(code);announce("Friend code copied.");}
  if(event.target.closest('[data-feed-comments]')){const panel=document.getElementById("feedCommentsPanel");if(panel){panel.hidden=false;panel.scrollIntoView({behavior:"smooth",block:"nearest"});}}
 
  if(challengeGame){
   const game=challengeGame.dataset.challengeGame;
   if(!["snake","chess","uno"].includes(game))throw new Error("Choose a supported Royal Arena game.");
   pendingChallengeGame=game;
   if(!signedInUser){showScreen("profile");announce("Sign in first, then choose a friend to challenge.");}
   else{renderFriends(lastFriends,lastRequests,lastChallenges);showScreen("friends");}
  }
  if(adminCall){if(typeof window.royalVoiceCallFriend!=='function'||typeof window.__royalAdminCallPlayer!=='function')throw new Error('Admin calling is still starting.');await window.__royalAdminCallPlayer(adminCall.dataset.adminCall,adminCall.dataset.adminName||'Player');showScreen('call');}
  if(adminMessage){window.__royalAdminChatPlayer=adminMessage.dataset.adminMessage;window.__royalAdminChatName=adminMessage.dataset.adminName||'Player';await openAdminChat(window.__royalAdminChatPlayer,window.__royalAdminChatName);}
  if(acceptChallenge){
   const joined=await cloud.acceptBoardGameChallenge(acceptChallenge.dataset.acceptChallenge,acceptChallenge.dataset.gameType);
   window.dispatchEvent(new CustomEvent('royal:room',{detail:{roomId:joined.roomId,uid:signedInUser.uid,name:signedInUser.displayName||'Player'}}));
   if(joined.gameType==='snake')activateOnlineSnake(joined.roomId);
   else if(joined.gameType==='chess'||joined.gameType==='uno')activateOnlineBoardGame(joined.roomId,joined.gameType);
   else announce('The selected online game is not supported.');
   if(joined.code)announce('Private room code: '+joined.code);
  }
  if(callFriend){if(typeof window.royalVoiceCallFriend!=='function')throw new Error('Voice calling is still starting. Please try again.');await window.royalVoiceCallFriend(callFriend.dataset.callFriend,callFriend.dataset.friendName||'Friend');showScreen('call');}
  if(event.target.closest('[data-open-admin]'))await openAdminPanel();
  if(revokeAdmin&&adminRole==='super'){await cloud.setAdminRole(revokeAdmin.dataset.revokeAdmin,'revoke');await openAdminPanel();}
  if(openChat)openFriendChat(openChat.dataset.openChat);
  if(add){await cloud.sendFriendRequest({uid:add.dataset.addFriend,name:add.dataset.playerName});add.disabled=true;add.textContent='SENT';}
  if(accept){await cloud.acceptFriendRequest({id:accept.dataset.acceptRequest,from:accept.dataset.from});accept.disabled=true;accept.textContent='ACCEPTED';}
  if(challenge){const select=document.querySelector('[data-game-for="'+challenge.dataset.challengeFriend+'"]');const game=select?.value||pendingChallengeGame||'snake';pendingChallengeGame=game;const sent=await cloud.sendBoardGameChallenge(challenge.dataset.challengeFriend,game);window.dispatchEvent(new CustomEvent('royal:room',{detail:{roomId:sent.roomId,uid:signedInUser.uid,name:signedInUser.displayName||'Player'}}));if(game==='snake')activateOnlineSnake(sent.roomId);else if(game==='chess'||game==='uno')activateOnlineBoardGame(sent.roomId,game);announce('Private room code: '+sent.code);}
  if(event.target.closest('#royalSignOut'))await cloud.signOut();
 }catch(error){announce(error.message||'That action could not be completed.');}
});
