"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { canStartMatch } = require("../room-policy");

test("room host can request a match start", () => {
  const room = { host: "host_uid", players: { host_uid: { name: "Host" }, guest_uid: { name: "Guest" } } };
  assert.equal(canStartMatch(room, "host_uid"), true);
});

test("invited player who joined can request a match start", () => {
  const room = { host: "host_uid", players: { host_uid: { name: "Host" }, guest_uid: { name: "Guest" } } };
  assert.equal(canStartMatch(room, "guest_uid"), true);
});

test("non-member cannot request a match start", () => {
  const room = { host: "host_uid", players: { host_uid: { name: "Host" }, guest_uid: { name: "Guest" } } };
  assert.equal(canStartMatch(room, "spectator_uid"), false);
});
