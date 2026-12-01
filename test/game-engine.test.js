"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createInitialState, rollTurn, applyPower, finishForDeparture, resetForRematch
} = require("../game-engine");

function stateAt(positions, current = 0, extra = {}) {
  const base = createInitialState(positions.map((position, index) => ({
    uid: "uid-" + index,
    name: "Player " + index,
    team: index
  })), 1000);
  base.players.forEach((player, index) => { player.position = positions[index]; });
  base.powerupTilesRemaining = [];
  base.current = current;
  return { ...base, ...extra };
}

test("a six enters the board and retains the extra turn", () => {
  const result = rollTurn(stateAt([0, 0]), "uid-0", 6, 2000, "action_0001");
  assert.equal(result.state.players[0].position, 6);
  assert.equal(result.state.current, 0);
  assert.equal(result.action.validMove, true);
});

test("a non-six at the start leaves the piece off-board and passes the turn", () => {
  const result = rollTurn(stateAt([0, 0]), "uid-0", 4, 2000, "action_0002");
  assert.equal(result.state.players[0].position, 0);
  assert.equal(result.state.current, 1);
  assert.equal(result.action.validMove, false);
});

test("landing on a ladder moves the player to its top", () => {
  const result = rollTurn(stateAt([2, 0]), "uid-0", 1, 2000, "action_0003");
  assert.equal(result.state.players[0].position, 22);
  assert.deepEqual(result.action.effect, { type: "ladder", from: 3, to: 22 });
});

test("landing on an unshielded snake moves the player to its tail", () => {
  const result = rollTurn(stateAt([16, 0]), "uid-0", 1, 2000, "action_0004");
  assert.equal(result.state.players[0].position, 7);
  assert.deepEqual(result.action.effect, { type: "snake", from: 17, to: 7 });
});

test("a shield blocks the snake and is consumed", () => {
  const input = stateAt([16, 0]);
  input.players[0].shieldCharges = 1;
  const result = rollTurn(input, "uid-0", 1, 2000, "action_0005");
  assert.equal(result.state.players[0].position, 17);
  assert.equal(result.state.players[0].shieldCharges, 0);
  assert.equal(result.action.effect.type, "shield");
});

test("an exact 100 wins, while an overshoot does not move", () => {
  const won = rollTurn(stateAt([94, 0]), "uid-0", 6, 2000, "action_0006");
  assert.equal(won.state.players[0].position, 100);
  assert.equal(won.state.finished, true);
  assert.equal(won.state.winnerUid, "uid-0");

  const overshoot = rollTurn(stateAt([98, 0]), "uid-0", 3, 2000, "action_0007");
  assert.equal(overshoot.state.players[0].position, 98);
  assert.equal(overshoot.state.current, 1);
  assert.equal(overshoot.state.finished, false);
});

test("a boost is consumed when it permits a legal shortened move", () => {
  const input = stateAt([98, 0]);
  input.players[0].nextRollBonus = 3;
  const result = rollTurn(input, "uid-0", 1, 2000, "action_0008");
  assert.equal(result.state.players[0].position, 99);
  assert.equal(result.state.players[0].nextRollBonus, 0);
});

test("an opposing blockade stops the move before its square and is consumed", () => {
  const input = stateAt([4, 0]);
  input.blockedSquares = [{ square: 6, ownerIndex: 1, ownerTeam: 1, id: "barrier" }];
  const result = rollTurn(input, "uid-0", 3, 2000, "action_0009");
  assert.equal(result.state.players[0].position, 5);
  assert.equal(result.action.blocked, true);
  assert.equal(result.state.blockedSquares.length, 0);
});

test("power-ups can only be used by the player whose turn it is", () => {
  const input = stateAt([8, 0]);
  input.players[0].powers = ["shield"];
  assert.throws(() => applyPower(input, "uid-1", 0, 2000, "power_0010"), /not your turn/i);
  const result = applyPower(input, "uid-0", 0, 2000, "power_0011");
  assert.equal(result.state.players[0].shieldCharges, 1);
  assert.deepEqual(result.state.players[0].powers, []);
});

test("knockback affects an opposing player by two squares", () => {
  const input = stateAt([8, 10]);
  input.players[0].powers = ["knockback"];
  const result = applyPower(input, "uid-0", 0, 2000, "power_0012");
  assert.equal(result.state.players[1].position, 8);
});

test("departure records the remaining player as winner", () => {
  const result = finishForDeparture(stateAt([30, 40]), "uid-0", 2000);
  assert.equal(result.state.finished, true);
  assert.equal(result.state.winnerUid, "uid-1");
  assert.equal(result.state.finishReason, "opponent_left");
});

test("rematch resets positions, inventory and round state while advancing revision", () => {
  const input = stateAt([45, 72], 1, { finished: true, winnerUid: "uid-0", revision: 9 });
  input.players[0].powers = ["boost"];
  input.players[0].shieldCharges = 2;
  const fresh = resetForRematch(input, 3000);
  assert.deepEqual(fresh.players.map((player) => player.position), [0, 0]);
  assert.deepEqual(fresh.players.map((player) => player.powers), [[], []]);
  assert.equal(fresh.current, 0);
  assert.equal(fresh.finished, false);
  assert.equal(fresh.revision, 10);
  assert.equal(fresh.startedAt, 3000);
});

test("a player cannot roll out of turn or forge a finished state", () => {
  assert.throws(() => rollTurn(stateAt([5, 0]), "uid-1", 2, 2000, "action_0013"), /not your turn/i);
  assert.throws(() => rollTurn(stateAt([5, 0], 0, { finished: true }), "uid-0", 2, 2000, "action_0014"), /already finished/i);
});


test("previously processed action IDs cannot be replayed", () => {
  const first = rollTurn(stateAt([5, 0]), "uid-0", 2, 2000, "action_replay_01");
  const second = rollTurn(first.state, "uid-1", 2, 3000, "action_next_001");
  assert.equal(second.state.current, 0);
  assert.throws(
    () => rollTurn(second.state, "uid-0", 2, 4000, "action_replay_01"),
    /already been processed/i
  );
});


test("legacy client-authoritative states are rejected", () => {
  const legacy = stateAt([5, 0]);
  delete legacy.authorityVersion;
  assert.throws(
    () => rollTurn(legacy, "uid-0", 2, 2000, "action_legacy_01"),
    /not created by the secure multiplayer service/i
  );
});


test("boost power-ups stack using the existing three-step bonus rule", () => {
  const input = stateAt([8, 0]);
  input.players[0].powers = ["boost", "boost"];
  const first = applyPower(input, "uid-0", 0, 2000, "power_boost_01");
  const second = applyPower(first.state, "uid-0", 0, 3000, "power_boost_02");
  assert.equal(second.state.players[0].nextRollBonus, 6);
});


test("departure in a team match awards victory to an opposing team", () => {
  const teamRoster = [
    { uid: "uid-a", name: "A", team: 0 },
    { uid: "uid-b", name: "B", team: 0 },
    { uid: "uid-c", name: "C", team: 1 },
    { uid: "uid-d", name: "D", team: 1 }
  ];
  const state = createInitialState(teamRoster, 1000);
  const result = finishForDeparture(state, "uid-a", 2000);
  const winner = result.state.players.find((player) => player.uid === result.state.winnerUid);
  assert.equal(result.state.finished, true);
  assert.notEqual(winner.team, 0);
});
