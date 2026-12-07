"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { rankForXp, placementsForMatch, xpForPlace } = require("../progression");

test("rank thresholds put exactly 2,000 XP at Grandmaster", () => {
  assert.equal(rankForXp(0), "Fresher");
  assert.equal(rankForXp(199), "Fresher");
  assert.equal(rankForXp(200), "Beta");
  assert.equal(rankForXp(1000), "Elite");
  assert.equal(rankForXp(1999), "Elite");
  assert.equal(rankForXp(2000), "Grandmaster");
  assert.equal(rankForXp(3000), "Legend");
});

test("moderate placement awards are fixed and do not award fourth place", () => {
  assert.equal(xpForPlace(1), 25);
  assert.equal(xpForPlace(2), 18);
  assert.equal(xpForPlace(3), 12);
  assert.equal(xpForPlace(4), 0);
});

test("Snake placements use server-recorded finish and positions", () => {
  const players = [
    { uid: "p1", position: 100, team: 0 },
    { uid: "p2", position: 84, team: 1 },
    { uid: "p3", position: 65, team: 2 },
    { uid: "p4", position: 42, team: 3 }
  ];
  assert.deepEqual(placementsForMatch("snake", players, { finished: true, winnerUid: "p1" }), {
    p1: 1, p2: 2, p3: 3, p4: 4
  });
});

test("four-player free-for-all remains individual when all team fields default to zero", () => {
  const players = [
    { uid: "a", position: 100, team: 0 },
    { uid: "b", position: 82, team: 0 },
    { uid: "c", position: 64, team: 0 },
    { uid: "d", position: 40, team: 0 }
  ];
  assert.deepEqual(placementsForMatch("snake", players, { finished: true, winnerUid: "a" }), {
    a: 1, b: 2, c: 3, d: 4
  });
});

test("team Snake placements give the same place to teammates", () => {
  const players = [
    { uid: "a", position: 100, team: 0 },
    { uid: "b", position: 48, team: 0 },
    { uid: "c", position: 82, team: 1 },
    { uid: "d", position: 51, team: 1 }
  ];
  assert.deepEqual(placementsForMatch("snake", players, { finished: true, winnerUid: "a" }), {
    a: 1, b: 1, c: 2, d: 2
  });
});

test("Chess and UNO placements require a server-confirmed winner", () => {
  const players = [{ uid: "white" }, { uid: "black" }];
  assert.deepEqual(placementsForMatch("chess", players, { finished: true, winnerUid: "black" }), {
    black: 1, white: 2
  });
  assert.deepEqual(placementsForMatch("chess", players, { finished: true, winnerUid: null, draw: true }), {});
});

test("UNO runner-up ordering uses server-held hand counts", () => {
  const players = [{ uid: "a" }, { uid: "b" }, { uid: "c" }, { uid: "d" }];
  const session = { hands: [[], [{}, {}, {}], [{}], [{}, {}, {}, {}]] };
  assert.deepEqual(placementsForMatch("uno", players, { finished: true, winnerUid: "a" }, session), {
    a: 1, c: 2, b: 3, d: 4
  });
});
