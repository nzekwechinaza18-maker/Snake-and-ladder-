import assert from "node:assert/strict";
import {SNAKES,LADDERS,POWERUPS,createSnakeGame,rollSnake,createUnoGame,createUnoDeck,canPlayUno,playUno,drawUno,passUno,callUno,catchUno,challengeWildFour,createChessGame,chessLegalMoves,moveChess,chooseChessMove} from "./engines.js";

// Snake & Ladders: ladder, turn rotation, snake, exact-finish rule and terminal state.
let s=createSnakeGame(["A","B"]);
s=rollSnake(s,4);assert.equal(s.positions[0],14);assert.equal(s.turn,1);
s=rollSnake(s,6);assert.equal(s.positions[1],6);assert.equal(s.turn,0);
s={...s,positions:[16,6],turn:0};s=rollSnake(s,1);assert.equal(s.positions[0],7,"landing on a snake must move down");
s={...s,positions:[99,6],turn:0};s=rollSnake(s,2);assert.equal(s.positions[0],99,"overshoot must not finish the board");
s={...s,positions:[99,6],turn:0};s=rollSnake(s,1);assert.equal(s.positions[0],100);assert.equal(s.finished,true);assert.equal(s.winner,0);
assert.equal(rollSnake(s,3),s,"finished match must not change");
assert.equal(Object.keys(SNAKES).length,15,"board must contain fifteen snakes");
assert.equal(Object.keys(LADDERS).length,15,"board must contain fifteen ladders");
assert.equal(POWERUPS.length,5,"board must contain five collectible power-ups");
let p=createSnakeGame(["A","B"]);p={...p,positions:[11,0],turn:0};p=rollSnake(p,1);
assert.equal(p.positions[0],15,"power-up should move player forward three squares");
assert.equal(p.remainingPowerups.includes(12),false,"collected power-up must disappear");

// UNO: 108-card deck, dealing, legal matching, turn advancement and draw.
const deck=createUnoDeck(false);assert.equal(deck.length,108);
const u0=createUnoGame(["A","B"],()=>0.42);
assert.equal(u0.hands[0].length,7);assert.equal(u0.hands[1].length,7);
assert.equal(u0.drawPile.length+u0.hands.flat().length+u0.discard.length,108);
assert.equal(typeof canPlayUno,"function");
const wildState={...u0,turn:0,discard:[{color:"red",value:"5"}],chosenColor:"red",hands:[[{color:"wild",value:"wild"}],[{color:"blue",value:"7"}]],drawPile:[],finished:false};
assert.throws(()=>playUno(wildState,0,"purple"),/Choose a colour/,"wild card must require a valid colour");
const wildPlayed=playUno(wildState,0,"green");
assert.equal(wildPlayed.chosenColor,"green","wild card must apply the selected colour");
assert.equal(wildPlayed.finished,true,"playing the final wild card must finish the match immediately");assert.equal(wildPlayed.winner,0,"the player who plays their final wild card must win");
const u={...u0,turn:0,discard:[{color:"red",value:"5"}],chosenColor:"red",hands:[[ {color:"red",value:"2"} ],[{color:"blue",value:"7"}]],drawPile:[],finished:false};
const played=playUno(u,0,"red");assert.equal(played.hands[0].length,0);assert.equal(played.finished,true);assert.equal(played.winner,0);
assert.throws(()=>drawUno({...u,turn:1},0),/not your turn/);

// Chess: opening moves, legal move, turn change, and a constructed pinned-piece position.
let c=createChessGame();
assert.equal(chessLegalMoves(c,6,4).length,2);
assert.equal(chessLegalMoves(c,7,1).length,2);
const cpuOpening=chooseChessMove(c,"w");
assert.ok(cpuOpening,"Chess CPU search must return a move");
assert.ok(chessLegalMoves(c,cpuOpening.from[0],cpuOpening.from[1]).some(([r,col])=>r===cpuOpening.to[0]&&col===cpuOpening.to[1]),"Chess CPU must choose a legal move");

c=moveChess(c,[6,4],[4,4]);assert.equal(c.board[4][4],"wP");assert.equal(c.turn,"b");
assert.throws(()=>moveChess(c,[7,1],[5,1]),/Illegal chess move/);

const pinned=createChessGame();
pinned.board=Array.from({length:8},()=>Array(8).fill(null));
pinned.board[7][4]="wK";pinned.board[0][0]="bK";pinned.board[0][4]="bR";pinned.board[6][4]="wR";
pinned.turn="w";pinned.castling={wK:false,wQ:false,bK:false,bQ:false};pinned.enPassant=null;pinned.positionCounts={};pinned.finished=false;
const pinnedMoves=chessLegalMoves(pinned,6,4);
assert.ok(pinnedMoves.length>0,"the pinned rook must retain moves along the pin line");
assert.ok(pinnedMoves.every(([,col])=>col===4),"a pinned rook must not move sideways and expose its king");

const bishopAttack=createChessGame();
bishopAttack.board=Array.from({length:8},()=>Array(8).fill(null));
bishopAttack.board[7][4]="wK";bishopAttack.board[0][0]="bK";bishopAttack.board[4][1]="bB";
bishopAttack.turn="w";bishopAttack.castling={wK:false,wQ:false,bK:false,bQ:false};bishopAttack.enPassant=null;bishopAttack.positionCounts={};bishopAttack.finished=false;
assert.equal(chessLegalMoves(bishopAttack,7,4).some(([row,col])=>row===6&&col===3),false,"a king must not move onto a square attacked by a distant bishop");

// Chess must never permit capturing the opposing king.
const kingsBoard=createChessGame();
kingsBoard.board=Array.from({length:8},()=>Array(8).fill(null));
kingsBoard.board[7][7]="wK";kingsBoard.board[0][0]="bK";kingsBoard.board[0][7]="wR";
assert.equal(chessLegalMoves(kingsBoard,0,7).some(([r,c])=>r===0&&c===0),false);


// UNO turn lifecycle: a normal draw keeps the turn and only the drawn card may be played.
let drawState={...u0,turn:0,direction:1,discard:[{color:"red",value:"5"}],chosenColor:"red",drawPending:0,drawnCard:false,drawnCardIndex:null,finished:false,hands:[[{color:"blue",value:"2"}],[{color:"green",value:"7"}]],drawPile:[{color:"yellow",value:"1"},{color:"red",value:"8"}]};
let afterDraw=drawUno(drawState);
assert.equal(afterDraw.turn,0,"drawing one card must not end the turn");
assert.equal(afterDraw.drawnCard,true);
assert.equal(afterDraw.drawnCardIndex,1);
assert.throws(()=>playUno(afterDraw,0,"blue"),/just drew/,"only the drawn card may be played after drawing");
assert.throws(()=>drawUno(afterDraw),/already drawn/,"a player cannot draw repeatedly in one turn");
let playedDrawn=playUno(afterDraw,1,"red");
assert.equal(playedDrawn.turn,1,"playing the drawn card must pass the turn");
let passed=passUno(afterDraw);
assert.equal(passed.turn,1,"passing after drawing must advance the turn");
assert.throws(()=>passUno(drawState),/must draw/);

// Wild Draw Four is illegal when the player holds the active colour and challengeable.
const illegalWild={...u0,turn:0,direction:1,discard:[{color:"red",value:"4"}],chosenColor:"red",drawPending:0,drawnCard:false,hands:[[{color:"wild",value:"wild4"},{color:"red",value:"9"}],[{color:"blue",value:"3"}]],drawPile:Array.from({length:12},(_,i)=>({color:"green",value:String(i%10)})),finished:false,unoCalled:{}};
assert.equal(canPlayUno(illegalWild.hands[0][0],illegalWild.discard.at(-1),illegalWild.chosenColor,illegalWild.hands[0]),true,"a Wild Draw Four bluff must remain playable so it can be challenged");
const wildFour=playUno(illegalWild,0,"blue");
assert.equal(wildFour.pendingWild4.illegal,true,"the engine must record an illegal Wild Draw Four from the actual hand");
const challenged=challengeWildFour(wildFour,1);
assert.equal(challenged.hands[0].length,5,"successful challenge gives four cards to the offender");
assert.equal(challenged.turn,0,"successful challenge returns turn to the offender");
const legalWild={...illegalWild,hands:[[{color:"wild",value:"wild4"},{color:"blue",value:"9"}],[{color:"green",value:"3"}]]};
const legalWildPlayed=playUno(legalWild,0,"yellow");
assert.equal(legalWildPlayed.pendingWild4.illegal,false);
const failedChallenge=challengeWildFour(legalWildPlayed,1);
assert.equal(failedChallenge.hands[1].length,7,"failed challenge makes challenger draw six cards");
assert.equal(failedChallenge.turn,0,"failed challenge skips the challenger");

// UNO call and catch penalties.
const oneCard={...u0,turn:0,discard:[{color:"red",value:"5"}],chosenColor:"red",hands:[[{color:"red",value:"2"},{color:"blue",value:"8"}],[{color:"green",value:"7"}]],drawPile:Array.from({length:10},()=>({color:"yellow",value:"1"})),finished:false,unoCalled:{}};
const leftOne=playUno(oneCard,0,"red");
assert.equal(leftOne.unoWindow.player,0);
const caught=catchUno(leftOne,1);
assert.equal(caught.hands[0].length,3,"uncalled UNO must incur two cards");
const called=callUno(leftOne,0);
assert.equal(called.unoWindow,null,"calling UNO closes the catch window");
assert.throws(()=>catchUno(called,1),/no player/);

console.log("Royal Arena engine checks passed: Snake, UNO and Chess.");

// Chess special moves and end conditions.
let promo=createChessGame();
promo.board=Array.from({length:8},()=>Array(8).fill(null));
promo.board[7][7]="wK";promo.board[0][7]="bK";promo.board[1][0]="wP";
promo.turn="w";promo.castling={wK:false,wQ:false,bK:false,bQ:false};promo.positionCounts={};
assert.throws(()=>moveChess(promo,[1,0],[0,0],"X"),/valid promotion/);
const promoted=moveChess(promo,[1,0],[0,0],"N");
assert.equal(promoted.board[0][0],"wN","promotion must use the selected piece");

let castle=createChessGame();
castle.board=Array.from({length:8},()=>Array(8).fill(null));
castle.board[7][4]="wK";castle.board[7][7]="wR";castle.board[0][4]="bK";
castle.castling={wK:true,wQ:false,bK:false,bQ:false};castle.positionCounts={};
assert.ok(chessLegalMoves(castle,7,4).some(([r,c])=>r===7&&c===6),"legal kingside castling must be available");
const castled=moveChess(castle,[7,4],[7,6]);
assert.equal(castled.board[7][6],"wK");
assert.equal(castled.board[7][5],"wR","castling must move the rook too");

let ep=createChessGame();
ep.board=Array.from({length:8},()=>Array(8).fill(null));
ep.board[7][7]="wK";ep.board[0][7]="bK";ep.board[3][4]="wP";ep.board[3][3]="bP";
ep.turn="w";ep.enPassant=[2,3];ep.castling={wK:false,wQ:false,bK:false,bQ:false};ep.positionCounts={};
assert.ok(chessLegalMoves(ep,3,4).some(([r,c])=>r===2&&c===3),"en passant target must be legal");
const epMove=moveChess(ep,[3,4],[2,3]);
assert.equal(epMove.board[3][3],null,"en passant must remove the captured pawn");

let mate=createChessGame();
mate=moveChess(mate,[6,5],[5,5]); // f3
mate=moveChess(mate,[1,4],[3,4]); // ...e5
mate=moveChess(mate,[6,6],[4,6]); // g4
mate=moveChess(mate,[0,3],[4,7]); // ...Qh4#
assert.match(mate.status,/checkmate/);
assert.equal(mate.finished,true,"checkmate must lock the game");
assert.throws(()=>moveChess(mate,[7,1],[5,2]),/finished/);

let dead=createChessGame();
dead.board=Array.from({length:8},()=>Array(8).fill(null));
dead.board[7][7]="wK";dead.board[0][0]="bK";
dead.turn="w";dead.castling={wK:false,wQ:false,bK:false,bQ:false};dead.positionCounts={};
const deadDraw=moveChess(dead,[7,7],[6,7]);
assert.equal(deadDraw.finished,true,"king versus king is a dead position");
assert.match(deadDraw.status,/insufficient material/);
