// Royal Arena local practice engines. No network or account state is implied here.
export const SNAKES={17:7,54:34,62:19,64:60,87:24,93:73,95:75,99:78,16:6,47:26,49:11,56:53,61:18,89:68,92:51};
export const LADDERS={4:14,9:31,20:38,28:84,40:59,51:67,63:81,71:91,8:30,21:42,36:44,43:62,50:69,66:87,80:99};
export const POWERUPS=[12,25,46,68,82];
export function createSnakeGame(names=["You","Player 2"]){return {positions:names.map(()=>0),names:[...names],turn:0,finished:false,winner:null,lastRoll:null,history:[],remainingPowerups:[...POWERUPS]};}
export function rollSnake(state,value=Math.floor(Math.random()*6)+1){
 if(state.finished) return state;
 if(!Number.isInteger(value)||value<1||value>6) throw new RangeError("Dice must be 1–6");
 const next={...state,positions:[...state.positions],history:[...state.history],remainingPowerups:[...(state.remainingPowerups||POWERUPS)],lastRoll:value};
 const from=next.positions[next.turn],landing=from+value;
 let to=landing<=100?landing:from,kind="move";
 // An overshoot leaves the token on its current square; do not retrigger a snake or ladder there.
 if(landing<=100){
  if(to in SNAKES){to=SNAKES[to];kind="snake";}
  else if(to in LADDERS){to=LADDERS[to];kind="ladder";}
  const powerIndex=next.remainingPowerups.indexOf(to);
  if(powerIndex>=0){next.remainingPowerups.splice(powerIndex,1);to=Math.min(100,to+3);kind="powerup";}
 }
 next.positions[next.turn]=to;
 next.history.push({player:next.turn,roll:value,from,to,kind});
 if(to===100){next.finished=true;next.winner=next.turn;}
 else next.turn=(next.turn+1)%next.positions.length;
 return next;
}
const COLORS=["red","yellow","green","blue"];
export function createUnoDeck(shuffle=true,random=Math.random){
 const deck=[];
 for(const color of COLORS){deck.push({color,value:"0"});for(let n=1;n<=9;n++)for(let i=0;i<2;i++)deck.push({color,value:String(n)});for(const value of ["skip","reverse","draw2"])for(let i=0;i<2;i++)deck.push({color,value});}
 for(let i=0;i<4;i++){deck.push({color:"wild",value:"wild"},{color:"wild",value:"wild4"});}
 if(shuffle)for(let i=deck.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
 return deck;
}
function refillUno(g){
 if(g.drawPile.length)return;
 if(g.discard.length<=1)return;
 const top=g.discard.pop(),pool=g.discard.splice(0);
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 g.drawPile=pool;g.discard=[top];
}
function drawCards(g,player,count){
 const drawn=[];
 for(let i=0;i<count;i++){refillUno(g);const card=g.drawPile.pop();if(!card)break;g.hands[player].push(card);drawn.push(card);}
 return drawn;
}
export function createUnoGame(names=["You","Player 2"],random=Math.random){
 if(!Array.isArray(names)||names.length<2||names.length>4)throw new RangeError("UNO needs two to four players");
 const deck=createUnoDeck(true,random),hands=names.map(()=>deck.splice(0,7));
 let first=deck.pop();
 while(first&&(first.color==="wild"||["skip","reverse","draw2"].includes(first.value))){deck.unshift(first);first=deck.pop();}
 if(!first)throw new Error("Could not deal the opening UNO card");
 return {names:[...names],hands,drawPile:deck,discard:[first],turn:0,direction:1,chosenColor:first.color,finished:false,winner:null,message:"Your turn",drawPending:0,drawnCard:false,drawnCardIndex:null,unoCalled:{},unoWindow:null,pendingWild4:null};
}
export function canPlayUno(card,top,chosenColor,hand=[]){
 if(!card||!top)return false;
 // Wild Draw Four remains playable as a bluff; playUno records whether it was illegal so the next player can challenge it.
 return card.color==="wild"||card.color===chosenColor||card.value===top.value;
}
function advanceUno(g,steps=1){g.turn=(g.turn+g.direction*steps+g.hands.length*steps)%g.hands.length;g.drawnCard=false;g.drawnCardIndex=null;}
function finishUno(g,player){
 if(g.hands[player].length===0){g.finished=true;g.winner=player;g.message=(player===0?"You win!":g.names[player]+" wins!");return true;}
 return false;
}
export function playUno(state,cardIndex,chosenColor,player=state.turn){
 const g={...state,hands:state.hands.map(h=>[...h]),drawPile:[...state.drawPile],discard:[...state.discard],unoCalled:{...(state.unoCalled||{})},unoWindow:state.unoWindow?{...state.unoWindow}:null,pendingWild4:state.pendingWild4?{...state.pendingWild4}:null};
 if(g.finished||g.turn!==player)throw new Error("It is not your turn");
 if(g.drawPending)throw new Error("Draw the penalty cards before playing");
 const hand=g.hands[player],card=hand[cardIndex];if(!card)throw new RangeError("Card not found");
 if(g.drawnCard&&cardIndex!==g.drawnCardIndex)throw new Error("After drawing, you may only play the card you just drew");
 const top=g.discard.at(-1),activeColor=g.chosenColor;if(!canPlayUno(card,top,activeColor,hand))throw new Error(card.value==="wild4"?"Wild Draw Four is only legal when you have no card of the active colour":"That card cannot be played");
 if(card.color==="wild"&&!COLORS.includes(chosenColor))throw new Error("Choose a colour for a wild card");
 hand.splice(cardIndex,1);g.discard.push(card);g.chosenColor=card.color==="wild"?chosenColor:card.color;g.drawnCard=false;g.drawnCardIndex=null;
 if(finishUno(g,player))return g;
 const count=hand.length;
 if(count===1&&!g.unoCalled[player])g.unoWindow={player,catcher:null};
 else g.unoWindow=null;
 let skip=0,draw=0;
 if(card.value==="skip")skip=1;
 if(card.value==="reverse"){g.direction*=-1;if(g.hands.length===2)skip=1;}
 if(card.value==="draw2"){draw=2;skip=1;}
 if(card.value==="wild4"){draw=4;skip=1;g.pendingWild4={offender:player,challenger:null,illegal:hand.some(c=>c.color===activeColor)};}
 let next=(player+g.direction+g.hands.length)%g.hands.length;
 if(draw){g.drawPending=draw;g.turn=next;}
 else {if(skip)next=(next+g.direction+g.hands.length)%g.hands.length;g.turn=next;}
 g.message=count===1?"UNO! One card remaining":"Card played";
 return g;
}
export function drawUno(state,player=state.turn){
 const g={...state,hands:state.hands.map(h=>[...h]),drawPile:[...state.drawPile],discard:[...state.discard]};
 if(g.finished||g.turn!==player)throw new Error("It is not your turn");
 if(g.drawPending){const penalty=g.drawPending;drawCards(g,player,penalty);g.drawPending=0;advanceUno(g);g.message="Penalty cards drawn";return g;}
 if(g.drawnCard)throw new Error("You have already drawn. Play that card or pass");
 const cards=drawCards(g,player,1);
 if(!cards.length){advanceUno(g);g.message="No cards remain to draw";return g;}
 g.drawnCard=true;g.drawnCardIndex=g.hands[player].length-1;g.message="You drew one card. Play it if possible, or pass";
 return g;
}
export function passUno(state,player=state.turn){
 const g={...state,hands:state.hands.map(h=>[...h]),drawPile:[...state.drawPile],discard:[...state.discard]};
 if(g.finished||g.turn!==player)throw new Error("It is not your turn");
 if(!g.drawnCard)throw new Error("You must draw before passing");
 advanceUno(g);g.message="Turn passed";return g;
}
export function callUno(state,player=state.unoWindow?.player??state.turn){
 const g={...state,unoCalled:{...(state.unoCalled||{})}};
 if(g.finished||!g.unoWindow||g.unoWindow.player!==player)throw new Error("There is no UNO call to make");
 g.unoCalled[player]=true;g.unoWindow=null;g.message="UNO called!";return g;
}
export function catchUno(state,catcher=state.turn){
 const g={...state,hands:state.hands.map(h=>[...h]),drawPile:[...state.drawPile],discard:[...state.discard]};
 if(g.finished||!g.unoWindow||g.unoWindow.player===catcher)throw new Error("There is no player to catch");
 const offender=g.unoWindow.player;
 if(g.hands[offender].length!==1)throw new Error("The UNO catch window has closed");
 drawCards(g,offender,2);g.unoWindow=null;g.message=g.names[offender]+" failed to call UNO and drew two cards";return g;
}
export function challengeWildFour(state,challenger=state.turn){
 const g={...state,hands:state.hands.map(h=>[...h]),drawPile:[...state.drawPile],discard:[...state.discard],pendingWild4:state.pendingWild4?{...state.pendingWild4}:null};
 const pending=g.pendingWild4;
 if(!pending||pending.offender===challenger||g.turn!==challenger)throw new Error("There is no Wild Draw Four challenge available");
 if(pending.illegal){drawCards(g,pending.offender,4);g.turn=pending.offender;g.drawPending=0;g.message="Challenge successful. The player who used Wild Draw Four draws four cards";}
 else{drawCards(g,challenger,6);advanceUno(g);g.message="Challenge failed. You draw six cards and lose your turn";}
 g.pendingWild4=null;return g;
}
export function createChessGame(){const state={board:[["bR","bN","bB","bQ","bK","bB","bN","bR"],Array(8).fill("bP"),...Array.from({length:4},()=>Array(8).fill(null)),Array(8).fill("wP"),["wR","wN","wB","wQ","wK","wB","wN","wR"]],turn:"w",selected:null,legal:[],history:[],status:"White to move",castling:{wK:true,wQ:true,bK:true,bQ:true},enPassant:null,halfmoveClock:0,positionCounts:{},finished:false};state.positionCounts[chessPositionKey(state)]=1;return state;}
function chessPositionKey(g){return g.board.map(row=>row.map(p=>p||"--").join(",")).join("/")+"|"+g.turn+"|"+Object.keys(g.castling||{}).filter(k=>g.castling[k]).sort().join(",")+"|"+(g.enPassant?g.enPassant.join(","):"-");}
function insufficientChessMaterial(board){const pieces=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=board[r][c];if(p&&p[1]!=="K")pieces.push({piece:p,square:(r+c)%2});}if(!pieces.length)return true;if(pieces.length===1&&["B","N"].includes(pieces[0].piece[1]))return true;if(pieces.every(x=>x.piece[1]==="B")&&new Set(pieces.map(x=>x.square)).size===1)return true;return false;}
const inside=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const colorOf=p=>p?.[0],typeOf=p=>p?.[1];
function attacked(b,r,c,by){
 const pawnDir=by==="w"?-1:1;
 for(const dc of [-1,1])if(inside(r-pawnDir,c+dc)&&b[r-pawnDir][c+dc]===by+"P")return true;
 for(const [dr,dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]])if(inside(r+dr,c+dc)&&b[r+dr][c+dc]===by+"N")return true;
 for(const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]){let rr=r+dr,cc=c+dc,dist=1;while(inside(rr,cc)){const p=b[rr][cc];if(p){if(colorOf(p)===by&&(typeOf(p)==="Q"||(dist===1&&typeOf(p)==="K")||((dr===0||dc===0)&&typeOf(p)==="R")||((dr!==0&&dc!==0)&&typeOf(p)==="B")))return true;break;}rr+=dr;cc+=dc;dist++;}}
 return false;
}
function kingPos(b,color){for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(b[r][c]===color+"K")return [r,c];return null;}
function inCheck(b,color){const k=kingPos(b,color);return !k||attacked(b,k[0],k[1],color==="w"?"b":"w");}
function pseudoMoves(g,r,c){
 const b=g.board,p=b[r][c],color=colorOf(p),type=typeOf(p),out=[];
 const add=(rr,cc)=>{if(inside(rr,cc)&&colorOf(b[rr][cc])!==color&&typeOf(b[rr][cc])!=="K")out.push([rr,cc]);};
 if(type==="P"){const d=color==="w"?-1:1,start=color==="w"?6:1;if(inside(r+d,c)&&!b[r+d][c]){out.push([r+d,c]);if(r===start&&!b[r+2*d][c])out.push([r+2*d,c]);}for(const dc of [-1,1])if(inside(r+d,c+dc)&&((colorOf(b[r+d][c+dc])=== (color==="w"?"b":"w")&&typeOf(b[r+d][c+dc])!=="K")||(g.enPassant&&g.enPassant[0]===r+d&&g.enPassant[1]===c+dc)))out.push([r+d,c+dc]);}
 if(type==="N")for(const [dr,dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]])add(r+dr,c+dc);
 if(["B","R","Q"].includes(type)){const dirs=[];if(type!=="R")dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);if(type!=="B")dirs.push([-1,0],[1,0],[0,-1],[0,1]);for(const [dr,dc] of dirs){let rr=r+dr,cc=c+dc;while(inside(rr,cc)){if(!b[rr][cc])out.push([rr,cc]);else{if(colorOf(b[rr][cc])!==color&&typeOf(b[rr][cc])!=="K")out.push([rr,cc]);break;}rr+=dr;cc+=dc;}}}
 if(type==="K"){for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if(dr||dc)add(r+dr,c+dc);
 const enemy=color==="w"?"b":"w",home=color==="w"?7:0;
 if(r===home&&c===4&&!inCheck(b,color)){if(g.castling[color+"K"]&&!b[home][5]&&!b[home][6]&&b[home][7]===color+"R"&&!attacked(b,home,5,enemy)&&!attacked(b,home,6,enemy))out.push([home,6]);if(g.castling[color+"Q"]&&!b[home][1]&&!b[home][2]&&!b[home][3]&&b[home][0]===color+"R"&&!attacked(b,home,3,enemy)&&!attacked(b,home,2,enemy))out.push([home,2]);}}
 return out;
}
export function chessLegalMoves(g,r,c){if(g.finished||!inside(r,c)||!g.board[r][c]||colorOf(g.board[r][c])!==g.turn)return [];return pseudoMoves(g,r,c).filter(([rr,cc])=>{const copy=g.board.map(row=>row.slice());copy[rr][cc]=copy[r][c];copy[r][c]=null;if(typeOf(copy[rr][cc])==="P"&&g.enPassant&&rr===g.enPassant[0]&&cc===g.enPassant[1])copy[rr-(g.turn==="w"?-1:1)][cc]=null;return !inCheck(copy,g.turn);});}
export function moveChess(g,from,to,promotion="Q"){
 if(g.finished)throw new Error("This Chess game has finished");
 const [r,c]=from,[rr,cc]=to;if(!chessLegalMoves(g,r,c).some(([x,y])=>x===rr&&y===cc))throw new Error("Illegal chess move");if(typeOf(g.board[r][c])==="P"&&(rr===0||rr===7)&&!["Q","R","B","N"].includes(promotion))throw new Error("Choose a valid promotion piece: Q, R, B or N");
 const b=g.board.map(row=>row.slice()),piece=b[r][c],color=colorOf(piece),type=typeOf(piece),captured=b[rr][cc];
 b[rr][cc]=type==="P"&&(rr===0||rr===7)?color+promotion:piece;b[r][c]=null;
 if(type==="P"&&g.enPassant&&rr===g.enPassant[0]&&cc===g.enPassant[1]&&!captured)b[rr-(color==="w"?-1:1)][cc]=null;
 if(type==="K"&&Math.abs(cc-c)===2){const rookFrom=cc===6?7:0,rookTo=cc===6?5:3;b[rr][rookTo]=b[rr][rookFrom];b[rr][rookFrom]=null;}
 const castling={...g.castling};if(type==="K"){castling[color+"K"]=false;castling[color+"Q"]=false;}if(type==="R"){if(r===7&&c===0)castling.wQ=false;if(r===7&&c===7)castling.wK=false;if(r===0&&c===0)castling.bQ=false;if(r===0&&c===7)castling.bK=false;}if(captured?.[1]==="R"){if(rr===7&&cc===0)castling.wQ=false;if(rr===7&&cc===7)castling.wK=false;if(rr===0&&cc===0)castling.bQ=false;if(rr===0&&cc===7)castling.bK=false;}
 const ep=type==="P"&&Math.abs(rr-r)===2?[(rr+r)/2,c]:null,turn=color==="w"?"b":"w",halfmoveClock=type==="P"||captured?0:(g.halfmoveClock||0)+1,next={...g,board:b,turn,castling,enPassant:ep,halfmoveClock,selected:null,legal:[],history:[...g.history,{from,to,piece,captured}]};next.positionCounts={...(g.positionCounts||{})};const positionKey=chessPositionKey(next);next.positionCounts[positionKey]=(next.positionCounts[positionKey]||0)+1;
 const king=kingPos(b,turn),check=king&&attacked(b,king[0],king[1],color),hasMove=b.some((row,ri)=>row.some((p,ci)=>p&&colorOf(p)===turn&&chessLegalMoves({...next,turn},ri,ci).length));
 if(!hasMove){next.finished=true;next.draw=!check;next.status=check?(turn==="w"?"Black wins by checkmate":"White wins by checkmate"):"Draw by stalemate";}else if(insufficientChessMaterial(b)||halfmoveClock>=100||next.positionCounts[positionKey]>=3){next.finished=true;next.draw=true;next.status=insufficientChessMaterial(b)?"Draw by insufficient material":halfmoveClock>=100?"Draw by 50-move rule":"Draw by threefold repetition";}else next.status=check?(turn==="w"?"White to move — check":"Black to move — check"):(turn==="w"?"White to move":"Black to move");
 return next;
}
export function chooseChessMove(g,color=g.turn){
 if(g.finished||color!==g.turn)return null;
 const values={P:100,N:320,B:335,R:500,Q:900,K:20000};
 const evaluate=state=>{
  if(state.finished){if(state.draw)return 0;const whiteWins=/White wins/.test(state.status);return (whiteWins?1:-1)*100000;}
  let score=0;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
   const p=state.board[r][c];if(!p)continue;
   const side=p[0]==="w"?1:-1,type=p[1],advance=side===1?6-r:r-1;
   const center=(3.5-Math.abs(3.5-c))+(3.5-Math.abs(3.5-r));
   let positional=0;
   if(type==="P")positional=advance*5+center*2;
   else if(type==="N")positional=center*12;
   else if(type==="B")positional=center*6;
   else if(type==="Q")positional=center*2;
   score+=side*((values[type]||0)+positional);
  }
  return score*(color==="w"?1:-1);
 };
 const movesFor=state=>{
  const list=[];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(state.board[r][c]?.[0]===state.turn)
   for(const to of chessLegalMoves(state,r,c))list.push({from:[r,c],to,capture:!!state.board[to[0]][to[1]]});
  return list.sort((a,b)=>Number(b.capture)-Number(a.capture));
 };
 const search=(state,depth,alpha,beta)=>{
  if(depth===0||state.finished)return evaluate(state);
  const moves=movesFor(state);if(!moves.length)return evaluate(state);
  const maximizing=state.turn===color;
  if(maximizing){
   let best=-Infinity;
   for(const move of moves){best=Math.max(best,search(moveChess(state,move.from,move.to),depth-1,alpha,beta));alpha=Math.max(alpha,best);if(beta<=alpha)break;}
   return best;
  }
  let best=Infinity;
  for(const move of moves){best=Math.min(best,search(moveChess(state,move.from,move.to),depth-1,alpha,beta));beta=Math.min(beta,best);if(beta<=alpha)break;}
  return best;
 };
 const root=movesFor(g);if(!root.length)return null;
 let best=root[0],bestScore=-Infinity,alpha=-Infinity,beta=Infinity;
 for(const move of root){
  const score=search(moveChess(g,move.from,move.to),3,alpha,beta);
  if(score>bestScore){bestScore=score;best=move;}
  alpha=Math.max(alpha,bestScore);
 }
 return {from:best.from,to:best.to};
}
export const chessPieceSymbol=p=>({wK:"♔",wQ:"♕",wR:"♖",wB:"♗",wN:"♘",wP:"♙",bK:"♚",bQ:"♛",bR:"♜",bB:"♝",bN:"♞",bP:"♟"}[p]||"");
