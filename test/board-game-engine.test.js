"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { initialChess, chessMove, initialUno, unoAction, publicUnoState } = require("../board-game-engine");

const players = [{ uid: "player-one", name: "One" }, { uid: "player-two", name: "Two" }];
test("Chess creates an isolated server-authoritative starting position", () => {
  const state = initialChess(players, 1000);
  assert.equal(state.gameType, "chess");
  assert.equal(state.fen.split(" ")[1], "w");
  assert.equal(state.players.length, 2);
});
test("Chess accepts a legal move and advances the turn", () => {
  const state = chessMove(initialChess(players, 1000), "player-one", { from: "e2", to: "e4" }, 2000, "chess_move_001");
  assert.equal(state.current, 1);
  assert.equal(state.lastAction.san, "e4");
  assert.equal(state.revision, 2);
});
test("Chess rejects illegal moves, out-of-turn moves and replays", () => {
  const start = initialChess(players, 1000);
  assert.throws(() => chessMove(start, "player-one", { from: "e2", to: "e5" }, 2000, "chess_bad_001"), /legal Chess move/i);
  assert.throws(() => chessMove(start, "player-two", { from: "e7", to: "e5" }, 2000, "chess_turn_001"), /not your turn/i);
  const next = chessMove(start, "player-one", { from: "e2", to: "e4" }, 2000, "chess_replay_01");
  assert.throws(() => chessMove(next, "player-two", { from: "e7", to: "e5" }, 3000, "chess_replay_01"), /already been processed/i);
});
test("UNO deals seven cards to each player and does not expose opponents' hands", () => {
  const state = initialUno(players, 1000);
  assert.equal(state.gameType, "uno");
  assert.deepEqual(state.players.map(p => p.hand.length), [7, 7]);
  const view = publicUnoState(state, "player-one");
  assert.equal(view.players[0].hand.length, 7);
  assert.equal(view.players[1].hand, undefined);
  assert.equal(view.players[1].cardCount, 7);
  assert.equal(view.deck, undefined);
});
test("UNO draw action is authoritative and advances revision", () => {
  const state = initialUno(players, 1000);
  const next = unoAction(state, state.players[0].uid, { type: "draw" }, 2000, "uno_draw_001");
  assert.equal(next.players[0].hand.length, 8);
  assert.equal(next.revision, 2);
  assert.equal(next.current, 0);
});
test("UNO rejects out-of-turn actions, duplicate actions and invalid card indexes", () => {
  const state = initialUno(players, 1000);
  assert.throws(() => unoAction(state, "player-two", { type: "draw" }, 2000, "uno_turn_001"), /not your turn/i);
  assert.throws(() => unoAction(state, "player-one", { type: "play", cardIndex: 999 }, 2000, "uno_bad_001"), /Invalid card selection/i);
  const next = unoAction(state, "player-one", { type: "draw" }, 2000, "uno_replay_01");
  assert.throws(() => unoAction(next, "player-one", { type: "pass" }, 3000, "uno_replay_01"), /already been processed/i);
});
