"use strict";

const { Chess } = require("chess.js");
const { randomInt } = require("node:crypto");

function fail(message, status = 409) {
  const error = new Error(message);
  error.status = status;
  throw error;
}
function check(condition, message, status = 409) {
  if (!condition) fail(message, status);
}
function actionKey(value) {
  check(typeof value === "string" && /^[A-Za-z0-9_-]{8,100}$/.test(value), "A valid action identifier is required.", 400);
  return value;
}
function roster(players, min = 2, max = 2) {
  check(Array.isArray(players) && players.length >= min && players.length <= max, "Invalid board-game roster.");
  const ids = new Set();
  for (const p of players) {
    check(p && typeof p.uid === "string" && p.uid.length > 0 && !ids.has(p.uid), "Invalid or duplicate player.");
    ids.add(p.uid);
  }
}
function initialChess(players, now = Date.now()) {
  roster(players, 2, 2);
  return {
    gameType: "chess", authorityVersion: 1,
    players: players.map((p, i) => ({ uid: p.uid, name: String(p.name || "Player").slice(0, 18), color: i ? "b" : "w" })),
    fen: new Chess().fen(), pgn: "", current: 0, finished: false,
    revision: 1, processedActionIds: [], startedAt: now, updatedAt: now
  };
}
function chessMove(input, uid, move, now = Date.now(), id) {
  const s = structuredClone(input);
  check(s?.gameType === "chess" && s.authorityVersion === 1, "This is not a server-authoritative Chess match.");
  check(!s.finished, "This Chess match has finished.");
  const key = actionKey(id);
  check(!s.processedActionIds.includes(key), "This action has already been processed.");
  check(s.players[s.current]?.uid === uid, "It is not your turn.");
  check(move && typeof move.from === "string" && /^[a-h][1-8]$/.test(move.from) &&
    typeof move.to === "string" && /^[a-h][1-8]$/.test(move.to), "Invalid Chess move.", 400);
  const chess = new Chess(s.fen);
  let applied;
  try { applied = chess.move({ from: move.from, to: move.to, ...(move.promotion ? { promotion: move.promotion } : {}) }); }
  catch (_) { applied = null; }
  check(applied, "That is not a legal Chess move.");
  s.fen = chess.fen(); s.pgn = chess.pgn();
  s.finished = chess.isGameOver();
  if (s.finished) {
    s.result = chess.isCheckmate() ? (chess.turn() === "w" ? "black" : "white") + "_wins" : "draw";
    s.winnerUid = chess.isCheckmate() ? s.players.find(p => p.color === (chess.turn() === "w" ? "b" : "w")).uid : null;
  } else s.current = 1 - s.current;
  s.revision += 1; s.updatedAt = now;
  s.lastAction = { id: key, uid, san: applied.san, from: applied.from, to: applied.to, promotion: applied.promotion || null, fen: s.fen };
  s.processedActionIds = [...s.processedActionIds, key].slice(-100);
  return s;
}

const UNO_COLORS = ["red", "blue", "green", "yellow"];
function makeUnoDeck() {
  const deck = [];
  for (const color of UNO_COLORS) {
    deck.push({ color, value: "0" });
    for (let n = 1; n <= 9; n++) deck.push({ color, value: String(n) }, { color, value: String(n) });
    for (const value of ["skip", "reverse", "draw2"]) for (let i = 0; i < 2; i++) deck.push({ color, value });
  }
  for (let i = 0; i < 4; i++) deck.push({ color: "wild", value: "wild" }, { color: "wild", value: "wild4" });
  for (let i = deck.length - 1; i > 0; i--) { const j = randomInt(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck;
}
function initialUno(players, now = Date.now()) {
  roster(players, 2, 4);
  const deck = makeUnoDeck();
  const rosterPlayers = players.map(p => ({ uid: p.uid, name: String(p.name || "Player").slice(0, 18), hand: [] }));
  for (let n = 0; n < 7; n++) for (const p of rosterPlayers) p.hand.push(deck.pop());
  let first = deck.pop();
  while (first.value === "wild" || first.value === "wild4") { deck.unshift(first); first = deck.pop(); }
  const s = {
    gameType: "uno", authorityVersion: 1, players: rosterPlayers, deck,
    discard: [first], current: 0, direction: 1, color: first.color,
    drawPending: 0, drawnCard: null, finished: false,
    revision: 1, processedActionIds: [], startedAt: now, updatedAt: now
  };
  if (first.value === "skip" || first.value === "draw2") s.current = 1;
  if (first.value === "draw2") s.drawPending = 2;
  if (first.value === "reverse") { s.direction = -1; if (players.length === 2) s.current = 1; }
  return s;
}
function refillUno(s) {
  if (s.deck.length) return;
  const top = s.discard.pop();
  const pool = s.discard;
  for (let i = pool.length - 1; i > 0; i--) { const j = randomInt(i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  s.deck = pool; s.discard = [top];
}
function takeUno(s, player, count) {
  const cards = [];
  for (let i = 0; i < count; i++) { refillUno(s); if (!s.deck.length) break; const card = s.deck.pop(); player.hand.push(card); cards.push(card); }
  return cards;
}
function canPlayUno(card, s, hand) {
  const top = s.discard[s.discard.length - 1];
  if (card.value === "wild4" && hand.some(c => c.color === s.color)) return false;
  return card.color === "wild" || card.color === s.color || card.value === top.value;
}
function unoAction(input, uid, action, now = Date.now(), id) {
  const s = structuredClone(input);
  check(s?.gameType === "uno" && s.authorityVersion === 1, "This is not a server-authoritative UNO match.");
  check(!s.finished, "This UNO round has finished.");
  const key = actionKey(id);
  check(!s.processedActionIds.includes(key), "This action has already been processed.");
  const index = s.players.findIndex(p => p.uid === uid);
  check(index >= 0 && index === s.current, "It is not your turn.");
  const player = s.players[index];
  check(action && typeof action.type === "string", "Invalid UNO action.", 400);
  let result = {};
  if (action.type === "draw") {
    check(!s.drawnCard, "You have already drawn this turn.");
    if (s.drawPending) {
      result.drawn = takeUno(s, player, s.drawPending);
      result.penalty = s.drawPending; s.drawPending = 0;
      s.current = (s.current + s.direction + s.players.length) % s.players.length;
    } else {
      const cards = takeUno(s, player, 1); result.drawn = cards;
      s.drawnCard = cards[0] || null;
    }
  } else if (action.type === "play") {
    const cardIndex = Number(action.cardIndex);
    check(Number.isInteger(cardIndex) && cardIndex >= 0 && cardIndex < player.hand.length, "Invalid card selection.", 400);
    const card = player.hand[cardIndex];
    check(canPlayUno(card, s, player.hand), "That UNO card cannot be played.");
    if (s.drawnCard) check(card === s.drawnCard, "After drawing, you may only play the card you just drew.");
    if (card.value === "wild" || card.value === "wild4") {
      check(UNO_COLORS.includes(action.color), "Choose a valid colour for the wild card.", 400);
    }
    player.hand.splice(cardIndex, 1); s.discard.push(card); s.color = card.color === "wild" ? action.color : card.color;
    s.drawnCard = null;
    if (player.hand.length === 0) { s.finished = true; s.winnerUid = uid; }
    else {
      if (card.value === "skip") s.current = (s.current + 2 * s.direction + s.players.length) % s.players.length;
      else if (card.value === "reverse") { s.direction *= -1; s.current = (s.current + s.direction + s.players.length) % s.players.length; }
      else if (card.value === "draw2") { s.drawPending = 2; s.current = (s.current + s.direction + s.players.length) % s.players.length; }
      else if (card.value === "wild4") { s.drawPending = 4; s.current = (s.current + s.direction + s.players.length) % s.players.length; }
      else s.current = (s.current + s.direction + s.players.length) % s.players.length;
    }
    result.played = card;
  } else if (action.type === "pass") {
    check(!!s.drawnCard, "Draw a card before ending your turn.");
    s.drawnCard = null; s.current = (s.current + s.direction + s.players.length) % s.players.length;
  } else fail("Unsupported UNO action.", 400);
  s.revision += 1; s.updatedAt = now;
  s.lastAction = { id: key, uid, type: action.type, ...result, nextPlayerUid: s.finished ? null : s.players[s.current].uid };
  s.processedActionIds = [...s.processedActionIds, key].slice(-100);
  return s;
}
function publicUnoState(s, viewerUid) {
  return {
    ...s,
    deck: undefined,
    players: s.players.map(p => ({ uid: p.uid, name: p.name, cardCount: p.hand.length, hand: p.uid === viewerUid ? p.hand : undefined })),
    drawnCard: undefined,
    lastAction: s.lastAction ? {
      ...s.lastAction,
      drawn: s.lastAction.uid === viewerUid ? s.lastAction.drawn : undefined
    } : undefined
  };
}
module.exports = { initialChess, chessMove, initialUno, unoAction, publicUnoState };
