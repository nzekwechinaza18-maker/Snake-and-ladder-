"use strict";

const express = require("express");
const admin = require("firebase-admin");
const { randomInt } = require("node:crypto");
const { startBoardGame, applyBoardGameAction, publicState } = require("./board-game-engine");
const {
  createInitialState,
  rollTurn,
  applyPower,
  finishForDeparture,
  resetForRematch
} = require("./game-engine");
const { placementsForMatch, xpForPlace, rankForXp } = require("./progression");
const { canStartMatch } = require("./room-policy");

const app = express();
const PORT = Number(process.env.PORT) || 10000;
const PROJECT_ID = "snakes-3eed9";
const DATABASE_URL = "https://snakes-3eed9-default-rtdb.firebaseio.com";
const DEFAULT_ORIGIN = "https://snake-and-ladder-pshr.onrender.com";
const allowedOrigins = new Set([
  ...String(process.env.ALLOWED_ORIGINS || DEFAULT_ORIGIN)
    .split(",").map((value) => value.trim()).filter(Boolean),
  // Capacitor's native WebView origins for Android (https) and iOS.
  "https://localhost",
  "capacitor://localhost"
]);

let firebaseReady = false;
let firebaseConfigError = "Firebase Admin credentials are not configured.";
try {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (raw) {
    const serviceAccount = JSON.parse(raw);
    if (serviceAccount.project_id !== PROJECT_ID) {
      throw new Error("The configured Firebase service account belongs to the wrong project.");
    }
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      databaseURL: DATABASE_URL
    });
    firebaseReady = true;
    firebaseConfigError = "";
  }
} catch (error) {
  firebaseConfigError = error.message || "Firebase Admin initialization failed.";
  console.error("Firebase Admin configuration error:", firebaseConfigError);
}

app.disable("x-powered-by");
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  }
  if (req.method === "OPTIONS") return res.sendStatus(origin && !allowedOrigins.has(origin) ? 403 : 204);
  next();
});
app.use(express.json({ limit: "24kb", strict: true }));

const requestCounts = new Map();
let lastRateLimitSweep = 0;
function rateLimit(req, res, next) {
  const now = Date.now();
  if (now - lastRateLimitSweep > 300000) {
    for (const [uid, entry] of requestCounts) {
      if (now - entry.startedAt > 120000) requestCounts.delete(uid);
    }
    lastRateLimitSweep = now;
  }
  const key = req.user.uid;
  const current = requestCounts.get(key);
  if (!current || now - current.startedAt >= 60000) {
    requestCounts.set(key, { startedAt: now, count: 1 });
    return next();
  }
  current.count += 1;
  if (current.count > 45) return res.status(429).json({ error: "Too many match actions. Please wait a moment." });
  next();
}

function requireFirebase(req, res, next) {
  if (!firebaseReady) return res.status(503).json({ error: "Multiplayer authority is awaiting Firebase Admin configuration." });
  next();
}

async function authenticate(req, res, next) {
  try {
    const header = String(req.headers.authorization || "");
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) return res.status(401).json({ error: "Sign in is required." });
    req.user = await admin.auth().verifyIdToken(match[1]);
    next();
  } catch (_) {
    res.status(401).json({ error: "Your sign-in session is invalid or expired. Please reconnect." });
  }
}

const SUPER_ADMIN_EMAIL = "nzekwechinaza18@gmail.com";
async function requireVerifiedAdmin(req, res, next) {
  const verified = req.user?.email_verified === true;
  const superAdmin = String(req.user?.email || "").toLowerCase() === SUPER_ADMIN_EMAIL;
  if (!verified) return res.status(403).json({ error: "Verified Royal Arena administrator access is required." });
  if (superAdmin) return next();
  if (req.user?.admin !== true) return res.status(403).json({ error: "Verified Royal Arena administrator access is required." });
  try {
    const role = await admin.database().ref("adminRoles/" + req.user.uid).once("value");
    if (role.val()?.role !== "admin") return res.status(403).json({ error: "Administrator access has been revoked or is not active." });
    next();
  } catch (error) { next(error); }
}
function requireSuperAdmin(req, res, next) {
  if (req.user?.email_verified !== true || String(req.user?.email || "").toLowerCase() !== SUPER_ADMIN_EMAIL) return res.status(403).json({ error: "Only the verified Super Admin can appoint or remove administrators." });
  next();
}

function validateMatchId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{10,80}$/.test(value);
}

async function loadRoom(matchId, uid) {
  if (!validateMatchId(matchId)) {
    const error = new Error("Invalid match identifier.");
    error.status = 400;
    throw error;
  }
  const snapshot = await admin.database().ref("matches/" + matchId).once("value");
  const room = snapshot.val();
  if (!room) {
    const error = new Error("This match room no longer exists.");
    error.status = 404;
    throw error;
  }
  if (!room.players || !room.players[uid]) {
    const error = new Error("You are not a player in this match.");
    error.status = 403;
    throw error;
  }
  return room;
}

function actionId(body) {
  const id = body && body.actionId;
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{8,100}$/.test(id)) {
    const error = new Error("A valid action identifier is required.");
    error.status = 400;
    throw error;
  }
  return id;
}

async function transactGame(matchId, operation, id) {
  const gameRef = admin.database().ref("matches/" + matchId + "/gameState");
  let failure = null;
  const result = await gameRef.transaction((current) => {
    if (!current) {
      failure = new Error("The match has not started.");
      failure.status = 409;
      return;
    }
    if (current.lastAction && current.lastAction.id === id) return;
    try {
      const outcome = operation(current);
      return outcome.state;
    } catch (error) {
      failure = error;
      return;
    }
  }, undefined, false);
  const state = result.snapshot.val();
  if (!result.committed) {
    if (state && state.lastAction && state.lastAction.id === id) return state;
    throw failure || Object.assign(new Error("The match changed before this action could be applied. Please refresh the board."), { status: 409 });
  }
  return state;
}



// Repair and complete an accepted friendship using the authenticated Firebase Admin SDK.
// This also repairs older one-sided friend records created by the previous client-side accept flow.
app.post("/api/friends/ensure", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const friendUid = String(req.body?.friendUid || "");
    if (!/^[A-Za-z0-9_-]{20,128}$/.test(friendUid) || friendUid === uid) {
      return res.status(400).json({ error: "A valid friend account is required." });
    }
    const database = admin.database();
    const [mine, theirs, requests, myProfile, friendProfile] = await Promise.all([
      database.ref("friends/" + uid + "/" + friendUid).once("value"),
      database.ref("friends/" + friendUid + "/" + uid).once("value"),
      database.ref("friendRequests/" + uid).once("value"),
      database.ref("players/" + uid).once("value"),
      database.ref("players/" + friendUid).once("value")
    ]);
    let matchingRequest = null;
    requests.forEach(child => {
      if (!matchingRequest && child.val()?.from === friendUid) matchingRequest = child.key;
    });
    const alreadyMutual = mine.exists() && theirs.exists();
    if (!alreadyMutual && !matchingRequest) {
      return res.status(403).json({ error: "Both players must already be friends, or the caller must have an incoming friend request from this player to accept." });
    }
    if (!myProfile.exists() || !friendProfile.exists()) {
      return res.status(404).json({ error: "A player profile could not be found." });
    }
    const now = Date.now();
    const updates = {};
    updates["friends/" + uid + "/" + friendUid] = {
      name: friendProfile.val()?.name || "Player",
      at: mine.val()?.at || now
    };
    updates["friends/" + friendUid + "/" + uid] = {
      name: myProfile.val()?.name || "Player",
      at: theirs.val()?.at || now
    };
    if (matchingRequest) updates["friendRequests/" + uid + "/" + matchingRequest] = null;
    updates["outgoingRequests/" + friendUid + "/" + uid] = null;
    await database.ref().update(updates);
    res.json({ friends: true, repaired: !mine.exists() || !theirs.exists(), acceptedRequest: !!matchingRequest });
  } catch (error) { next(error); }
});



app.post("/api/profile/name", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const name = String(req.body?.name || "").trim().replace(/\s+/g, " ");
    if (name.length < 3 || name.length > 18 || Array.from(name).some((character) => ".#$[]/".includes(character))) {
      return res.status(400).json({ error: "Usernames must be 3–18 characters and cannot contain Firebase-reserved characters." });
    }
    const nameKey = name.toLowerCase().replace(/\s+/g, "_");
    const database = admin.database();
    const matches = await database.ref("players").orderByChild("nameKey").equalTo(nameKey).limitToFirst(3).once("value");
    let taken = false;
    matches.forEach((child) => { if (child.key !== uid) taken = true; });
    if (taken) return res.status(409).json({ error: "That username is already in use. Choose another." });

    const keyRef = database.ref("usernameKeys/" + nameKey);
    const reservation = await keyRef.transaction((current) => {
      if (current === null || current?.uid === uid) return { uid, name, updatedAt: Date.now() };
      return;
    }, undefined, false);
    if (!reservation.committed) return res.status(409).json({ error: "That username was just claimed by another player. Choose another." });

    const profileRef = database.ref("players/" + uid);
    const profileSnapshot = await profileRef.once("value");
    const profile = profileSnapshot.val() || {
      name: "Player_" + uid.slice(0, 8),
      nameKey: ("player_" + uid.slice(0, 8)).toLowerCase(),
      elo: 1000,
      starRating: "5.0",
      wins: 0,
      losses: 0,
      createdAt: Date.now()
    };
    try {
      await profileRef.update({ name, nameKey, updatedAt: Date.now() });
    } catch (error) {
      await keyRef.transaction((current) => current?.uid === uid ? null : current, undefined, false).catch(() => {});
      throw error;
    }
    const oldKey = String(profile.nameKey || "");
    if (oldKey && oldKey !== nameKey) {
      await database.ref("usernameKeys/" + oldKey)
        .transaction((current) => current?.uid === uid ? null : current, undefined, false);
    }
    res.json({ saved: true, name, nameKey });
  } catch (error) { next(error); }
});

app.post("/api/friends/remove", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const friendUid = String(req.body?.friendUid || "");
    if (!/^[A-Za-z0-9_-]{20,128}$/.test(friendUid) || friendUid === uid) {
      return res.status(400).json({ error: "A valid friend account is required." });
    }
    const database = admin.database();
    const [mine, theirs] = await Promise.all([
      database.ref("friends/" + uid + "/" + friendUid).once("value"),
      database.ref("friends/" + friendUid + "/" + uid).once("value")
    ]);
    if (!mine.exists() && !theirs.exists()) return res.status(404).json({ error: "This friendship no longer exists." });
    const updates = {};
    updates["friends/" + uid + "/" + friendUid] = null;
    updates["friends/" + friendUid + "/" + uid] = null;
    await database.ref().update(updates);
    res.json({ removed: true });
  } catch (error) { next(error); }
});

app.post("/api/matches/:matchId/record", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const { matchId } = req.params;
    const room = await loadRoom(matchId, req.user.uid);
    const state = room.gameState;
    if (!state?.finished || !Array.isArray(state.players) || !state.winnerUid) {
      return res.status(409).json({ error: "Only a completed match can be recorded." });
    }
    const winner = state.players.find((player) => player.uid === state.winnerUid);
    if (!winner) return res.status(409).json({ error: "The completed match has no valid winner." });
    const gameId = matchId + ":" + String(state.startedAt || "0");
    const placements = placementsForMatch("snake", state.players, state);
    const teamRatings = new Map();
    for (const player of state.players) {
      const snapshot = await admin.database().ref("players/" + player.uid + "/elo").once("value");
      const rating = Math.max(100, Math.min(5000, Number(snapshot.val()) || 1000));
      teamRatings.set(player.uid, rating);
    }
    const updated = await Promise.all(state.players.map(async (player) => {
      const playerRef = admin.database().ref("players/" + player.uid);
      const result = await playerRef.transaction((current) => {
        if (!current || !current.name) return;
        const processed = Array.isArray(current.processedMatchIds) ? current.processedMatchIds : [];
        const xpProcessed = Array.isArray(current.processedXpMatchIds) ? current.processedXpMatchIds : [];
        const alreadyRecorded = processed.includes(gameId);
        const alreadyAwarded = xpProcessed.includes(gameId);
        if (alreadyRecorded && alreadyAwarded) return;
        const opposing = state.players.filter((other) => Number(other.team) !== Number(player.team));
        const opponentAverage = opposing.length
          ? opposing.reduce((sum, other) => sum + (teamRatings.get(other.uid) || 1000), 0) / opposing.length
          : 1000;
        const ownRating = teamRatings.get(player.uid) || 1000;
        const expected = 1 / (1 + Math.pow(10, (opponentAverage - ownRating) / 400));
        const won = Number(player.team) === Number(winner.team);
        const nextElo = alreadyRecorded ? (Number(current.elo) || ownRating) : Math.max(100, Math.min(5000, Math.round(ownRating + 24 * ((won ? 1 : 0) - expected))));
        const priorGameStats = current.gameStats || {};
        const priorSnake = priorGameStats.snake || {};
        const snakeProcessed = Array.isArray(priorSnake.processedMatchIds) ? priorSnake.processedMatchIds : [];
        const place = Number(placements[player.uid]) || 0;
        const xpAward = alreadyAwarded ? 0 : xpForPlace(place);
        const nextXp = Math.max(0, Number(current.xp) || 0) + xpAward;
        const now = Date.now();
        return {
          ...current,
          ...(alreadyRecorded ? {} : {
            elo: nextElo,
            gamesPlayed: (Number(current.gamesPlayed) || 0) + 1,
            wins: (Number(current.wins) || 0) + (won ? 1 : 0),
            losses: (Number(current.losses) || 0) + (won ? 0 : 1),
            gameStats: {
              ...priorGameStats,
              snake: {
                ...priorSnake,
                elo: nextElo,
                gamesPlayed: (Number(priorSnake.gamesPlayed) || 0) + 1,
                wins: (Number(priorSnake.wins) || 0) + (won ? 1 : 0),
                losses: (Number(priorSnake.losses) || 0) + (won ? 0 : 1),
                processedMatchIds: [...snakeProcessed, gameId].slice(-200)
              }
            },
            lastGameId: gameId,
            lastGameAt: now,
            processedMatchIds: [...processed, gameId].slice(-200)
          }),
          xp: nextXp,
          rank: rankForXp(nextXp),
          xpHistory: xpAward ? [...(Array.isArray(current.xpHistory) ? current.xpHistory : []), { gameId, game: "Snake & Ladders", place, points: xpAward, at: now }].slice(-50) : (Array.isArray(current.xpHistory) ? current.xpHistory : []),
          processedXpMatchIds: alreadyAwarded ? xpProcessed : [...xpProcessed, gameId].slice(-200)
        };
      }, undefined, false);
      return { uid: player.uid, recorded: result.committed };
    }));
    res.json({ recorded: true, gameId, winnerUid: winner.uid, players: updated });
  } catch (error) { next(error); }
});


app.post("/api/board-games/:matchId/record", requireFirebase, authenticate, rateLimit, async (req,res,next)=>{
 try{
  const {matchId}=req.params;
  const room=await loadRoom(matchId,req.user.uid);
  const gameType=String(room.gameType||"");
  if(!["chess","uno"].includes(gameType))return res.status(400).json({error:"This room is not a Chess or UNO match."});
  const session=(await admin.database().ref("boardGameSessions/"+matchId).once("value")).val();
  const state=session?.state;
  if(!state?.finished||!Array.isArray(session.players)||!session.players.length)return res.status(409).json({error:"Only a completed board game can be recorded."});
  const winnerUid=state.winnerUid||null;
  if(winnerUid&&!session.players.some(player=>player.uid===winnerUid))return res.status(409).json({error:"The completed board game has an invalid winner."});
  const gameId=matchId+":"+String(state.startedAt||"0");
  const placements=placementsForMatch(gameType,session.players,state,session);
  const priorRatings=new Map();
  await Promise.all(session.players.map(async player=>{
   const ratingSnapshot=await admin.database().ref("players/"+player.uid+"/gameStats/"+gameType+"/elo").once("value");
   priorRatings.set(player.uid,Math.max(100,Math.min(5000,Number(ratingSnapshot.val())||1000)));
  }));
  const updated=await Promise.all(session.players.map(async player=>{
   const playerRef=admin.database().ref("players/"+player.uid);
   const result=await playerRef.transaction(current=>{
    if(!current||!current.name)return;
    const allStats=current.gameStats||{},prior=allStats[gameType]||{};
    const processed=Array.isArray(prior.processedMatchIds)?prior.processedMatchIds:[];
    const xpProcessed=Array.isArray(current.processedXpMatchIds)?current.processedXpMatchIds:[];
    const alreadyRecorded=processed.includes(gameId),alreadyAwarded=xpProcessed.includes(gameId);
    if(alreadyRecorded&&alreadyAwarded)return;
    const draw=!winnerUid||state.draw===true;
    const won=!draw&&player.uid===winnerUid;
    const lost=!draw&&!won;
    const ownElo=Math.max(100,Math.min(5000,Number(prior.elo)||1000));
    const opponents=session.players.filter(other=>other.uid!==player.uid);
    const opponentRatings=opponents.map(other=>priorRatings.get(other.uid)||1000);
    const opponentAverage=opponentRatings.length?opponentRatings.reduce((sum,value)=>sum+value,0)/opponentRatings.length:1000;
    const expected=1/(1+Math.pow(10,(opponentAverage-ownElo)/400));
    const nextElo=draw||alreadyRecorded?ownElo:Math.max(100,Math.min(5000,Math.round(ownElo+24*((won?1:0)-expected))));
    const place=Number(placements[player.uid])||0;
    const xpAward=alreadyAwarded?0:xpForPlace(place);
    const nextXp=Math.max(0,Number(current.xp)||0)+xpAward;
    const now=Date.now();
    return {...current,
     ...(alreadyRecorded?{}:{gameStats:{...allStats,[gameType]:{
      ...prior,elo:nextElo,gamesPlayed:(Number(prior.gamesPlayed)||0)+1,
      wins:(Number(prior.wins)||0)+(won?1:0),losses:(Number(prior.losses)||0)+(lost?1:0),
      draws:(Number(prior.draws)||0)+(draw?1:0),lastGameId:gameId,lastGameAt:now,
      processedMatchIds:[...processed,gameId].slice(-200)
     }}}),
     xp:nextXp,rank:rankForXp(nextXp),
     xpHistory:xpAward?[...(Array.isArray(current.xpHistory)?current.xpHistory:[]),{gameId,game:gameType==="chess"?"Chess":"UNO",place,points:xpAward,at:now}].slice(-50):(Array.isArray(current.xpHistory)?current.xpHistory:[]),
     processedXpMatchIds:alreadyAwarded?xpProcessed:[...xpProcessed,gameId].slice(-200)
    };
   },undefined,false);
   return {uid:player.uid,recorded:result.committed};
  }));
  res.json({recorded:true,gameType,gameId,winnerUid,players:updated});
 }catch(error){next(error)}
});

function boardGameId(value){return validateMatchId(value)}
app.post("/api/board-games/:matchId/start", requireFirebase, authenticate, rateLimit, async (req,res,next)=>{
 try{
  const {matchId}=req.params;if(!boardGameId(matchId))return res.status(400).json({error:"Invalid match identifier."});
  const room=(await admin.database().ref("matches/"+matchId).once("value")).val();
  if(!room)return res.status(404).json({error:"Room not found."});
  if(!room.players?.[req.user.uid])return res.status(403).json({error:"You are not a player in this room."});
  if(room.status!=="waiting"&&room.status!=="playing")return res.status(409).json({error:"This room is no longer available."});
  const type=String(room.gameType||"");
  if(!["chess","uno"].includes(type))return res.status(400).json({error:"This room is not a Chess or UNO room."});
  const roster=Object.entries(room.players).sort((a,b)=>(a[1].joinedAt||0)-(b[1].joinedAt||0)).map(([uid,p])=>({uid,name:p.name,team:p.team}));
  if(type==="chess"&&roster.length!==2)return res.status(409).json({error:"Chess starts when exactly two players have joined."});
  if(type==="uno"&&(roster.length<2||roster.length>4))return res.status(409).json({error:"UNO starts with two to four players."});
  const sessionRef=admin.database().ref("boardGameSessions/"+matchId);
  let prepared=null;try{prepared=startBoardGame(type,roster,Date.now())}catch(error){return res.status(error.status||400).json({error:error.message})}
  const tx=await sessionRef.transaction(current=>current||prepared,undefined,false);
  const session=tx.snapshot.val()||prepared;
  if(!tx.committed&&!session)return res.status(409).json({error:"Could not initialise the board game."});
  const updates={};updates["matches/"+matchId+"/status"]="playing";updates["matches/"+matchId+"/gameState"]=publicState(session);updates["matches/"+matchId+"/boardGameType"]=type;
  await admin.database().ref().update(updates);
  res.json({state:publicState(session),hand:session.hands?.[roster.findIndex(p=>p.uid===req.user.uid)]||[],alreadyStarted:!tx.committed});
 }catch(error){next(error)}
});
app.get("/api/board-games/:matchId/state", requireFirebase, authenticate, async(req,res,next)=>{
 try{
  const {matchId}=req.params;const room=await loadRoom(matchId,req.user.uid);
  if(!["chess","uno"].includes(room.gameType))return res.status(400).json({error:"This is not a Chess or UNO room."});
  const session=(await admin.database().ref("boardGameSessions/"+matchId).once("value")).val();
  if(!session)return res.status(409).json({error:"The board game has not started."});
  const index=session.players.findIndex(p=>p.uid===req.user.uid);
  res.json({state:publicState(session),hand:session.hands?.[index]||[]});
 }catch(error){next(error)}
});
app.post("/api/board-games/:matchId/action", requireFirebase, authenticate, rateLimit, async(req,res,next)=>{
 try{
  const {matchId}=req.params;const room=await loadRoom(matchId,req.user.uid);
  if(!["chess","uno"].includes(room.gameType))return res.status(400).json({error:"This is not a Chess or UNO room."});
  if(room.status!=="playing")return res.status(409).json({error:"The board game is not active."});
  let failure=null,updated=null;
  const sessionRef=admin.database().ref("boardGameSessions/"+matchId);
  const tx=await sessionRef.transaction(current=>{
   if(!current){failure=Object.assign(new Error("The board game has not started."),{status:409});return}
   try{updated=applyBoardGameAction(current,req.user.uid,req.body,Date.now());return updated}
   catch(error){failure=error;return}
  },undefined,false);
  const session=tx.snapshot.val();
  if(!tx.committed){
   if(session?.state?.lastAction?.id===req.body?.actionId)return res.json({state:publicState(session),hand:session.hands?.[session.players.findIndex(p=>p.uid===req.user.uid)]||[]});
   throw failure||Object.assign(new Error("The game changed before your action was applied. Refresh and try again."),{status:409});
  }
  const state=publicState(session);
  const publicRef=admin.database().ref("matches/"+matchId+"/gameState");
  await publicRef.transaction(current=>!current||Number(current.revision||0)<Number(state.revision||0)?state:current,undefined,false);
  const index=session.players.findIndex(p=>p.uid===req.user.uid);
  res.json({state,hand:session.hands?.[index]||[]});
 }catch(error){next(error)}
});


async function isActiveAdminUid(uid) {
  if (!uid) return false;
  try {
    const [user, role] = await Promise.all([
      admin.auth().getUser(uid),
      admin.database().ref("adminRoles/" + uid).once("value")
    ]);
    if (!user.emailVerified) return false;
    if (String(user.email || "").toLowerCase() === SUPER_ADMIN_EMAIL) return true;
    return user.customClaims?.admin === true && role.val()?.role === "admin";
  } catch (_) { return false; }
}

async function adminContactAccess(req, adminUid, playerUid) {
  if (req.user.uid === adminUid) {
    if (req.user.email_verified !== true) return false;
    if (String(req.user.email || "").toLowerCase() === SUPER_ADMIN_EMAIL) return true;
    if (req.user.admin !== true) return false;
    const role = await admin.database().ref("adminRoles/" + adminUid).once("value");
    return role.val()?.role === "admin";
  }
  if (req.user.uid !== playerUid) return false;
  return isActiveAdminUid(adminUid);
}

app.get("/api/admin/contact/verify/:adminUid", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    res.json({ activeAdmin: await isActiveAdminUid(String(req.params.adminUid || "")) });
  } catch (error) { next(error); }
});

app.get("/api/admin/contact/inbox", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const [threadsSnap, rolesSnap] = await Promise.all([
      admin.database().ref("adminChats").once("value"),
      admin.database().ref("adminRoles").once("value")
    ]);
    const roles = rolesSnap.val() || {};
    const threads = [];
    const all = threadsSnap.val() || {};
    for (const [adminUid, players] of Object.entries(all)) {
      if (!players || !players[uid] || !(await isActiveAdminUid(adminUid))) continue;
      const messages = players[uid].messages || {};
      const latest = Object.values(messages).sort((a,b) => Number(a.at || 0) - Number(b.at || 0)).at(-1);
      const adminProfile = await admin.database().ref("players/" + adminUid + "/name").once("value");
      threads.push({ adminUid, adminName: adminProfile.val() || "Royal Arena Admin", lastMessage: latest?.text || "", at: Number(latest?.at || 0) });
    }
    threads.sort((a,b) => b.at-a.at);
    res.json({ threads });
  } catch (error) { next(error); }
});

app.get("/api/admin/contact/messages/:adminUid/:playerUid", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const { adminUid, playerUid } = req.params;
    if (!/^[A-Za-z0-9_-]{20,128}$/.test(adminUid) || !/^[A-Za-z0-9_-]{20,128}$/.test(playerUid) || !(await adminContactAccess(req, adminUid, playerUid))) {
      return res.status(403).json({ error: "This administrator conversation is not available to this account." });
    }
    const snap = await admin.database().ref("adminChats/" + adminUid + "/" + playerUid + "/messages").orderByChild("at").limitToLast(100).once("value");
    const messages = [];
    snap.forEach(child => messages.push({ id: child.key, ...(child.val() || {}) }));
    res.json({ messages });
  } catch (error) { next(error); }
});

app.post("/api/admin/contact/messages/:adminUid/:playerUid", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const { adminUid, playerUid } = req.params;
    const text = String(req.body?.text || "").trim();
    if (!/^[A-Za-z0-9_-]{20,128}$/.test(adminUid) || !/^[A-Za-z0-9_-]{20,128}$/.test(playerUid) || !text || text.length > 240) {
      return res.status(400).json({ error: "A valid player and a message of 1–240 characters are required." });
    }
    if (!(await adminContactAccess(req, adminUid, playerUid))) {
      return res.status(403).json({ error: "Only an active administrator can start this conversation. Players can reply only to an administrator-initiated chat." });
    }
    const database = admin.database();
    const [adminProfile, playerProfile, existing] = await Promise.all([
      database.ref("players/" + adminUid).once("value"),
      database.ref("players/" + playerUid).once("value"),
      database.ref("adminChats/" + adminUid + "/" + playerUid + "/messages").once("value")
    ]);
    if (!adminProfile.exists() || !playerProfile.exists()) return res.status(404).json({ error: "The selected Royal Arena player could not be found." });
    if (req.user.uid === playerUid && !existing.exists()) return res.status(403).json({ error: "An administrator must start this conversation before you can reply." });
    const sender = await database.ref("players/" + req.user.uid + "/name").once("value");
    const message = { uid: req.user.uid, name: sender.val() || "Player", text, at: Date.now() };
    await database.ref("adminChats/" + adminUid + "/" + playerUid + "/messages").push(message);
    res.json({ sent: true, message });
  } catch (error) { next(error); }
});

app.get("/api/admin/overview", requireFirebase, authenticate, requireVerifiedAdmin, async (_req, res, next) => {
  try {
    const database = admin.database();
    const [playersSnap, presenceSnap, matchesSnap, rolesSnap] = await Promise.all([
      database.ref("players").once("value"), database.ref("presence").once("value"),
      database.ref("matches").once("value"), database.ref("adminRoles").once("value")
    ]);
    const players = [];
    playersSnap.forEach(child => players.push({ uid: child.key, ...(child.val() || {}) }));
    const presence = presenceSnap.val() || {}, now = Date.now();
    const online = players.filter(p => presence[p.uid]?.online === true && now - Number(presence[p.uid]?.lastSeen || 0) <= 120000)
      .map(p => ({ uid: p.uid, name: p.name || "Player", lastSeen: Number(presence[p.uid]?.lastSeen || 0) }))
      .sort((a,b) => b.lastSeen-a.lastSeen);
    const leaderboard = players.slice().sort((a,b) => (Number(b.elo)||1000)-(Number(a.elo)||1000) || (Number(b.wins)||0)-(Number(a.wins)||0))
      .map((p,i) => ({ rank:i+1, uid:p.uid, name:p.name||"Player", elo:Number(p.elo)||1000, wins:Number(p.wins)||0, losses:Number(p.losses)||0, gamesPlayed:Number(p.gamesPlayed)||0 }));
    const matches = [];
    matchesSnap.forEach(child => matches.push({ id:child.key, ...(child.val()||{}) }));
    const admins = Object.entries(rolesSnap.val()||{}).map(([uid,role])=>({uid,role:role.role||"admin",email:role.email||""}));
    res.json({ online, onlineCount:online.length, leaderboard, matchCount:matches.length, liveMatchCount:matches.filter(m=>m.status==="playing").length, admins });
  } catch(error) { next(error); }
});

app.post("/api/admin/roles", requireFirebase, authenticate, requireSuperAdmin, async (req,res,next) => {
  try {
    const email=String(req.body?.email||"").trim().toLowerCase(), action=String(req.body?.action||"");
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!["grant","revoke"].includes(action)) return res.status(400).json({error:"Enter a valid account email and choose grant or revoke."});
    if(email===SUPER_ADMIN_EMAIL) return res.status(400).json({error:"The Super Admin role cannot be changed."});
    const target=await admin.auth().getUserByEmail(email);
    if(!target.emailVerified) return res.status(400).json({error:"The account must verify its email before becoming an administrator."});
    const claims={...(target.customClaims||{})};
    if(action==="grant") claims.admin=true; else delete claims.admin;
    await admin.auth().setCustomUserClaims(target.uid,claims);
    const roleRef=admin.database().ref("adminRoles/"+target.uid);
    if(action==="grant") await roleRef.set({role:"admin",email,grantedAt:Date.now(),grantedBy:req.user.uid}); else await roleRef.remove();
    res.json({success:true,action,uid:target.uid,email,message:action==="grant"?"Administrator appointed. They must sign in again to refresh their access token.":"Administrator access revoked."});
  } catch(error) {
    if(error.code==="auth/user-not-found") return res.status(404).json({error:"No Royal Arena account exists for that email."});
    next(error);
  }
});

// Register a device's FCM token against the authenticated player. Tokens are never accepted for another UID.
app.post("/api/notifications/register", requireFirebase, authenticate, async (req,res,next) => {
 try {
  const token=String(req.body?.token||"").trim();
  if(token.length<80||token.length>4096) return res.status(400).json({error:"Invalid notification token."});
  await admin.database().ref("fcmTokens/"+req.user.uid+"/"+encodeURIComponent(token)).set({token,updatedAt:Date.now(),platform:"web"});
  res.json({registered:true});
 } catch(error){next(error);}
});
app.post("/api/notifications/send", requireFirebase, authenticate, rateLimit, async (req,res,next) => {
 try {
  const targetUid=String(req.body?.targetUid||"");
  const eventType=String(req.body?.eventType||"");
  const title=String(req.body?.title||"Royal Arena").slice(0,80);
  const body=String(req.body?.body||"You have a new update.").slice(0,180);
  const eventId=String(req.body?.eventId||Date.now()).slice(0,100);
  if(!/^[A-Za-z0-9_-]{8,128}$/.test(targetUid)||targetUid===req.user.uid||!["message","friend_request","challenge","voice_call"].includes(eventType)) return res.status(400).json({error:"Invalid notification recipient or event."});
  const db=admin.database(),from=req.user.uid;
  let authorized=false;
  if(eventType==="message"){
   const [a,b]=await Promise.all([db.ref("friends/"+from+"/"+targetUid).once("value"),db.ref("friends/"+targetUid+"/"+from).once("value")]);
   authorized=a.exists()&&b.exists();
  }else if(eventType==="friend_request"){
   const requests=await db.ref("friendRequests/"+targetUid).once("value");
   requests.forEach(child=>{if(child.val()?.from===from)authorized=true;});
  }else if(eventType==="challenge"){
   const invitations=await db.ref("challenges/"+targetUid).once("value");
   invitations.forEach(child=>{if(child.val()?.from===from)authorized=true;});
  }else if(eventType==="voice_call"){
   const calls=await db.ref("voiceCalls/"+targetUid).once("value");
   calls.forEach(child=>{const call=child.val()||{};if(call.from===from&&call.status==="ringing")authorized=true;});
  }
  if(!authorized)return res.status(403).json({error:"This notification does not match an authorized Royal Arena activity."});
  const tokenSnap=await db.ref("fcmTokens/"+targetUid).once("value");
  const tokens=Object.values(tokenSnap.val()||{}).map(x=>x?.token).filter(Boolean).slice(0,500);
  if(!tokens.length)return res.json({sent:0,reason:"No registered devices."});
  const response=await admin.messaging().sendEachForMulticast({tokens,notification:{title,body},data:{title,body,eventType,eventId,url:"/"},webpush:{notification:{icon:"/favicon.ico",badge:"/favicon.ico",tag:"royal-"+eventType+"-"+eventId},fcmOptions:{link:"/"}}});
  const removals=[];
  response.responses.forEach((item,index)=>{
   if(!item.success&&["messaging/registration-token-not-registered","messaging/invalid-registration-token"].includes(item.error?.code)){
    const token=tokens[index];removals.push(db.ref("fcmTokens/"+targetUid+"/"+encodeURIComponent(token)).remove());
   }
  });
  await Promise.all(removals);
  res.json({sent:response.successCount,failed:response.failureCount});
 }catch(error){next(error);}
});
app.post("/api/notifications/unregister", requireFirebase, authenticate, async (req,res,next) => {
 try {
  const token=String(req.body?.token||"").trim();
  if(!token) return res.status(400).json({error:"A device token is required."});
  await admin.database().ref("fcmTokens/"+req.user.uid+"/"+encodeURIComponent(token)).remove();
  res.json({removed:true});
 } catch(error){next(error);}
});
app.get("/healthz", (_req, res) => {
  if (!firebaseReady) return res.status(503).json({ status: "needs_configuration", detail: firebaseConfigError });
  res.json({ status: "ok", authority: "firebase-admin", project: PROJECT_ID });
});

app.post("/api/matches/:matchId/join", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const { matchId } = req.params;
    if (!validateMatchId(matchId)) return res.status(400).json({ error: "Invalid match identifier." });
    const roomRef = admin.database().ref("matches/" + matchId);
    const roomSnapshot = await roomRef.once("value");
    const roomBeforeJoin = roomSnapshot.val();
    if (!roomBeforeJoin) return res.status(404).json({ error: "Room not found." });
    const profileSnapshot = await admin.database().ref("players/" + req.user.uid).once("value");
    const accountProfile = profileSnapshot.val();
    if (!accountProfile || typeof accountProfile.name !== "string") return res.status(403).json({ error: "Your player profile is not ready. Reconnect and try again." });
    const alreadyMember = !!roomBeforeJoin.players?.[req.user.uid];
    if (roomBeforeJoin.visibility === "private" && !alreadyMember) {
      const suppliedCode = String(req.body.code || "").toUpperCase();
      const challenge = await admin.database().ref("challenges/" + req.user.uid + "/" + matchId).once("value");
      const invitation = challenge.val();
      let validChallenge = false;
      if (invitation && invitation.from === roomBeforeJoin.host && invitation.roomId === matchId) {
        const [hostFriend, playerFriend] = await Promise.all([
          admin.database().ref("friends/" + roomBeforeJoin.host + "/" + req.user.uid).once("value"),
          admin.database().ref("friends/" + req.user.uid + "/" + roomBeforeJoin.host).once("value")
        ]);
        validChallenge = hostFriend.exists() && playerFriend.exists();
      }
      if ((!roomBeforeJoin.joinCode || suppliedCode !== roomBeforeJoin.joinCode) && !validChallenge) {
        return res.status(403).json({ error: "A valid room code or accepted-friend challenge is required." });
      }
    }
    let outcome = null;
    const result = await roomRef.transaction((room) => {
      if (!room || room.status !== "waiting") return;
      const players = room.players || {};
      if (players[req.user.uid]) {
        outcome = { joined: true, alreadyJoined: true, player: players[req.user.uid] };
        return;
      }
      const capacity = ({ "1v1": 2, "2v1": 3, "2v2": 4, "3p": 3, "4p": 4 })[room.format];
      const count = Object.keys(players).length;
      if (!capacity || count >= capacity) return;
      const team = room.format === "3p" || room.format === "4p"
        ? count
        : room.format === "2v1"
          ? (count < 2 ? 0 : 1)
          : count % 2;
      const name = Array.from(String(accountProfile.name || "Player")).filter((character) => !".#$[]/".includes(character)).join("").slice(0, 18) || "Player";
      const joinedAt = Date.now();
      const player = { name, team, joinedAt, serverJoinedAt: joinedAt };
      outcome = { joined: true, alreadyJoined: false, player };
      return { ...room, players: { ...players, [req.user.uid]: player } };
    }, undefined, false);
    if (!result.committed && !outcome) {
      const current = result.snapshot.val();
      if (!current) return res.status(404).json({ error: "Room not found." });
      if (current.status !== "waiting") return res.status(409).json({ error: "This room is no longer accepting players." });
      return res.status(409).json({ error: "This room is full." });
    }
    res.json({ joined: true, player: outcome?.player || result.snapshot.val()?.players?.[req.user.uid] });
  } catch (error) { next(error); }
});

app.post("/api/matches/:matchId/start", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const { matchId } = req.params;
    const room = await loadRoom(matchId, req.user.uid);
    if (!canStartMatch(room, req.user.uid)) return res.status(403).json({ error: "Only a player in this room can start this match." });
    if (room.status === "playing" && room.gameState?.authorityVersion === 1) {
      return res.json({ state: room.gameState, alreadyStarted: true });
    }
    if (room.status === "playing" && room.gameState) {
      return res.status(409).json({ error: "This is an older match without server verification. Finish it or create a new room to use secure multiplayer." });
    }
    for (const [playerUid, player] of Object.entries(room.players || {})) {
      if (playerUid === room.host || player.serverJoinedAt) continue;
      const queueSnapshot = room.format === "1v1"
        ? await admin.database().ref("matchQueue/1v1/" + playerUid).once("value")
        : null;
      const queueEntry = queueSnapshot && queueSnapshot.val();
      if (!queueEntry || queueEntry.matchedRoomId !== matchId || queueEntry.matchedBy !== room.host || queueEntry.claimed !== room.host) {
        return res.status(403).json({ error: "A match roster entry could not be verified. Recreate the room and invite players to join normally." });
      }
    }

    let failure = null;
    let createdState = null;
    const roomRef = admin.database().ref("matches/" + matchId);
    const result = await roomRef.transaction((current) => {
      if (!current) {
        failure = Object.assign(new Error("This room no longer exists."), { status: 404 });
        return;
      }
      if (current.status === "playing" && current.gameState) {
        if (current.gameState.authorityVersion !== 1) {
          failure = Object.assign(new Error("This is an older match without server verification. Finish it or create a new room to use secure multiplayer."), { status: 409 });
          return;
        }
        return;
      }
      if (current.status !== "waiting") {
        failure = Object.assign(new Error("This room is not waiting to start."), { status: 409 });
        return;
      }
      const capacity = ({ "1v1": 2, "2v1": 3, "2v2": 4, "3p": 3, "4p": 4 })[current.format];
      const entries = Object.entries(current.players || {}).sort((a, b) => (Number(a[1].joinedAt) || 0) - (Number(b[1].joinedAt) || 0));
      if (!capacity || entries.length !== capacity) {
        failure = Object.assign(new Error("The room must be full before the match can start."), { status: 409 });
        return;
      }
      if (!entries.some(([uid]) => uid === req.user.uid)) {
        failure = Object.assign(new Error("The host is not in this match roster."), { status: 403 });
        return;
      }
      const now = Date.now();
      const players = entries.map(([uid, player]) => ({ uid, name: player.name, team: Number(player.team) || 0 }));
      try {
        createdState = createInitialState(players, now);
      } catch (error) {
        failure = error;
        return;
      }
      return { ...current, status: "playing", gameState: createdState };
    }, undefined, false);

    const finalRoom = result.snapshot.val();
    if (!result.committed && !(finalRoom?.status === "playing" && finalRoom.gameState)) {
      throw failure || Object.assign(new Error("The room changed before the match could start. Refresh and try again."), { status: 409 });
    }
    const gameState = finalRoom.gameState;
    await Promise.all(Object.entries(finalRoom.players || {})
      .filter(([playerUid, player]) => playerUid !== finalRoom.host && !player.serverJoinedAt)
      .map(([playerUid]) => admin.database().ref("matchQueue/1v1/" + playerUid).remove().catch(() => {})));
    if (finalRoom.visibility === "public") {
      await admin.database().ref("publicRooms/" + matchId + "/status").set("playing");
    }
    res.json({ state: gameState, alreadyStarted: !result.committed });
  } catch (error) { next(error); }
});

app.post("/api/matches/:matchId/roll", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const { matchId } = req.params;
    await loadRoom(matchId, req.user.uid);
    const id = actionId(req.body);
    const diceValue = randomInt(1, 7);
    const state = await transactGame(matchId, (current) => rollTurn(current, req.user.uid, diceValue, Date.now(), id), id);
    res.json({ state, action: state.lastAction, roll: state.lastAction && state.lastAction.roll });
  } catch (error) { next(error); }
});

app.post("/api/matches/:matchId/power", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const { matchId } = req.params;
    await loadRoom(matchId, req.user.uid);
    const id = actionId(req.body);
    const index = Number(req.body.powerIndex);
    if (!Number.isInteger(index) || index < 0 || index > 1) return res.status(400).json({ error: "Invalid power-up selection." });
    const state = await transactGame(matchId, (current) => applyPower(current, req.user.uid, index, Date.now(), id), id);
    res.json({ state, action: state.lastAction });
  } catch (error) { next(error); }
});

app.post("/api/matches/:matchId/leave", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const { matchId } = req.params;
    const room = await loadRoom(matchId, req.user.uid);
    const departedUid = String(req.body.departedUid || req.user.uid);
    if (!room.players[departedUid]) return res.status(403).json({ error: "The departing player is not in this match." });
    if (departedUid !== req.user.uid && room.presence?.[departedUid]?.online !== false) {
      return res.status(403).json({ error: "A player can only be declared disconnected after Firebase confirms they are offline." });
    }
    if (room.status === "waiting") {
      if (room.host === req.user.uid) {
        const updates = {};
        updates["matches/" + matchId + "/status"] = "closed";
        updates["matches/" + matchId + "/closedAt"] = Date.now();
        updates["publicRooms/" + matchId] = null;
        if (room.joinCode) updates["roomCodes/" + room.joinCode] = null;
        await admin.database().ref().update(updates);
        return res.json({ left: true, closed: true });
      }
      await admin.database().ref("matches/" + matchId + "/players/" + req.user.uid).remove();
      return res.json({ left: true, closed: false });
    }
    if (room.status === "playing" && ["chess","uno"].includes(room.gameType)) {
      const sessionRef = admin.database().ref("boardGameSessions/" + matchId);
      let departureError = null;
      const result = await sessionRef.transaction((current) => {
        if (!current || current.state?.finished) return;
        const departed = current.players.find((player) => player.uid === departedUid);
        if (!departed) {
          departureError = Object.assign(new Error("The departing player is not in this board game."), { status: 403 });
          return;
        }
        const winner = current.players.find((player) => player.uid !== departedUid);
        if (!winner) {
          departureError = Object.assign(new Error("There is no remaining opponent."), { status: 409 });
          return;
        }
        current.state.finished = true;
        current.state.winnerUid = winner.uid;
        current.state.finishReason = "opponent_left";
        current.state.revision = (Number(current.state.revision) || 0) + 1;
        current.state.updatedAt = Date.now();
        current.state.lastAction = { id: "leave-" + Date.now(), uid: departedUid, kind: "leave" };
        return current;
      }, undefined, false);
      const session = result.snapshot.val();
      if (departureError) throw departureError;
      if (session) {
        const state = publicState(session);
        await admin.database().ref("matches/" + matchId + "/gameState")
          .transaction((current) => !current || Number(current.revision || 0) < Number(state.revision || 0) ? state : current, undefined, false);
        return res.json({ state, changed: result.committed });
      }
    }
    if (room.status === "playing" && room.gameState?.finished) {
      const updates = {};
      if (room.host === req.user.uid || departedUid === room.host) {
        updates["matches/" + matchId + "/status"] = "closed";
        updates["matches/" + matchId + "/closedAt"] = Date.now();
        updates["publicRooms/" + matchId] = null;
        if (room.joinCode) updates["roomCodes/" + room.joinCode] = null;
      } else {
        updates["matches/" + matchId + "/players/" + departedUid] = null;
        updates["matches/" + matchId + "/presence/" + departedUid] = null;
      }
      await admin.database().ref().update(updates);
      return res.json({ left: true, closed: room.host === req.user.uid || departedUid === room.host, state: room.gameState });
    }
    const gameRef = admin.database().ref("matches/" + matchId + "/gameState");
    const result = await gameRef.transaction((current) => {
      if (!current || current.finished) return;
      try { return finishForDeparture(current, departedUid, Date.now()).state; }
      catch (_) { return; }
    }, undefined, false);
    const state = result.snapshot.val();
    res.json({ state, changed: result.committed });
  } catch (error) { next(error); }
});

app.post("/api/matches/:matchId/rematch", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const { matchId } = req.params;
    const room = await loadRoom(matchId, req.user.uid);
    const gameRef = admin.database().ref("matches/" + matchId + "/gameState");
    const stateSnapshot = await gameRef.once("value");
    const state = stateSnapshot.val();
    if (!state || !state.finished) return res.status(409).json({ error: "The current round has not finished." });
    const round = String(req.body.round || state.startedAt || "0");
    if (String(state.startedAt || "0") !== round) {
      const previousVote = room.rematchVotes?.[round]?.[req.user.uid];
      if (previousVote?.accepted === true) return res.json({ accepted: true, reset: true, state });
      return res.status(409).json({ error: "That rematch invitation belongs to an earlier round." });
    }
    await admin.database().ref("matches/" + matchId + "/rematchVotes/" + round + "/" + req.user.uid)
      .set({ accepted: true, at: Date.now() });

    const latestRoom = (await admin.database().ref("matches/" + matchId).once("value")).val() || room;
    const playerIds = Object.keys(latestRoom.players || {});
    const votes = latestRoom.rematchVotes?.[round] || {};
    const everyoneAccepted = playerIds.length >= 2 && playerIds.every((uid) => votes[uid]?.accepted === true);
    if (everyoneAccepted) {
      const reset = await gameRef.transaction((current) => {
        if (!current || !current.finished || String(current.startedAt || "0") !== round) return;
        return resetForRematch(current, Date.now());
      }, undefined, false);
      const nextState = reset.snapshot.val();
      return res.json({ accepted: true, reset: reset.committed, state: nextState });
    }
    res.json({ accepted: true, reset: false });
  } catch (error) { next(error); }
});

app.post("/api/matches/:matchId/close", requireFirebase, authenticate, rateLimit, async (req, res, next) => {
  try {
    const { matchId } = req.params;
    const room = await loadRoom(matchId, req.user.uid);
    if (room.host !== req.user.uid) return res.status(403).json({ error: "Only the room host can close this room." });
    if (room.status !== "waiting" && !(room.status === "playing" && room.gameState?.finished)) return res.status(409).json({ error: "An active match cannot be closed before it finishes." });
    const updates = {};
    updates["matches/" + matchId + "/status"] = "closed";
    updates["matches/" + matchId + "/closedAt"] = Date.now();
    updates["publicRooms/" + matchId] = null;
    if (room.joinCode) updates["roomCodes/" + room.joinCode] = null;
    await admin.database().ref().update(updates);
    res.json({ closed: true });
  } catch (error) { next(error); }
});

app.use((error, _req, res, _next) => {
  const status = Number(error.status) || 500;
  if (status >= 500) console.error("Multiplayer API error:", error.message || "Unknown error");
  res.status(status).json({ error: status >= 500 ? "The multiplayer service could not complete that action. Please try again." : error.message });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("Royal Arena multiplayer API listening on port " + PORT);
});
