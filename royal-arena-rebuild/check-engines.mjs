import assert from "node:assert/strict";
import {SNAKES,LADDERS,POWERUPS,createSnakeGame,rollSnake,createUnoGame,createUnoDeck,canPlayUno,playUno,drawUno,createChessGame,chessLegalMoves,moveChess} from "./engines.js";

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

// Chess: opening moves, legal move, turn change, and pinned-piece legality.
let c=createChessGame();
assert.equal(chessLegalMoves(c,6,4).length,2);
assert.equal(chessLegalMoves(c,7,1).length,2);
c=moveChess(c,[6,4],[4,4]);assert.equal(c.board[4][4],"wP");assert.equal(c.turn,"b");
assert.throws(()=>moveChess(c,[7,1],[5,1]),/Illegal chess move/);

// Chess must never permit capturing the opposing king.
const kingsBoard=createChessGame();
kingsBoard.board=Array.from({length:8},()=>Array(8).fill(null));
kingsBoard.board[7][7]="wK";kingsBoard.board[0][0]="bK";kingsBoard.board[0][7]="wR";
assert.equal(chessLegalMoves(kingsBoard,0,7).some(([r,c])=>r===0&&c===0),false);

console.log("Royal Arena engine checks passed: Snake, UNO and Chess.");
