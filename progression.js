"use strict";

const XP_AWARDS = Object.freeze({ 1: 25, 2: 18, 3: 12 });
const RANKS = Object.freeze([
  { name: "Fresher", min: 0 },
  { name: "Beta", min: 200 },
  { name: "Alpha", min: 500 },
  { name: "Elite", min: 1000 },
  { name: "Grandmaster", min: 2000 },
  { name: "Legend", min: 3000 }
]);

function rankForXp(value) {
  const xp = Math.max(0, Math.floor(Number(value) || 0));
  return [...RANKS].reverse().find((rank) => xp >= rank.min).name;
}

function placementsForMatch(gameType, players, state, session) {
  if (!Array.isArray(players) || !players.length || !state?.finished) return {};
  if (gameType !== "snake" && state.draw === true) return {};
  const ordered = players.slice();
  if (gameType === "snake") {
    const teamCounts = new Map();
    for (const player of ordered) {
      const team = Number(player.team) || 0;
      teamCounts.set(team, (teamCounts.get(team) || 0) + 1);
    }
    const hasTeams = ordered.length === 4 && teamCounts.size === 2 && [...teamCounts.values()].every((count) => count === 2);
    if (hasTeams) {
      const teams = new Map();
      for (const player of ordered) {
        const team = Number(player.team) || 0;
        const entry = teams.get(team) || { team, score: 0, players: [] };
        entry.score = Math.max(entry.score, Number(player.position) || 0);
        entry.players.push(player);
        teams.set(team, entry);
      }
      const winner = ordered.find((p) => p.uid === state.winnerUid);
      const winnerTeam = winner ? Number(winner.team) || 0 : null;
      const sortedTeams = [...teams.values()].sort((a, b) => {
        if (a.team === winnerTeam) return -1;
        if (b.team === winnerTeam) return 1;
        return b.score - a.score;
      });
      const result = {};
      let place = 1;
      let previousScore = null;
      sortedTeams.forEach((entry, index) => {
        if (index && entry.score !== previousScore && entry.team !== winnerTeam) place = index + 1;
        entry.players.forEach((player) => { result[player.uid] = place; });
        previousScore = entry.score;
      });
      return result;
    }
    ordered.sort((a, b) => {
      if (a.uid === state.winnerUid) return -1;
      if (b.uid === state.winnerUid) return 1;
      return (Number(b.position) || 0) - (Number(a.position) || 0);
    });
  } else {
    if (!state.winnerUid) return {};
    ordered.sort((a, b) => {
      if (a.uid === state.winnerUid) return -1;
      if (b.uid === state.winnerUid) return 1;
      if (gameType === "uno") {
        const ai = players.findIndex((p) => p.uid === a.uid);
        const bi = players.findIndex((p) => p.uid === b.uid);
        return (session?.hands?.[ai]?.length ?? 99) - (session?.hands?.[bi]?.length ?? 99);
      }
      return 0;
    });
  }
  const result = {};
  let place = 1;
  for (let i = 0; i < ordered.length; i++) {
    if (i > 0) {
      const score = gameType === "snake" ? Number(ordered[i].position) || 0 : i;
      const priorScore = gameType === "snake" ? Number(ordered[i - 1].position) || 0 : i - 1;
      if (score !== priorScore) place = i + 1;
    }
    result[ordered[i].uid] = place;
  }
  return result;
}

function xpForPlace(place) {
  return XP_AWARDS[Number(place)] || 0;
}

module.exports = { XP_AWARDS, RANKS, rankForXp, placementsForMatch, xpForPlace };
