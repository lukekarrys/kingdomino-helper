// Full 4-player games with the real turn order (who picked the lowest domino chooses first next round).
// Seat 0 plays the agent under test, seats 1-3 play the opponent agent. Reports seat 0's average score and win rate.
// Usage: node test/arena.js <agent> <opponent> <games> [seed]     agents: naive | v6 | tuned | sim | simK<k>R<r>
const KD = require('../engine.js'); const OLD = require('./baseline-engine.js');
const free = st => [...new Set(st.line.filter(l => !l.taken).map(l => l.id))];
const AGENTS = {
  naive: st => { const sc = b => KD.totalScore(b); let bp = null, bv = -1; if (st.held) for (const p of KD.placements(st.board, st.held)) { const v = sc(KD.place(st.board, st.held, p)); if (v > bv) { bv = v; bp = p; } }
    const f = free(st).map(id => KD.TYPES[id]); return { place: bp, pick: f.sort((x, y) => (y.a.c + y.b.c) - (x.a.c + x.b.c))[0] || null }; },
  v6: st => OLD.advise(st.board, st.held && OLD.TYPES[st.held.id], free(st).map(id => OLD.TYPES[id])),
  tuned: st => KD.advise(st.board, st.held, free(st).map(id => KD.TYPES[id])),
  sim: st => KD.advise2(st),
  easy: st => KD.adviseMode(st, 'easy'), medium: st => KD.adviseMode(st, 'medium'), hard: st => KD.adviseMode(st, 'hard'),
};
function agent(name) { if (AGENTS[name]) return AGENTS[name]; if (name.startsWith('w:')) { const wt = { ...KD.WEIGHTS, ...JSON.parse(name.slice(2)) }; return st => KD.advise(st.board, st.held, free(st).map(id => KD.TYPES[id]), wt); }
  if (name.startsWith('s:')) { const o = JSON.parse(name.slice(2)); if (o.weights) o.weights = { ...KD.WEIGHTS, ...o.weights }; return st => KD.advise2(st, o); } const m = /^simK(\d+)R(\d+)(?:O([\d.]+))?$/.exec(name); if (m) return st => KD.advise2(st, { K: +m[1], R: +m[2], ...(m[3] ? { opp: +m[3] } : {}) }); throw new Error('unknown agent ' + name); }
function playGame(agents, rng, timing) {
  const deck = KD.TYPES.flatMap(t => Array(t.n).fill(t)); for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const boards = [0, 1, 2, 3].map(() => KD.newBoard()), held = [null, null, null, null], counts = KD.TYPES.map(t => t.n);
  let order = [0, 1, 2, 3].sort(() => rng() - 0.5);
  for (let round = 1; round <= 12; round++) { const line = deck.slice((round - 1) * 4, round * 4).sort((x, y) => x.id - y.id), taken = [false, false, false, false], pos = [];
    line.forEach(t => counts[t.id]--);
    for (const pl of order) { const st = { board: boards[pl], held: held[pl], line: line.map((t, i) => ({ id: t.id, taken: taken[i] })), counts, round, players: 4 };
      const t0 = Date.now(); const a = agents[pl](st); if (pl === 0 && timing) { timing.ms += Date.now() - t0; timing.n++; timing.max = Math.max(timing.max, Date.now() - t0); }
      if (held[pl] && a.place) boards[pl] = KD.place(boards[pl], held[pl], a.place);
      const i = line.findIndex((t, i) => !taken[i] && t.id === a.pick.id); taken[i] = true; held[pl] = line[i]; pos[pl] = i; }
    order = [0, 1, 2, 3].sort((x, y) => pos[x] - pos[y]); }
  for (const pl of [0, 1, 2, 3]) { const a = agents[pl]({ board: boards[pl], held: held[pl], line: [], counts, round: 13, players: 4 }); if (a.place) boards[pl] = KD.place(boards[pl], held[pl], a.place); }
  return boards.map(b => KD.totalScore(b));
}
if (require.main === module) { const [, , A = 'tuned', B = 'v6', G = '200', SEED = '1'] = process.argv; const a = agent(A), o = agent(B); const timing = { ms: 0, n: 0, max: 0 };
  let sum = 0, sq = 0, wins = 0, osum = 0; const n = +G;
  for (let g = 0; g < n; g++) { const sc = playGame([a, o, o, o], KD.rngFrom(+SEED * 100003 + g), timing); sum += sc[0]; sq += sc[0] * sc[0]; osum += (sc[1] + sc[2] + sc[3]) / 3;
    const top = Math.max(...sc); if (sc[0] === top) wins += 1 / sc.filter(x => x === top).length; }
  const mean = sum / n, se = Math.sqrt((sq / n - mean * mean) / n);
  console.log(JSON.stringify({ agent: A, vs: B, games: n, score: +mean.toFixed(2), se: +se.toFixed(2), oppScore: +(osum / n).toFixed(2), winRate: +(wins / n).toFixed(3), msPerDecision: +(timing.ms / timing.n).toFixed(1), maxMs: timing.max })); }
module.exports = { playGame, agent };
