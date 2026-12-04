"use strict";
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawnSync } = require("node:child_process");
const assert = require("node:assert/strict");

const files = [
  "index.html",
  "assets/royal-arena-mobile.css",
  "js/mobile-screen-templates.js",
  "js/auth-ui.js",
  "js/firebase-core.js",
  "js/3d-board.js",
  "js/voice-calls.js",
  "js/music-player.js",
  "games/chess-uno.js",
  "service-worker.js"
];
for (const file of files) assert.ok(fs.existsSync(file), "Missing required app file: " + file);

const markup = fs.readFileSync("index.html", "utf8");
const sources = files.filter(file => file.endsWith(".js")).map(file => fs.readFileSync(file, "utf8"));
const code = sources.join("\n");
const voice = fs.readFileSync("js/voice-calls.js", "utf8");
const rules = JSON.parse(fs.readFileSync("database.rules.json", "utf8"));
let syntaxCount = 0;

for (const file of [...files.filter(file => file.endsWith(".js")), "scripts/smoke-check.mjs"]) {
  if (!fs.existsSync(file)) continue;
  const temp = path.join(os.tmpdir(), "royal-arena-check-" + process.pid + "-" + syntaxCount++ + ".mjs");
  fs.writeFileSync(temp, fs.readFileSync(file, "utf8"));
  const result = spawnSync(process.execPath, ["--check", temp], { encoding: "utf8" });
  fs.rmSync(temp, { force: true });
  assert.equal(result.status, 0, file + " syntax error:\n" + (result.stderr || result.stdout));
}

assert.ok(markup.includes("./assets/royal-arena-mobile.css"), "Mobile-first screen stylesheet is missing from index.html");
assert.ok(fs.readFileSync("service-worker.js", "utf8").includes("./assets/royal-arena-mobile.css"), "Mobile-first stylesheet is missing from the app-shell cache");
const mobileCss = fs.readFileSync("assets/royal-arena-mobile.css", "utf8");
for (const rule of ["#introFlow", ".app .scene-frame", "#socialHub", "#royalBoardGame", "safe-area-inset-bottom", "@media(max-width:390px)"]) assert.ok(mobileCss.includes(rule), "Missing mobile screen rule: " + rule);

assert.ok(markup.indexOf("./js/mobile-screen-templates.js") >= 0 && markup.indexOf("./js/mobile-screen-templates.js") < markup.indexOf("./js/auth-ui.js"), "Mobile screen templates must load before auth navigation");
assert.ok(code.includes("RoyalMobileScreens.home") && code.includes("RoyalMobileScreens.gameLobby"), "Auth navigation must render the extracted mobile lobby templates");

for (const src of ["./js/auth-ui.js", "./js/3d-board.js", "./js/firebase-core.js", "./js/voice-calls.js", "./js/music-player.js", "./games/chess-uno.js", "./js/cache-manager.js"]) {
  assert.ok(markup.includes(src), "index.html is missing script reference " + src);
}

assert.ok(code.includes("window.__royalFirebaseReady"), "Shared Firebase startup promise is missing");
assert.ok(code.includes("window.__royalCreateAccount") && code.includes("window.__royalLogin"), "Account entry points are missing");
assert.ok(code.includes("window.__royalAuthReady"), "Initial player authentication readiness is missing");
assert.ok(code.includes('const ROYAL_API_BASE="https://royal-arena-multiplayer-api.onrender.com"'), "Shared multiplayer API base URL is missing");
assert.ok(code.includes('fetch(ROYAL_API_BASE+"/api/notifications/register"'), "Push registration must target the multiplayer API");
assert.ok(code.includes('fetch(ROYAL_API_BASE+"/api/notifications/send"'), "Push delivery must target the multiplayer API");
assert.ok(code.includes("const registration=await navigator.serviceWorker.ready"), "Push setup must reuse the app service-worker registration");
assert.ok(code.includes("firebase.messaging().onBackgroundMessage"), "Background push handler is missing from the shared service worker");
assert.doesNotMatch(code, /firebase-messaging-sw\.js/, "A second root-scope messaging worker must not replace the app cache worker");

assert.ok(code.includes("function initSocialNotifications("), "Friends inbox listeners are missing");
assert.ok(code.includes("function markFriendChatRead("), "Private chat read markers are missing");
assert.ok(code.includes('"voiceCalls/"+uid') && code.includes('"voiceCallStatus/"+uid'), "Incoming and outgoing missed-call histories are missing");
assert.ok(code.includes("window.royalVoiceCallFriend?.(call.from"), "Missed-call callback action is missing");

const publishers = [...code.matchAll(/window\.__royalPublishOnlineGame=async/g)];
assert.equal(publishers.length, 1, "Expected one shared online publishing function");
const publisherEnd = code.indexOf("window.__royalUseOnlinePower=", publishers[0].index + publishers[0][0].length);
assert.ok(publisherEnd > publishers[0].index, "Shared publisher boundary is missing");
const publisher = code.slice(publishers[0].index, publisherEnd);
assert.match(publisher, /activeRoom!==roomId/, "Publisher must reject stale room IDs");
assert.match(publisher, /window\.__royalPendingServerGameState/, "Publisher must consume authoritative server state");
assert.match(publisher, /window\.__royalLoadOnlineGame\?\.\(state\)/, "Publisher must apply server-confirmed state");
assert.doesNotMatch(publisher, /\b(?:set|update|runTransaction)\s*\(/, "Browser must not write authoritative game state directly");

const claims = [...code.matchAll(/window\.__royalOnlineClaimTurn=async/g)];
assert.equal(claims.length, 1, "Expected one shared online turn-claim function");
const claimStart = claims[0].index;
const claimBody = code.slice(claimStart, claimStart + 2600);
assert.match(claimBody, /\/api\/matches\/.*\/roll/, "Online turn claims must use the server-authoritative roll API");
assert.match(claimBody, /result\.state.*Number\.isInteger\(Number\(result\.roll\)\)/, "Turn claims must validate the server state and dice result");

assert.match(code, /function makeRoomCode\(\)/, "Six-character room code generator is missing");
assert.match(code, /for\(let i=0;i<3;i\+\+\)code\+=letters/, "Room codes must start with three letters");
assert.match(code, /for\(let i=0;i<3;i\+\+\)code\+=digits/, "Room codes must end with three digits");
assert.match(code, /A-Z.*0-9|A-Z\]\{3\}\[0-9\]\{3\}/, "Room code validation must enforce LLLDDD format");

const matchRules = rules.rules.matches["$matchId"];
assert.ok(matchRules, "Server-authoritative match rules are missing");
assert.ok(matchRules.typing?.["$uid"]?.[".write"], "Typing presence write rule is missing");
assert.match(matchRules.gameState[".validate"], /startedAt/, "Game state validation must require startedAt");
assert.match(matchRules[".write"], /!data\.exists\(\)/, "Clients may only create a new match parent");
assert.equal(matchRules.players[".write"], "false", "Client writes to the player roster must be disabled");
assert.equal(matchRules.status[".write"], "false", "Client writes to match status must be disabled");
assert.equal(matchRules.closedAt[".write"], "false", "Client writes to match closure time must be disabled");
assert.equal(matchRules.gameState[".write"], "false", "Client writes to authoritative game state must be disabled");
assert.ok(matchRules.rematchVotes?.["$round"]?.["$uid"]?.[".write"], "Player rematch voting must remain available");
assert.doesNotMatch(JSON.stringify(rules), /numChildren\(\)/, "Realtime Database rules must not use unsupported numChildren()");

assert.ok(code.includes("state.rollEvent?.id"), "Clients must process the server-published dice-roll event");
assert.ok(code.includes("state.rollEvent.uid!==window.__royalOnlineUid"), "Remote clients must animate an opponent roll");
assert.ok(code.includes("diceRaycaster.intersectObjects(diceGroup.children,true)"), "Tapping the 3D dice must trigger a roll");
for (const id of ["gameChatBadge", "gameChatTyping", "shTyping"]) assert.ok(markup.includes('id="' + id + '"'), "Missing chat UI element: " + id);
assert.ok(markup.includes('id="shNotifToggle"') && markup.includes('id="shNotifPanel"'), "Friends inbox controls are missing");

for (const server of ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302", "stun:stun2.l.google.com:19302", "stun:stun3.l.google.com:19302", "stun:stun4.l.google.com:19302"]) assert.ok(voice.includes(server), "Missing free STUN endpoint: " + server);
assert.match(voice, /iceTransportPolicy:\s*["']all["']/, "Voice must allow browser-supported ICE paths");
assert.match(voice, /iceCandidatePoolSize:\s*4/, "Voice ICE candidate pre-gathering is missing");
assert.match(voice, /onicecandidateerror/, "Voice ICE diagnostics are missing");
assert.doesNotMatch(voice, /turns?:/i, "Voice configuration unexpectedly includes a TURN endpoint");

console.log("Royal Arena architecture checks passed: " + syntaxCount + " JavaScript files, Firebase startup, shared online turn flow, room codes, Firebase rules, chat, missed calls and WebRTC configuration.");
