"use strict";

// A joined participant may request the start once the server verifies the full roster.
// The route still checks room membership, capacity, and the authoritative match state.
function canStartMatch(room, uid) {
  return Boolean(room && room.players && Object.prototype.hasOwnProperty.call(room.players, uid));
}

module.exports = { canStartMatch };
