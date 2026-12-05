import assert from "node:assert/strict";
import {createSnakeGame,rollSnake,createUnoGame,canPlayUno,createChessGame,chessLegalMoves,moveChess} from "./engines.js";
let s=createSnakeGame(["A","B"]);s=rollSnake(s,4);assert.equal(s.positions[0],14);assert.equal(s.turn,1);s=rollSnake(s,6);assert.equal(s.positions[1],6);
const u=createUnoGame(["A","B"],()=>0.42);assert.equal(u.hands.length,2);assert.equal(u.hands[0].length,7);assert.equal(u.drawPile.length,93);assert.equal(typeof canPlayUno,"function");
let c=createChessGame();assert.equal(chessLegalMoves(c,6,4).length,2);assert.equal(chessLegalMoves(c,7,1).length,2);c=moveChess(c,[6,4],[4,4]);assert.equal(c.board[4][4],"wP");assert.equal(c.turn,"b");
console.log("Royal Arena engine checks passed: Snake & Ladders, UNO deck setup, Chess opening/legal move.");
