export const SNAKES = Object.freeze({16:6,47:26,49:11,56:53,62:19,64:60,87:24,93:73,95:75,98:78,34:1,39:5,44:22,67:45,89:68});
export const LADDERS = Object.freeze({2:23,4:14,8:30,21:42,28:76,32:51,36:44,48:67,50:69,61:82,71:91,80:100,9:31,40:59,63:81});
export const POWER_TILES = Object.freeze([7,18,38,57,74,86]);
const clone = value => JSON.parse(JSON.stringify(value));
export function createSnakeMatch(names=["You","Player 2"]) {
  if(names.length<2||names.length>4) throw new Error("Snake & Ladders supports 2–4 players.");
  return {game:"snake",players:names.map((name,index)=>({id:"p"+index,name:String(name).slice(0,18),position:0,score:0})),current:0,lastRoll:null,finished:false,winner:null,log:["The match is ready. Roll the dice to begin."],powerups:[]};
}
export function rollSnake(state,roll=Math.floor(Math.random()*6)+1) {
  const s=clone(state); if(s.finished) throw new Error("This match has finished.");
  if(!Number.isInteger(roll)||roll<1||roll>6) throw new Error("Dice roll must be from 1 to 6.");
  const p=s.players[s.current],from=p.position; let to=from+roll,detail=`rolled a ${roll}`;
  if(to>100) to=from;
  if(to!==from&&SNAKES[to]) {detail+=` and slid down to ${SNAKES[to]}`;to=SNAKES[to];}
  else if(to!==from&&LADDERS[to]) {detail+=` and climbed to ${LADDERS[to]}`;to=LADDERS[to];}
  if(to!==from&&POWER_TILES.includes(to)){s.powerups.push({player:p.id,tile:to,kind:"bonus"});p.score+=1;detail+=" and collected a power-up";}
  p.position=to;s.lastRoll=roll;s.log.unshift(`${p.name} ${detail}.`);
  if(to===100){s.finished=true;s.winner=p.id;s.log.unshift(`${p.name} wins the match!`);}
  else if(roll!==6)s.current=(s.current+1)%s.players.length;
  return s;
}
const COLORS=["red","blue","green","yellow"];
function shuffled(deck){for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}return deck;}
export function createUnoMatch(names=["You","Player 2"]) {
  if(names.length<2||names.length>4)throw new Error("UNO supports 2–4 players.");
  const deck=[];for(const color of COLORS){deck.push({color,value:"0"});for(let n=1;n<=9;n++)deck.push({color,value:String(n)},{color,value:String(n)});for(const value of ["skip","reverse","draw2"])for(let i=0;i<2;i++)deck.push({color,value});}
  for(let i=0;i<4;i++)deck.push({color:"wild",value:"wild"},{color:"wild",value:"wild4"});
  shuffled(deck);const players=names.map((name,index)=>({id:"p"+index,name:String(name).slice(0,18),hand:[]}));
  for(let n=0;n<7;n++)for(const p of players)p.hand.push(deck.pop());
  let first=deck.pop();while(first.color==="wild"){deck.unshift(first);first=deck.pop();}
  return {game:"uno",players,deck,discard:[first],current:0,direction:1,color:first.color,drawnCard:null,drawPending:0,finished:false,winner:null,log:["The cards are dealt. Your turn." ]};
}
export function unoCanPlay(card,state,hand){
  const top=state.discard[state.discard.length-1];
  if(card.value==="wild4"&&hand.some(c=>c.color===state.color))return false;
  return card.color==="wild"||card.color===state.color||card.value===top.value;
}
function refill(s){if(s.deck.length)return;const top=s.discard.pop();s.deck=shuffled(s.discard);s.discard=[top];}
function drawCards(s,p,count){const drawn=[];for(let i=0;i<count;i++){refill(s);if(!s.deck.length)break;const c=s.deck.pop();p.hand.push(c);drawn.push(c);}return drawn;}
export function unoDraw(state){
  const s=clone(state);if(s.finished)throw new Error("This round has finished.");if(s.drawnCard)throw new Error("You already drew a card.");
  const p=s.players[s.current];if(s.drawPending){const n=s.drawPending;const cards=drawCards(s,p,n);s.log.unshift(`${p.name} draws ${cards.length} penalty cards.`);s.drawPending=0;s.current=(s.current+s.direction+s.players.length)%s.players.length;s.drawnCard=null;}
  else{const cards=drawCards(s,p,1);s.drawnCard=cards[0]||null;s.log.unshift(`${p.name} draws a card.`);}
  return s;
}
export function unoPlay(state,cardIndex,chosenColor){
  const s=clone(state);if(s.finished)throw new Error("This round has finished.");const p=s.players[s.current];
  if(!Number.isInteger(cardIndex)||cardIndex<0||cardIndex>=p.hand.length)throw new Error("Choose a card from your hand.");
  const card=p.hand[cardIndex];if(!unoCanPlay(card,s,p.hand))throw new Error("That card cannot be played now.");
  if(s.drawnCard&&card.value!==s.drawnCard.value)throw new Error("After drawing, play the drawn card or pass.");
  if(card.color==="wild"&&!COLORS.includes(chosenColor))throw new Error("Choose a colour for your wild card.");
  p.hand.splice(cardIndex,1);s.discard.push(card);s.color=card.color==="wild"?chosenColor:card.color;s.drawnCard=null;
  s.log.unshift(`${p.name} played ${card.color==="wild"?chosenColor:card.color} ${card.value}.`);
  if(!p.hand.length){s.finished=true;s.winner=p.id;s.log.unshift(`${p.name} wins UNO!`);return s;}
  if(card.value==="skip")s.current=(s.current+2*s.direction+s.players.length)%s.players.length;
  else if(card.value==="reverse"){s.direction*=-1;s.current=(s.current+s.direction+s.players.length)%s.players.length;}
  else if(card.value==="draw2"||card.value==="wild4"){s.drawPending=card.value==="draw2"?2:4;s.current=(s.current+s.direction+s.players.length)%s.players.length;}
  else s.current=(s.current+s.direction+s.players.length)%s.players.length;
  return s;
}
export function unoPass(state){const s=clone(state);if(!s.drawnCard)throw new Error("Draw a card before passing.");s.log.unshift(`${s.players[s.current].name} passes.`);s.drawnCard=null;s.current=(s.current+s.direction+s.players.length)%s.players.length;return s;}
