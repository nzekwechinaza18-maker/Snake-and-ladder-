import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync("./index.html", "utf8");
const app = readFileSync("./app.js", "utf8");
const firebase = readFileSync("./firebase.js", "utf8");
const worker = readFileSync("./service-worker.js", "utf8");

for (const game of ["snake", "chess", "uno"]) {
  assert.ok(html.includes('data-challenge-game="' + game + '"'), "Missing online challenge action for " + game);
}
assert.doesNotMatch(html, /data-online-only>CHALLENGE A FRIEND/, "Game challenge buttons must not be placeholder actions");
assert.match(app, /challengeGame=event\.target\.closest\('\[data-challenge-game\]'\)/, "Game challenge buttons must have a delegated click handler");
assert.match(app, /pendingChallengeGame=game/, "The selected game must be carried into the shared friends flow");
assert.match(app, /cloud\.sendBoardGameChallenge\(/, "The friends flow must create a real server-backed challenge");
assert.match(app, /function chooseChessPromotion\(/, "Chess promotion must offer a player choice");
assert.match(app, /\[\["Q","QUEEN"\],\["R","ROOK"\],\["B","BISHOP"\],\["N","KNIGHT"\]\]/, "Chess promotion must offer all four legal pieces");
assert.match(app, /promotion:promotion\.toLowerCase\(\)/, "Online Chess must send the selected promotion to the server");
assert.match(firebase, /\/api\/matches\/.*\/join/, "Challenge acceptance must join the server room");
assert.match(firebase, /\/api\/board-games\/.*\/start/, "Chess and UNO acceptance must start the server board game");
assert.match(firebase, /export async function joinRoomByCode\(/, "Players must be able to join a private room by code");
assert.match(firebase, /\^\[A-Z\]\{3\}\[0-9\]\{3\}\$/, "Private room codes must be three letters and three digits");
assert.match(app, /id===\x27royalJoinRoomForm\x27/, "The private room join form must submit to the online service");
assert.match(app, /cloud\.joinRoomByCode\(/, "Room-code submission must call the join service");
assert.match(firebase, /\/api\/matches\/.*\/start/, "Snake acceptance must start the server match");
assert.match(firebase, /onDisconnect\(currentRef\)\.set\(\{online:false/, "Firebase presence must mark disconnected users offline");
assert.match(firebase, /set\(currentRef,\{online:true,lastSeen:Date\.now\(\)\}\)/, "Signed-in players must publish an online heartbeat");
assert.match(app, /cloud\.watchPlayerPresence\(uid/, "Friends screen must subscribe to live friend presence");
assert.match(app, /friendPresence\[f\.uid\].*ONLINE/, "Friends screen must display live online status");
assert.ok(worker.includes('url.pathname.includes("/api/")'), "Live API requests must bypass the offline static cache");

console.log("Royal Arena integration smoke checks passed: all three game challenge controls route to the shared online friend flow.");
