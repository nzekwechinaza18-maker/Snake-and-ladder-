import {createSnakeGame,rollSnake,createUnoGame,playUno,drawUno,canPlayUno,createChessGame,chessLegalMoves,moveChess,chessPieceSymbol} from "./engines.js";
const screens=[...document.querySelectorAll(".screen")],nav=[...document.querySelectorAll("[data-screen-target]")];
function showScreen(name){screens.forEach(s=>s.classList.toggle("active",s.dataset.screen===name));nav.forEach(n=>n.classList.toggle("selected",n.dataset.screenTarget===name));window.scrollTo({top:0,behavior:"instant"});}
nav.forEach(el=>el.addEventListener("click",()=>showScreen(el.dataset.screenTarget)));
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
let selectedPlayers=2;\nconst playerNames=["You","Rival","Challenger 3","Challenger 4"];\nlet snake=createSnakeGame(playerNames.slice(0,selectedPlayers));
function renderSnake(){const track=document.getElementById("snakeTrack");track.innerHTML="";for(let n=100;n>=1;n--){const cell=document.createElement("div");cell.className="track-cell";cell.textContent=n;snake.positions.forEach((pos,i)=>{if(pos===n){const token=document.createElement("i");token.className="token token-"+i;token.textContent=i?"R":"Y";cell.append(token);}});track.append(cell);}document.getElementById("snakeTurn").textContent=snake.finished?snake.names[snake.winner]+" wins":snake.names[snake.turn]+"'s turn";document.getElementById("snakeMessage").textContent=snake.history.length?("Last roll: "+snake.lastRoll+". "+(snake.history.at(-1).kind==="snake"?"A snake sent the token down.":snake.history.at(-1).kind==="ladder"?"A ladder moved the token up.":"Token moved.")):"Roll to move. First to 100 wins.";}
document.getElementById("rollDice").addEventListener("click",()=>{if(snake.finished)return;const mover=snake.turn;snake=rollSnake(snake);document.getElementById("diceValue").textContent=snake.lastRoll;if(mover===0&&!snake.finished){setTimeout(()=>{if(!snake.finished){snake=rollSnake(snake);document.getElementById("diceValue").textContent=snake.lastRoll;renderSnake();}},500);}renderSnake();});
document.getElementById("resetSnake").addEventListener("click",()=>{snake=createSnakeGame(["You","Rival"]);document.getElementById("diceValue").textContent="—";renderSnake();});renderSnake();
let chess=createChessGame(),chessPick=null;
function renderChess(){const board=document.getElementById("chessBoard");board.innerHTML="";for(let r=0;r<8;r++)for(let c=0;c<8;c++){const sq=document.createElement("button"),piece=chess.board[r][c];sq.className="chess-square "+((r+c)%2?"dark":"light");sq.type="button";sq.textContent=chessPieceSymbol(piece);sq.setAttribute("aria-label",FILES[c]+(8-r)+(piece?" "+piece:""));if(chessPick&&chessPick[0]===r&&chessPick[1]===c)sq.classList.add("picked");if(chessPick&&chess.legal.some(([x,y])=>x===r&&y===c))sq.classList.add("legal");sq.addEventListener("click",()=>clickChess(r,c));board.append(sq);}document.getElementById("chessStatus").textContent=chess.status;}
const FILES="abcdefgh";
function clickChess(r,c){if(chessPick&&chess.legal.some(([x,y])=>x===r&&y===c)){chess=moveChess(chess,chessPick,[r,c]);chessPick=null;}else if(chess.board[r][c]?.[0]===chess.turn){chessPick=[r,c];chess={...chess,selected:[r,c],legal:chessLegalMoves(chess,r,c)};}else{chessPick=null;chess={...chess,legal:[]};}renderChess();}
document.getElementById("resetChess").addEventListener("click",()=>{chess=createChessGame();chessPick=null;renderChess();});renderChess();
let uno=createUnoGame(["You","Rival"]);
function renderUno(){const top=uno.discard.at(-1),topEl=document.getElementById("unoTopCard");topEl.className="uno-card "+top.color;topEl.textContent=top.value.toUpperCase();document.getElementById("unoOpponentCount").textContent=uno.hands[1].length;document.getElementById("unoStatus").textContent=uno.finished?(uno.winner===0?"You win!":"Opponent wins"):(uno.turn===0?"Your turn":"Opponent's turn");document.getElementById("unoMessage").textContent=uno.message;const hand=document.getElementById("unoHand");hand.innerHTML="";uno.hands[0].forEach((card,i)=>{const b=document.createElement("button");b.className="uno-card "+card.color;b.textContent=card.value.toUpperCase();b.disabled=uno.turn!==0||!canPlayUno(card,top,uno.chosenColor)||uno.finished;b.addEventListener("click",()=>playCard(i));hand.append(b);});}
function playCard(i){try{const card=uno.hands[0][i];uno=playUno(uno,i,card.color==="wild"?"blue":card.color);if(!uno.finished&&uno.turn===1)setTimeout(opponentTurn,500);renderUno();}catch(e){document.getElementById("unoMessage").textContent=e.message;}}
function opponentTurn(){if(uno.finished||uno.turn!==1)return;const top=uno.discard.at(-1),i=uno.hands[1].findIndex(c=>canPlayUno(c,top,uno.chosenColor));if(i<0){uno=drawUno(uno,1);}else{const card=uno.hands[1][i];const counts=["red","blue","green","yellow"].map(color=>uno.hands[1].filter(c=>c.color===color).length);const wildColor=["red","blue","green","yellow"][counts.indexOf(Math.max(...counts))];uno=playUno(uno,i,card.color==="wild"?wildColor:card.color,1);}renderUno();}
document.getElementById("drawUno").addEventListener("click",()=>{try{uno=drawUno(uno);if(uno.turn===1)setTimeout(opponentTurn,500);renderUno();}catch(e){document.getElementById("unoMessage").textContent=e.message;}});
document.getElementById("newUno").addEventListener("click",()=>{uno=createUnoGame(["You","Rival"]);renderUno();});renderUno();

/* Local setup selectors: these only change the visible selected option. */
document.querySelectorAll("[data-select-group]").forEach(group=>{
 group.querySelectorAll("[data-choice]").forEach(choice=>{
  choice.addEventListener("click",()=>{
   group.querySelectorAll("[data-choice]").forEach(item=>item.classList.remove("selected"));
   choice.classList.add("selected");
  });
 });
});
