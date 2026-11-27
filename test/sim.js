// Plays many simulated 4-player games (opponents take random dominoes before us) and reports the average final score.
const KD = require('../engine.js');
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
function game(strategy) {
  const deck = KD.TYPES.flatMap(t => Array(t.n).fill(t)); for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  let b = KD.newBoard(), held = null, discards = 0;
  for (let round = 0; round < 12; round++) { let line = deck.slice(round * 4, round * 4 + 4);
    for (let k = Math.floor(rnd() * 4); k > 0; k--) line.splice(Math.floor(rnd() * line.length), 1);
    const a = strategy(b, held, line); if (held) { if (a.place) b = KD.place(b, held, a.place); else discards++; } held = a.pick; }
  const a = strategy(b, held, []); if (a.place) b = KD.place(b, held, a.place); else discards++;
  return { ...KD.finalScore(b), discards };
}
const greedy = (b, held, avail) => {   // baseline: best immediate official score, no lookahead
  const sc = x => KD.finalScore(x).base; let bp = null, bv = -1;
  if (held) for (const p of KD.placements(b, held)) { const v = sc(KD.place(b, held, p)); if (v > bv) { bv = v; bp = p; } }
  const pick = avail.length ? avail.slice().sort((x, y) => (y.a.c + y.b.c) - (x.a.c + x.b.c))[0] : null; return { place: bp, pick }; };
for (const [name, s] of [['greedy baseline', greedy], ['advise', KD.advise]]) { seed = 12345; const n = 400; let tot = 0, base = 0, cen = 0, full = 0, disc = 0; const t0 = Date.now();
  for (let i = 0; i < n; i++) { const r = game(s); tot += r.total; base += r.base; cen += r.centred; full += r.full; disc += r.discards; }
  console.log(`${name.padEnd(16)} avg total ${(tot / n).toFixed(1)}  (regions ${(base / n).toFixed(1)}, centred ${(100 * cen / n).toFixed(0)}%, full ${(100 * full / n).toFixed(0)}%, discards/game ${(disc / n).toFixed(2)})  ${((Date.now() - t0) / n / 13).toFixed(1)} ms/decision`); }
