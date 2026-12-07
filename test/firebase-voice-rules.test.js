import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const rules = JSON.parse(readFileSync(new URL("../database.rules.json", import.meta.url), "utf8")).rules;

test("voice calls are restricted to the called player and the authenticated caller", () => {
  const call = rules.voiceCalls["$toUid"];
  assert.match(call[".read"], /auth\.uid === \$toUid/);
  assert.match(call["$callId"][".write"], /friends/);
  assert.match(call["$callId"][".write"], /adminCallSessions/);
  assert.match(call["$callId"][".validate"], /ringing\|accepted\|declined\|ended\|missed/);
});

test("call status can only be read or changed by the caller or recipient", () => {
  const call = rules.voiceCallStatus["$uid"]["$callId"];
  assert.match(call[".read"], /auth\.uid === \$uid/);
  assert.match(call[".read"], /data\.child\('to'\)/);
  assert.match(call[".write"], /data\.child\('from'\)/);
  assert.match(call[".write"], /data\.child\('to'\)/);
});

test("WebRTC signalling requires accepted friends, room co-members, or an authorised admin call", () => {
  const signal = rules.voiceSignals["$session"]["$fromUid"]["$toUid"];
  for (const key of [".read", ".write"]) {
    assert.match(signal[key], /friends/);
    assert.match(signal[key], /matches/);
    assert.match(signal[key], /adminCallSessions/);
  }
  assert.match(signal[".write"], /auth\.uid === \$fromUid/);
});

test("room voice membership is limited to players already in that match", () => {
  const room = rules.voiceRooms["$roomId"];
  assert.match(room[".read"], /matches/);
  assert.match(room.members["$uid"][".write"], /auth\.uid === \$uid/);
  assert.match(room.members["$uid"][".write"], /players/);
});

test("admin call sessions require a verified admin and are visible only to call participants", () => {
  const session = rules.adminCallSessions["$session"];
  assert.match(session[".read"], /auth\.uid === data\.child\('from'\)/);
  assert.match(session[".write"], /auth\.token\.admin === true/);
  assert.match(session[".write"], /email_verified === true/);
});
