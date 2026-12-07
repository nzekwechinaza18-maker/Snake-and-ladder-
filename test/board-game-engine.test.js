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

test("UNO blocks Wild Draw Four when the active colour is held",()=>{
 const session=startBoardGame("uno",players,1000);
 session.state.color="red";session.state.topCard={color:"red",value:"4"};
 session.hands[0]=[{color:"wild",value:"wild4"},{color:"red",value:"9"}];
 assert.throws(()=>applyBoardGameAction(session,players[0].uid,{kind:"play",cardIndex:0,color:"blue",actionId:"uno_wild4_illegal"},2000),/no card of the active colour/i);
});
test("UNO Wild Draw Four challenge succeeds or fails with the correct penalty",()=>{
 const session=startBoardGame("uno",players,1000);
 session.state.color="red";session.state.topCard={color:"red",value:"4"};
 session.hands[0]=[{color:"wild",value:"wild4"},{color:"blue",value:"9"}];
 session.hands[1]=[{color:"green",value:"2"}];
 const played=applyBoardGameAction(session,players[0].uid,{kind:"play",cardIndex:0,color:"yellow",actionId:"uno_wild4_play01"},2000);
 assert.equal(played.state.drawPending,4);
 assert.equal(played.state.pendingWild4.illegal,false);
 const failed=applyBoardGameAction(played,players[1].uid,{kind:"challengeWild4",actionId:"uno_wild4_chal01"},3000);
 assert.equal(failed.hands[1].length,7,"failed challenge draws six cards");
 assert.equal(failed.state.current,0);
 const illegalSession=startBoardGame("uno",players,1000);
 illegalSession.state.color="red";illegalSession.state.topCard={color:"red",value:"4"};
 illegalSession.hands[0]=[{color:"wild",value:"wild4"},{color:"blue",value:"9"}];
 const illegalPlay=applyBoardGameAction(illegalSession,players[0].uid,{kind:"play",cardIndex:0,color:"yellow",actionId:"uno_wild4_play02"},2000);
 illegalPlay.state.pendingWild4.illegal=true; // exercise the successful-challenge resolution branch
 const successful=applyBoardGameAction(illegalPlay,players[1].uid,{kind:"challengeWild4",actionId:"uno_wild4_chal02"},3000);
 assert.equal(successful.hands[0].length,5,"successful challenge makes the offender draw four");
 assert.equal(successful.state.current,0);
});
test("UNO draw penalties are drawn in full and skip the penalized player's turn",()=>{
 const session=startBoardGame("uno",players,1000);
 session.state.color="red";session.state.topCard={color:"red",value:"4"};
 session.hands[0]=[{color:"wild",value:"wild4"},{color:"blue",value:"9"}];
 session.hands[1]=[{color:"green",value:"2"}];
 const played=applyBoardGameAction(session,players[0].uid,{kind:"play",cardIndex:0,color:"yellow",actionId:"uno_wild4_play03"},2000);
 const drawn=applyBoardGameAction(played,players[1].uid,{kind:"draw",actionId:"uno_wild4_draw01"},3000);
 assert.equal(drawn.hands[1].length,5,"draw-four penalty adds four cards");
 assert.equal(drawn.state.current,0,"penalized player loses the turn");
 assert.equal(drawn.state.drawPending,0);
});
test("UNO call and catch window works after a player reaches one card",()=>{
 const session=startBoardGame("uno",players,1000);
 session.state.color="red";session.state.topCard={color:"red",value:"5"};
 session.hands[0]=[{color:"red",value:"2"},{color:"blue",value:"8"}];
 session.hands[1]=[{color:"green",value:"7"}];
 const played=applyBoardGameAction(session,players[0].uid,{kind:"play",cardIndex:0,actionId:"uno_call_play01"},2000);
 assert.equal(played.state.unoPending,0);
 const called=applyBoardGameAction(played,players[0].uid,{kind:"callUno",actionId:"uno_call_call01"},3000);
 assert.equal(called.state.unoPending,null);
 const uncalled=applyBoardGameAction(played,players[1].uid,{kind:"catchUno",actionId:"uno_call_catch01"},3000);
 assert.equal(uncalled.hands[0].length,3,"caught player draws two cards");
 assert.equal(uncalled.state.unoPending,null);
});
