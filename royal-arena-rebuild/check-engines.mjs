import assert from "node:assert/strict";
import {createSnakeGame,rollSnake,createUnoGame,canPlayUno,createChessGame,chessLegalMoves,moveChess} from "./engines.js";
let s=createSnakeGame(["A","B"]);s=rollSnake(s,4);assert.equal(s.positions[0],14);assert.equal(s.turn,1);s=rollSnake(s,6);assert.equal(s.positions[1],6);s={...s,positions:[99,6],turn:0};s=rollSnake(s,2);assert.equal(s.positions[0],99,"overshoot must not finish the board");
const u=createUnoGame(["A","B"],()=>0.42);assert.equal(u.hands.length,2);assert.equal(u.hands[0].length,7);assert.equal(u.drawPile.length,93);assert.equal(typeof canPlayUno,"function");assert.equal(u.drawPile.length+u.hands.flat().length+u.discard.length,108);
let c=createChessGame();assert.equal(chessLegalMoves(c,6,4).length,2);assert.equal(chessLegalMoves(c,7,1).length,2);c=moveChess(c,[6,4],[4,4]);assert.equal(c.board[4][4],"wP");assert.equal(c.turn,"b");assert.throws(()=>moveChess(c,[7,1],[5,1]),/Illegal chess move/);
console.log("Royal Arena engine checks passed: Snake & Ladders, UNO deck setup, Chess opening/legal move.");
