"use strict";
const { randomInt } = require("node:crypto");

const LADDERS = [[3,22],[8,30],[20,41],[28,55],[36,57],[44,64],[51,72],[71,92],[80,99]];
const SNAKES = [[17,7],[26,5],[32,11],[39,19],[48,29],[54,34],[59,40],[63,43],[67,50],[74,52],[82,61],[87,24],[91,73],[95,75],[98,79]];
const POWER_TILES = [12,24,37,49,62,76,89,96];
const POWER_TYPES = ["shield","knockback","blockade","boost"];

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function assert(condition, message, status = 409) {
  if (!condition) {
    const error = new Error(message);
    error.status = status;
    throw error;
  }
}

function validatePlayers(players) {
  assert(Array.isArray(players) && players.length >= 2 && players.length <= 4, "Invalid match roster.");
  const seen = new Set();
  for (const player of players) {
    assert(player && typeof player.uid === "string" && player.uid.length > 0, "Invalid player identity.");
    assert(!seen.has(player.uid), "Duplicate player in match.");
    seen.add(player.uid);
    assert(Number.isInteger(Number(player.team)) && Number(player.team) >= 0 && Number(player.team) <= 3, "Invalid player team.");
  }
}

function createInitialState(players, now = Date.now()) {
  validatePlayers(players);
  return {
    authorityVersion: 1,
    players: players.map((p) => ({
      uid: p.uid,
      name: String(p.name || "Player").slice(0, 18),
      team: Number(p.team) || 0,
      position: 0,
      powers: [],
      shieldCharges: 0,
      nextRollBonus: 0
    })),
    current: 0,
    lastRoll: 0,
    finished: false,
    rolling: false,
    blockedSquares: [],
    powerupTilesRemaining: POWER_TILES.slice(),
    revision: 1,
    processedActionIds: [],
    startedAt: now,
    updatedAt: now
  };
}

function normaliseState(input) {
  assert(input && input.authorityVersion === 1 && Array.isArray(input.players), "This match was not created by the secure multiplayer service. Start a new room.");
  const state = clone(input);
  validatePlayers(state.players);
  assert(Number.isInteger(Number(state.current)) && Number(state.current) >= 0 && Number(state.current) < state.players.length, "Invalid active turn.");
  state.current = Number(state.current);
  state.players = state.players.map((p) => ({
    uid: p.uid,
    name: String(p.name || "Player").slice(0, 18),
    team: Number(p.team) || 0,
    position: Math.max(0, Math.min(100, Number(p.position) || 0)),
    powers: Array.isArray(p.powers) ? p.powers.filter((x) => POWER_TYPES.includes(x)).slice(0, 2) : [],
    shieldCharges: Math.max(0, Number(p.shieldCharges) || 0),
    nextRollBonus: Math.max(0, Number(p.nextRollBonus) || 0)
  }));
  state.blockedSquares = Array.isArray(state.blockedSquares) ? state.blockedSquares.filter((b) => b && Number.isInteger(Number(b.square)) && Number(b.square) >= 1 && Number(b.square) <= 100).slice(0, 20) : [];
  const remaining = Array.isArray(state.powerupTilesRemaining)
    ? state.powerupTilesRemaining
    : typeof state.powerupTilesRemaining === "string"
      ? state.powerupTilesRemaining.split(",").filter(Boolean).map(Number)
      : POWER_TILES;
  state.powerupTilesRemaining = [...new Set(remaining.map(Number).filter((n) => POWER_TILES.includes(n)))];
  state.revision = Math.max(1, Number(state.revision) || 1);
  state.processedActionIds = Array.isArray(state.processedActionIds) ? state.processedActionIds.filter((id) => typeof id === "string").slice(-100) : [];
  state.startedAt = Number(state.startedAt) || Date.now();
  return state;
}

function rollTurn(input, uid, roll, now = Date.now(), actionId) {
  const state = normaliseState(input);
  assert(!state.finished, "This match has already finished.");
  assert(Number.isInteger(roll) && roll >= 1 && roll <= 6, "Invalid dice result.");
  const active = state.players[state.current];
  assert(active.uid === uid, "It is not your turn.");
  assert(typeof actionId === "string" && actionId.length >= 8 && actionId.length <= 100, "Invalid action identifier.", 400);
  assert(!state.processedActionIds.includes(actionId), "This action has already been processed.");

  const player = state.players[state.current];
  const fromPosition = player.position;
  const bonus = player.nextRollBonus;
  let steps = roll + bonus;
  if (bonus > 0 && fromPosition + steps > 100 && fromPosition + roll <= 100) steps = roll;

  let landedPosition = fromPosition;
  let blocked = false;
  let validMove = true;
  let effect = null;

  if ((fromPosition === 0 && roll !== 6) || fromPosition + steps > 100) {
    validMove = false;
  } else {
    player.nextRollBonus = 0;
    for (let step = 1; step <= steps; step += 1) {
      const nextSquare = fromPosition + step;
      const barrierIndex = state.blockedSquares.findIndex((barrier) =>
        Number(barrier.square) === nextSquare &&
        Number(barrier.ownerIndex) !== state.current &&
        (barrier.ownerTeam == null || Number(barrier.ownerTeam) !== player.team)
      );
      if (barrierIndex >= 0) {
        state.blockedSquares.splice(barrierIndex, 1);
        blocked = true;
        break;
      }
      player.position = nextSquare;
    }
    landedPosition = player.position;

    if (!blocked) {
      const ladder = LADDERS.find(([bottom]) => bottom === landedPosition);
      const snake = SNAKES.find(([head]) => head === landedPosition);
      if (ladder) {
        player.position = ladder[1];
        effect = { type: "ladder", from: ladder[0], to: ladder[1] };
      } else if (snake && player.shieldCharges > 0) {
        player.shieldCharges -= 1;
        effect = { type: "shield", from: snake[0], to: snake[0] };
      } else if (snake) {
        player.position = snake[1];
        effect = { type: "snake", from: snake[0], to: snake[1] };
      }
    }

    const powerTileIndex = state.powerupTilesRemaining.indexOf(player.position);
    if (powerTileIndex >= 0) {
      state.powerupTilesRemaining.splice(powerTileIndex, 1);
      if (player.powers.length < 2) {
        const type = POWER_TYPES[randomInt(POWER_TYPES.length)];
        player.powers.push(type);
        effect = { ...(effect || {}), powerup: type };
      } else {
        effect = { ...(effect || {}), powerup: "inventory_full" };
      }
    }
  }

  state.lastRoll = roll;
  state.finished = player.position === 100;
  if (state.finished) {
    state.winnerUid = player.uid;
  } else if (!validMove || roll !== 6) {
    state.current = (state.current + 1) % state.players.length;
  }
  state.rolling = false;
  state.revision += 1;
  state.updatedAt = now;
  state.rollEvent = { id: actionId, uid, value: roll, startedAt: now };
  const action = {
    id: actionId,
    uid,
    roll,
    fromPosition,
    landedPosition,
    finalPosition: player.position,
    validMove,
    blocked,
    effect,
    nextPlayerUid: state.finished ? null : state.players[state.current].uid,
    finished: state.finished
  };
  state.lastAction = action;
  state.processedActionIds.push(actionId);
  state.processedActionIds = state.processedActionIds.slice(-100);
  return { state, action };
}

function applyPower(input, uid, powerIndex, now = Date.now(), actionId) {
  const state = normaliseState(input);
  assert(!state.finished, "This match has already finished.");
  const player = state.players[state.current];
  assert(player.uid === uid, "It is not your turn.");
  assert(!state.rolling, "Wait until the dice roll is complete.");
  assert(Number.isInteger(powerIndex) && powerIndex >= 0 && powerIndex < player.powers.length, "That power-up is not available.", 400);

  assert(typeof actionId === "string" && actionId.length >= 8 && actionId.length <= 100, "Invalid action identifier.", 400);
  assert(!state.processedActionIds.includes(actionId), "This action has already been processed.");
  const type = player.powers.splice(powerIndex, 1)[0];
  let effect = { type };
  if (type === "shield") {
    player.shieldCharges += 1;
  } else if (type === "knockback") {
    const target = state.players.find((candidate, index) => index !== state.current && Number(candidate.team) !== Number(player.team));
    if (target) {
      const from = target.position;
      target.position = Math.max(0, target.position - 2);
      effect = { type, targetUid: target.uid, from, to: target.position };
    } else {
      player.powers.push(type);
      effect = { type, returned: true };
    }
  } else if (type === "blockade") {
    const square = Math.max(1, player.position - 1);
    state.blockedSquares.push({ square, ownerIndex: state.current, ownerTeam: player.team, id: actionId });
    effect = { type, square };
  } else if (type === "boost") {
    player.nextRollBonus += 3;
  }

  state.revision += 1;
  state.updatedAt = now;
  state.lastAction = { id: actionId, uid, kind: "power", effect };
  state.processedActionIds.push(actionId);
  state.processedActionIds = state.processedActionIds.slice(-100);
  return { state, action: state.lastAction };
}

function finishForDeparture(input, departedUid, now = Date.now()) {
  const state = normaliseState(input);
  if (state.finished) return { state, changed: false };
  const departed = state.players.find((p) => p.uid === departedUid);
  assert(departed, "The departing player is not in this match.", 403);
  const winner = state.players.find((p) => p.uid !== departedUid && Number(p.team) !== Number(departed.team))
    || state.players.find((p) => p.uid !== departedUid);
  assert(winner, "There is no remaining opponent.");
  state.finished = true;
  state.rolling = false;
  state.winnerUid = winner.uid;
  state.leftUid = departedUid;
  state.finishReason = "opponent_left";
  state.revision += 1;
  state.updatedAt = now;
  state.lastAction = { id: "leave-" + now, uid: departedUid, kind: "leave" };
  return { state, changed: true };
}

function resetForRematch(input, now = Date.now()) {
  const state = normaliseState(input);
  assert(state.finished, "The current round is not finished.");
  const fresh = createInitialState(state.players.map((p) => ({ uid: p.uid, name: p.name, team: p.team })), now);
  fresh.revision = state.revision + 1;
  return fresh;
}

module.exports = {
  LADDERS, SNAKES, POWER_TILES, POWER_TYPES,
  createInitialState, normaliseState, rollTurn, applyPower,
  finishForDeparture, resetForRematch
};
