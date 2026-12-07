import {SNAKES,LADDERS,POWERUPS,createSnakeGame,rollSnake,createUnoGame,playUno,drawUno,canPlayUno,createChessGame,chessLegalMoves,moveChess,chessPieceSymbol} from "./engines.js";
const screens=[...document.querySelectorAll(".screen")],nav=[...document.querySelectorAll("[data-screen-target]")];
function showScreen(name){screens.forEach(s=>s.classList.toggle("active",s.dataset.screen===name));nav.forEach(n=>n.classList.toggle("selected",n.dataset.screenTarget===name));window.scrollTo({top:0,behavior:"instant"});}
nav.forEach(el=>el.addEventListener("click",()=>showScreen(el.dataset.screenTarget)));
document.querySelectorAll('[data-screen-target="arena"]').forEach(el=>el.addEventListener("click",()=>showScreen("arena")));
const rankBands=[["Fresher",0,200],["Beta",200,500],["Alpha",500,1000],["Elite",1000,2000],["Grandmaster",2000,3000],["Legend",3000,Infinity]];
function readXp(){try{return JSON.parse(localStorage.getItem("royalArenaProgress")||'{"xp":0,"history":[]}');}catch{return {xp:0,history:[]};}}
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
function renderSnake(){
 const track=document.getElementById("snakeTrack");track.innerHTML="";
 for(let row=9;row>=0;row--){for(let col=0;col<10;col++){
  const n=row*10+(row%2?10-col:col+1);
  const cell=document.createElement("div");cell.className="track-cell";cell.textContent=n;
  if(SNAKES[n]){cell.classList.add("snake-start");cell.title="Snake to "+SNAKES[n];}
  if(LADDERS[n]){cell.classList.add("ladder-start");cell.title="Ladder to "+LADDERS[n];}if((snake.remainingPowerups||POWERUPS).includes(n)){cell.classList.add("powerup-start");cell.title="Power-up: move forward three squares";}
  snake.positions.forEach((pos,i)=>{if(pos===n){const token=document.createElement("i");token.className="token token-"+i;token.textContent=i?"P"+(i+1):"Y";cell.append(token);}});
  track.append(cell);
 }}
 document.getElementById("snakeTurn").textContent=snake.finished?snake.names[snake.winner]+" wins":snake.names[snake.turn]+"'s turn";
 document.getElementById("snakeMessage").textContent=snake.history.length?("Last roll: "+snake.lastRoll+". "+(snake.history.at(-1).kind==="snake"?"A snake sent the token down.":snake.history.at(-1).kind==="ladder"?"A ladder moved the token up.":snake.history.at(-1).kind==="powerup"?"Power-up collected! Move forward three squares.":"Token moved.")):"Roll to move. First to 100 wins.";
}
function runCpuTurns(){
 if(snake.finished||snake.turn===0){renderSnake();return;}
 setTimeout(()=>{if(!snake.finished&&snake.turn!==0){snake=rollSnake(snake);document.getElementById("diceValue").textContent=snake.lastRoll;renderSnake();runCpuTurns();}},420);
}
document.getElementById("rollDice").addEventListener("click",()=>{
 if(snake.finished||snake.turn!==0)return;
 snake=rollSnake(snake);document.getElementById("diceValue").textContent=snake.lastRoll;renderSnake();runCpuTurns();
});
document.getElementById("resetSnake").addEventListener("click",()=>{
 snake=createSnakeGame(playerNames.slice(0,selectedPlayers));document.getElementById("diceValue").textContent="—";renderSnake();
});
renderSnake();
let chess=createChessGame(),chessPick=null,chessFlipped=false;
function renderChess(){const board=document.getElementById("chessBoard");board.innerHTML="";const ranks=chessFlipped?[7,6,5,4,3,2,1,0]:[0,1,2,3,4,5,6,7],files=chessFlipped?[7,6,5,4,3,2,1,0]:[0,1,2,3,4,5,6,7];for(const r of ranks)for(const c of files){const sq=document.createElement("button"),piece=chess.board[r][c];sq.className="chess-square "+((r+c)%2?"dark":"light");sq.type="button";sq.textContent=chessPieceSymbol(piece);sq.setAttribute("aria-label",FILES[c]+(8-r)+(piece?" "+piece:""));if(chessPick&&chessPick[0]===r&&chessPick[1]===c)sq.classList.add("picked");if(chessPick&&chess.legal.some(([x,y])=>x===r&&y===c))sq.classList.add("legal");sq.addEventListener("click",()=>clickChess(r,c));board.append(sq);}document.getElementById("chessStatus").textContent=chess.status;}
const FILES="abcdefgh";
function runChessCpu(){
 if(chess.turn!=="b"||chess.status.includes("wins")||chess.status.includes("Draw"))return;
 const moves=[];
 chess.board.forEach((row,r)=>row.forEach((piece,c)=>{if(piece?.[0]==="b")chessLegalMoves(chess,r,c).forEach(to=>moves.push({from:[r,c],to}));}));
 if(!moves.length)return;
 const captureMoves=moves.filter(m=>chess.board[m.to[0]][m.to[1]]);
 const chosen=(captureMoves.length?captureMoves:moves)[Math.floor(Math.random()*(captureMoves.length?captureMoves.length:moves.length))];
 chess=moveChess(chess,chosen.from,chosen.to);chessPick=null;renderChess();
}
function clickChess(r,c){
 if(chess.turn!=="w")return;
 if(chessPick&&chess.legal.some(([x,y])=>x===r&&y===c)){
  chess=moveChess(chess,chessPick,[r,c]);chessPick=null;renderChess();
  if(chess.turn==="b")setTimeout(runChessCpu,450);
 }else if(chess.board[r][c]?.[0]===chess.turn){
  chessPick=[r,c];chess={...chess,selected:[r,c],legal:chessLegalMoves(chess,r,c)};renderChess();
 }else{chessPick=null;chess={...chess,legal:[]};renderChess();}
}
document.getElementById("resetChess").addEventListener("click",()=>{chess=createChessGame();chessPick=null;chessFlipped=false;renderChess();});document.getElementById("flipChess").addEventListener("click",()=>{chessFlipped=!chessFlipped;chessPick=null;chess={...chess,legal:[]};renderChess();});renderChess();
let uno=createUnoGame(["You","Rival"]);
function renderUno(){const top=uno.discard.at(-1),topEl=document.getElementById("unoTopCard");topEl.className="uno-card "+top.color;topEl.textContent=top.value.toUpperCase();document.getElementById("unoOpponentCount").textContent=uno.hands[1].length;document.getElementById("unoStatus").textContent=uno.finished?(uno.winner===0?"You win!":"Opponent wins"):(uno.turn===0?"Your turn":"Opponent's turn");document.getElementById("unoMessage").textContent=uno.message;const hand=document.getElementById("unoHand");hand.innerHTML="";uno.hands[0].forEach((card,i)=>{const b=document.createElement("button");b.className="uno-card "+card.color;b.textContent=card.value.toUpperCase();b.disabled=uno.turn!==0||!canPlayUno(card,top,uno.chosenColor)||uno.finished;b.addEventListener("click",()=>playCard(i));hand.append(b);});}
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
   try{uno=playUno(uno,i,colour);renderUno();if(!uno.finished&&uno.turn===1)setTimeout(opponentTurn,500);}
   catch(e){document.getElementById("unoMessage").textContent=e.message;renderUno();}
  };
  if(card.color==="wild")chooseUnoColour(commit);else commit(card.color);
 }catch(e){document.getElementById("unoMessage").textContent=e.message;}
}
function opponentTurn(){if(uno.finished||uno.turn!==1)return;const top=uno.discard.at(-1),i=uno.hands[1].findIndex(c=>canPlayUno(c,top,uno.chosenColor));if(i<0){uno=drawUno(uno,1);}else{const card=uno.hands[1][i];const counts=["red","blue","green","yellow"].map(color=>uno.hands[1].filter(c=>c.color===color).length);const wildColor=["red","blue","green","yellow"][counts.indexOf(Math.max(...counts))];uno=playUno(uno,i,card.color==="wild"?wildColor:card.color,1);}renderUno();}
document.getElementById("drawUno").addEventListener("click",()=>{try{uno=drawUno(uno);if(uno.turn===1)setTimeout(opponentTurn,500);renderUno();}catch(e){document.getElementById("unoMessage").textContent=e.message;}});
document.getElementById("newUno").addEventListener("click",()=>{uno=createUnoGame(["You","Rival"]);renderUno();});renderUno();

/* Player-count and board selections for the reference-led setup. */
document.querySelectorAll("[data-select-group]").forEach(group=>{
 group.querySelectorAll("[data-choice]").forEach(choice=>{
  choice.addEventListener("click",()=>{
   group.querySelectorAll("[data-choice]").forEach(item=>item.classList.remove("selected"));
   choice.classList.add("selected");
   if(group.dataset.selectGroup==="players"){
    selectedPlayers=Number(choice.dataset.choice);
    snake=createSnakeGame(playerNames.slice(0,selectedPlayers));
    document.getElementById("diceValue").textContent="—";
    const playerArea=document.getElementById("setupPlayers");playerArea.innerHTML="";
    playerNames.slice(0,selectedPlayers).forEach((name,index)=>{const row=document.createElement("div");row.className="setup-player-row";const dot=document.createElement("span");dot.className="setup-dot"+(index%2?" blue-dot":"");const details=document.createElement("div");const title=document.createElement("b");title.textContent=name.toUpperCase();const sub=document.createElement("small");sub.textContent=index===0?"Player one":"Local CPU opponent";details.append(title,sub);const role=document.createElement("span");role.className="setup-role";role.textContent=index===0?"HUMAN":"CPU";row.append(dot,details,role);playerArea.append(row);});
    renderSnake();
    announce("Practice setup changed to "+selectedPlayers+" players. Other players are local CPU opponents.");
   }
  });
 });
});

/* Persist device preferences. Music and SFX controls are preference-only until their audio engine is built. */
const preferenceDefaults={sfx:true,music:false,autoGraphics:true,dark:true};
let preferences={...preferenceDefaults};
try{preferences={...preferences,...JSON.parse(localStorage.getItem("royalArenaPreferences")||"{}")};}catch{}
function applyPreferences(){
 document.body.classList.toggle("light-arena",!preferences.dark);
 document.body.dataset.graphics=preferences.autoGraphics?"lightweight":"standard";
 document.querySelectorAll("[data-setting]").forEach(input=>{input.checked=!!preferences[input.dataset.setting];});
}
function savePreferences(){try{localStorage.setItem("royalArenaPreferences",JSON.stringify(preferences));}catch{}}
document.querySelectorAll("[data-setting]").forEach(input=>input.addEventListener("change",()=>{
 preferences[input.dataset.setting]=input.checked;savePreferences();applyPreferences();
 if(input.dataset.setting==="music"&&input.checked)announce("Music playback is not connected yet. Your preference has been saved.");
 else if(input.dataset.setting==="sfx"&&input.checked)announce("Sound effects will be available when the audio engine is added.");
 else announce("Your setting has been saved on this device.");
}));
applyPreferences();
