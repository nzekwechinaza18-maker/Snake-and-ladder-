"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {startBoardGame,applyBoardGameAction,publicState}=require("../board-game-engine");
const players=[{uid:"player_aaaaaaaa",name:"A"},{uid:"player_bbbbbbbb",name:"B"}];
test("Chess starts with a server-owned initial position and only the active player moves",()=>{
 const session=startBoardGame("chess",players,1000);
 assert.equal(session.state.turn,"w");
 const moved=applyBoardGameAction(session,players[0].uid,{kind:"move",from:"e2",to:"e4",actionId:"chess_move_0001"},2000);
 assert.equal(moved.state.turn,"b");
 assert.match(moved.state.fen,/4P3\/8\/PPPP1PPP/);
 assert.throws(()=>applyBoardGameAction(moved,players[0].uid,{kind:"move",from:"e7",to:"e5",actionId:"chess_move_0002"},3000),/not your .*turn/i);
 assert.throws(()=>applyBoardGameAction(moved,players[1].uid,{kind:"move",from:"e7",to:"e4",actionId:"chess_move_0003"},3000),/not legal/i);
});
test("Chess rejects a malformed roster",()=>{
 assert.throws(()=>startBoardGame("chess",[players[0]],1000),/exactly two/i);
});
test("UNO deals private hands and publishes only card counts",()=>{
 const session=startBoardGame("uno",players,1000),publicView=publicState(session);
 assert.equal(session.hands.length,2);
 assert.equal(session.hands[0].length,7);
 assert.equal(session.hands[1].length,7);
 assert.equal(publicView.handCounts[0],7);
 assert.equal(Object.hasOwn(publicView,"hands"),false);
 assert.equal(Object.hasOwn(publicView,"deck"),false);
});
test("UNO enforces the active player and validates a played card",()=>{
 const session=startBoardGame("uno",players,1000);
 session.hands[0]=[{color:session.state.color,value:"2"}];
 session.state.topCard={color:session.state.color,value:"8"};
 const played=applyBoardGameAction(session,players[0].uid,{kind:"play",cardIndex:0,actionId:"uno_play_0001"},2000);
 assert.equal(played.state.finished,true);
 assert.equal(played.state.winnerUid,players[0].uid);
 assert.throws(()=>applyBoardGameAction(session,players[1].uid,{kind:"draw",actionId:"uno_draw_0001"},3000),/not your .*turn/i);
});
test("UNO drawing and passing advances the turn",()=>{
 const session=startBoardGame("uno",players,1000);
 const drawn=applyBoardGameAction(session,players[0].uid,{kind:"draw",actionId:"uno_draw_0002"},2000);
 assert.equal(drawn.state.drawn,true);
 const passed=applyBoardGameAction(drawn,players[0].uid,{kind:"pass",actionId:"uno_pass_0001"},3000);
 assert.equal(passed.state.current,1);
 assert.equal(passed.state.drawn,false);
});
