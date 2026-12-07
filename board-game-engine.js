"use strict";
const { Chess } = require("chess.js");
const { randomInt } = require("node:crypto");

function fail(message,status=409){const e=new Error(message);e.status=status;throw e}
function shuffle(items){for(let i=items.length-1;i>0;i--){const j=randomInt(i+1);[items[i],items[j]]=[items[j],items[i]]}return items}
function makeUnoDeck(){const deck=[];for(const color of ["red","blue","green","yellow"]){deck.push({color,value:"0"});for(let n=1;n<=9;n++)deck.push({color,value:String(n)},{color,value:String(n)});for(const value of ["skip","reverse","draw2"])for(let i=0;i<2;i++)deck.push({color,value})}for(let i=0;i<4;i++){deck.push({color:"wild",value:"wild"},{color:"wild",value:"wild4"})}return shuffle(deck)}
function publicState(session){const s=session.state;if(session.type==="chess")return {...s,players:session.players};return {...s,players:session.players,handCounts:session.hands.map(h=>h.length),deckCount:session.deck.length};}
function startBoardGame(type,players,now=Date.now()){
 if(!["chess","uno"].includes(type))fail("Choose Chess or UNO.",400);
 const min=type==="chess"?2:2,max=type==="chess"?2:4;
 if(!Array.isArray(players)||players.length<min||players.length>max)fail(type==="chess"?"Chess requires exactly two players.":"UNO requires two to four players.");
 const ids=new Set();for(const p of players){if(!p?.uid||ids.has(p.uid))fail("Invalid or duplicate player.");ids.add(p.uid)}
 if(type==="chess"){const chess=new Chess();return {type,players:players.map((p,i)=>({uid:p.uid,name:String(p.name||"Player").slice(0,18),color:i===0?"w":"b"})),state:{fen:chess.fen(),pgn:"",turn:"w",finished:false,winnerUid:null,draw:false,revision:1,startedAt:now,updatedAt:now,lastAction:null,processedActionIds:[]},hands:[],deck:[],discard:[]}}
 const deck=makeUnoDeck(),hands=players.map(()=>[]);for(let n=0;n<7;n++)for(const hand of hands)hand.push(deck.pop());
 let top=deck.pop();while(top.color==="wild"||["skip","reverse","draw2"].includes(top.value)){deck.unshift(top);top=deck.pop()}
 return {type,players:players.map((p,i)=>({uid:p.uid,name:String(p.name||"Player").slice(0,18)})),hands,deck,discard:[top],state:{current:0,direction:1,color:top.color,topCard:top,finished:false,winnerUid:null,drawn:false,drawnCard:null,unoPending:null,drawPending:0,pendingWild4:null,revision:1,startedAt:now,updatedAt:now,lastAction:null,processedActionIds:[]}}
}
function applyBoardGameAction(input,uid,action,now=Date.now()){
 const s=JSON.parse(JSON.stringify(input));if(!s||!s.state||!s.players?.length)fail("Board game session is invalid.",400);
 const st=s.state,a=action||{};if(st.finished)fail("This game has already finished.");
 if(typeof a.actionId!=="string"||a.actionId.length<8||a.actionId.length>100)fail("A valid action identifier is required.",400);
 if((st.processedActionIds||[]).includes(a.actionId)) fail("This action has already been processed.");
 const index=s.players.findIndex(p=>p.uid===uid);if(index<0)fail("You are not a player in this game.",403);
 if(s.type==="chess"){
  const chess=new Chess(st.fen);const color=chess.turn(),expected=s.players.find(p=>p.color===color);
  if(expected?.uid!==uid)fail("It is not your turn.");
  if(a.kind!=="move"||typeof a.from!=="string"||typeof a.to!=="string")fail("Choose a legal chess move.",400);
  let move;try{move=chess.move({from:a.from,to:a.to,promotion:["q","r","b","n"].includes(a.promotion)?a.promotion:"q"})}catch{move=null}
  if(!move)fail("That chess move is not legal.");
  st.fen=chess.fen();st.pgn=chess.pgn();st.turn=chess.turn();st.finished=chess.isGameOver();st.draw=chess.isDraw();if(chess.isCheckmate())st.winnerUid=uid;else if(st.draw)st.winnerUid=null;
  st.lastAction={id:a.actionId,uid,kind:"move",san:move.san,from:move.from,to:move.to,promotion:move.promotion||null};
 }else if(s.type==="uno"){
  const player=s.players[index],hand=s.hands[index];if(index!==st.current&&!(a.kind==="callUno"&&st.unoPending===index))fail("It is not your UNO turn.");if(st.unoPending!==null&&st.unoPending!==index&&!["catchUno","callUno"].includes(a.kind))st.unoPending=null;
  const advance=()=>{st.current=(st.current+st.direction+s.players.length)%s.players.length;st.drawn=false;st.drawnCard=null};
  const drawOne=()=>{if(!s.deck.length&&s.discard.length>1){const top=s.discard.pop();s.deck=shuffle(s.discard);s.discard=[top]}if(s.deck.length)hand.push(s.deck.pop())};
  if(a.kind==="draw"){
   if(st.drawPending){const penalty=st.drawPending;for(let n=0;n<penalty;n++)drawOne();st.drawPending=0;st.pendingWild4=null;advance();st.lastAction={id:a.actionId,uid,kind:"draw",penalty};}
   else{if(st.drawn)fail("You have already drawn this turn.");drawOne();st.drawn=true;st.drawnCard=hand.length-1;st.lastAction={id:a.actionId,uid,kind:"draw"};} 
  }else if(a.kind==="pass"){
   if(!st.drawn)fail("Draw a card before ending your turn.");advance();st.lastAction={id:a.actionId,uid,kind:"pass"};
  }else if(a.kind==="play"){
   const cardIndex=Number(a.cardIndex);if(!Number.isInteger(cardIndex)||cardIndex<0||cardIndex>=hand.length)fail("Choose a card from your hand.",400);
   if(st.drawn&&cardIndex!==st.drawnCard)fail("After drawing, you may only play the card you just drew.");
   const card=hand[cardIndex],top=st.topCard,activeColor=st.color;if(card.value==="wild4"&&hand.some((candidate,i)=>i!==cardIndex&&candidate.color===activeColor))fail("Wild Draw Four is legal only when you have no card of the active colour.");if(!(card.color==="wild"||card.color===st.color||card.value===top.value))fail("That card does not match the colour, number or symbol.");
   if(card.color==="wild"&&!["red","blue","green","yellow"].includes(a.color))fail("Choose a colour for the wild card.",400);
   hand.splice(cardIndex,1);s.discard.push(card);st.topCard=card;st.color=card.color==="wild"?a.color:card.color;st.drawn=false;st.drawnCard=null;
   if(hand.length===0){st.finished=true;st.winnerUid=uid;st.unoPending=null}else if(hand.length===1){st.unoPending=index}
   if(!st.finished){if(card.value==="skip"){advance();advance()}else if(card.value==="reverse"){st.direction*=-1;if(s.players.length===2)advance();advance()}else if(card.value==="draw2"||card.value==="wild4"){const next=(st.current+st.direction+s.players.length)%s.players.length;st.drawPending=card.value==="draw2"?2:4;if(card.value==="wild4")st.pendingWild4={offender:index,illegal:hand.some(candidate=>candidate.color===activeColor)};advance();}else advance()}
   st.lastAction={id:a.actionId,uid,kind:"play",card,color:st.color};
  }else if(a.kind==="callUno"){if(st.unoPending!==index)fail("You do not have an UNO call pending.");st.unoPending=null;st.lastAction={id:a.actionId,uid,kind:"callUno"}}
  else if(a.kind==="catchUno"){if(st.unoPending===null||st.unoPending===index)fail("There is no opponent to catch.");for(let n=0;n<2;n++)drawOneFor(s,st.unoPending);const caught=st.unoPending;st.unoPending=null;st.lastAction={id:a.actionId,uid,kind:"catchUno",targetUid:s.players[caught].uid}}
  else if(a.kind==="challengeWild4"){const pending=st.pendingWild4;if(!pending||pending.offender===index)fail("There is no Wild Draw Four challenge available.");if(pending.illegal){for(let n=0;n<4;n++)drawOneFor(s,pending.offender);st.current=pending.offender;st.drawPending=0;st.lastAction={id:a.actionId,uid,kind:"challengeWild4",success:true};}else{for(let n=0;n<6;n++)drawOneFor(s,index);advance();st.lastAction={id:a.actionId,uid,kind:"challengeWild4",success:false};}st.pendingWild4=null;}
  else fail("Unsupported UNO action.",400);
 }else fail("Unsupported board game.",400);
 st.revision+=1;st.updatedAt=now;st.processedActionIds=[...(st.processedActionIds||[]),a.actionId].slice(-100);return s;
}
function drawOneFor(session,index){if(!session.deck.length&&session.discard.length>1){const top=session.discard.pop();session.deck=shuffle(session.discard);session.discard=[top]}if(session.deck.length)session.hands[index].push(session.deck.pop())}
module.exports={startBoardGame,applyBoardGameAction,publicState};
