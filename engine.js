// Kingdomino helper engine: tiles, photo reading, rules, scoring and the advice strategy.
// No DOM in here, so it runs in the browser and in node tests alike.
const KD = (() => {
  const W = 0, F = 1, A = 2, G = 3, S = 4, M = 5, CASTLE = 6, EMPTY = -1;
  const NAMES = ['wheat', 'forest', 'water', 'grass', 'swamp', 'mine'];
  const MAXCROWN = [1, 1, 1, 2, 2, 3];
  // [terrainA, crownsA, terrainB, crownsB, copies] -- the 48 dominoes as 33 distinct types
  const RAW = [
    [W,0,W,0,2],[F,0,F,0,4],[A,0,A,0,3],[G,0,G,0,2],[S,0,S,0,1],
    [W,0,F,0,1],[W,0,A,0,1],[W,0,G,0,1],[W,0,S,0,1],[F,0,A,0,1],[F,0,G,0,1],
    [W,1,F,0,1],[W,1,A,0,1],[W,1,G,0,1],[W,1,S,0,1],[W,1,M,0,1],
    [F,1,W,0,4],[F,1,A,0,1],[F,1,G,0,1],[A,1,W,0,2],[A,1,F,0,4],
    [W,0,G,1,1],[A,0,G,1,1],[W,0,S,1,1],[G,0,S,1,1],[M,1,W,0,1],
    [W,0,G,2,1],[A,0,G,2,1],[W,0,S,2,1],[G,0,S,2,1],[M,2,W,0,1],[S,0,M,2,2],[W,0,M,3,1]];
  const TYPES = RAW.map(([ta, ca, tb, cb, n], id) => ({ id, a: { t: ta, c: ca }, b: { t: tb, c: cb }, n }));

  // ---------- board: 9x9 with the castle fixed at the centre cell; kingdom may span at most 5x5 ----------
  const N = 9, MID = 4, CENTRE = MID * N + MID;
  const newBoard = () => { const t = new Int8Array(N * N).fill(EMPTY), c = new Int8Array(N * N); t[CENTRE] = CASTLE; return { t, c }; };
  const clone = b => ({ t: b.t.slice(), c: b.c.slice() });
  const NB = Array.from({ length: N * N }, (_, i) => { const r = (i / N) | 0, q = i % N, o = [];
    if (r > 0) o.push(i - N); if (r < N - 1) o.push(i + N); if (q > 0) o.push(i - 1); if (q < N - 1) o.push(i + 1); return o; });
  function bbox(b) { let r0 = N, r1 = -1, c0 = N, c1 = -1;
    for (let i = 0; i < N * N; i++) if (b.t[i] !== EMPTY) { const r = (i / N) | 0, q = i % N; if (r < r0) r0 = r; if (r > r1) r1 = r; if (q < c0) c0 = q; if (q > c1) c1 = q; }
    return { r0, r1, c0, c1 }; }
  // Every legal way to put `tile` down: {i, j} = cell of half a, cell of half b.
  function placements(b, tile) {
    const out = [], bb = bbox(b), same = tile.a.t === tile.b.t && tile.a.c === tile.b.c;
    const touches = (cell, terr, other) => NB[cell].some(n => n !== other && (b.t[n] === CASTLE || b.t[n] === terr));
    for (let i = 0; i < N * N; i++) { if (b.t[i] !== EMPTY) continue;
      for (const j of NB[i]) { if (b.t[j] !== EMPTY) continue; if (same && j < i) continue;
        const r0 = Math.min(bb.r0, (i / N) | 0, (j / N) | 0), r1 = Math.max(bb.r1, (i / N) | 0, (j / N) | 0);
        const c0 = Math.min(bb.c0, i % N, j % N), c1 = Math.max(bb.c1, i % N, j % N);
        if (r1 - r0 > 4 || c1 - c0 > 4) continue;
        if (touches(i, tile.a.t, j) || touches(j, tile.b.t, i)) out.push({ i, j }); } }
    return out;
  }
  function place(b, tile, p) { const n = clone(b); n.t[p.i] = tile.a.t; n.c[p.i] = tile.a.c; n.t[p.j] = tile.b.t; n.c[p.j] = tile.b.c; return n; }

  function regions(b) { const seen = new Uint8Array(N * N), out = [];
    for (let s = 0; s < N * N; s++) { if (seen[s] || b.t[s] < 0 || b.t[s] === CASTLE) continue;
      const cells = [s]; seen[s] = 1; let crowns = 0;
      for (let k = 0; k < cells.length; k++) { const x = cells[k]; crowns += b.c[x]; for (const n of NB[x]) if (!seen[n] && b.t[n] === b.t[s]) { seen[n] = 1; cells.push(n); } }
      out.push({ t: b.t[s], cells, crowns, score: cells.length * crowns }); }
    return out; }
  const isCentred = bb => bb.r0 >= MID - 2 && bb.r1 <= MID + 2 && bb.c0 >= MID - 2 && bb.c1 <= MID + 2;
  // The 5x5 window the kingdom will most plausibly end up in (the centred one while that is still possible).
  function windowOf(b) { const bb = bbox(b); return { r0: Math.min(bb.r0, Math.max(MID - 2, bb.r1 - 4)), c0: Math.min(bb.c0, Math.max(MID - 2, bb.c1 - 4)) }; }
  // Official score: regions, +10 castle in the middle (Middle Kingdom), +5 full 5x5 (Harmony).
  function finalScore(b) { const regs = regions(b), base = regs.reduce((s, r) => s + r.score, 0), bb = bbox(b);
    const filled = b.t.reduce((s, v) => s + (v !== EMPTY ? 1 : 0), 0);
    const centred = isCentred(bb) && bb.r1 - bb.r0 === 4 && bb.c1 - bb.c0 === 4, full = filled === 25;
    return { base, centred, full, total: base + (centred ? 10 : 0) + (full ? 5 : 0), regs }; }

  // ---------- strategy ----------
  // Tunable weights of the position evaluation (tuned by self-play, see test/tune.js).
  const WEIGHTS = { open: 0.25, cap: 2, plain: 0.15, centre: 10, dead: 2, harmony: 5, discard: 3 };
  const _seen = new Uint8Array(N * N), _stack = new Int16Array(N * N), _mark = new Int32Array(N * N); let _stamp = 0;
  // Fast official total: regions + 10 castle in the middle + 5 full grid.
  function totalScore(b) { const t = b.t, c = b.c; _seen.fill(0); let total = 0, filled = 0, r0 = N, r1 = -1, c0 = N, c1 = -1;
    for (let s = 0; s < N * N; s++) { const ts = t[s]; if (ts === EMPTY) continue; filled++;
      const r = (s / N) | 0, q = s % N; if (r < r0) r0 = r; if (r > r1) r1 = r; if (q < c0) c0 = q; if (q > c1) c1 = q;
      if (_seen[s] || ts === CASTLE) continue; let sp = 0, size = 0, cr = 0; _stack[sp++] = s; _seen[s] = 1;
      while (sp) { const x = _stack[--sp]; size++; cr += c[x]; const nb = NB[x]; for (let k = 0; k < nb.length; k++) { const n = nb[k]; if (!_seen[n] && t[n] === ts) { _seen[n] = 1; _stack[sp++] = n; } } }
      total += size * cr; }
    if (r0 === MID - 2 && r1 === MID + 2 && c0 === MID - 2 && c1 === MID + 2) total += 10;
    return total + (filled === 25 ? 5 : 0); }
  // Value of a position = points already scored + what the bonuses are still worth + room for crowned regions to grow.
  function evaluate(b, wt = WEIGHTS) { const t = b.t, c = b.c; _seen.fill(0); let v = 0, r0 = N, r1 = -1, c0 = N, c1 = -1;
    for (let s = 0; s < N * N; s++) if (t[s] !== EMPTY) { const r = (s / N) | 0, q = s % N; if (r < r0) r0 = r; if (r > r1) r1 = r; if (q < c0) c0 = q; if (q > c1) c1 = q; }
    const w0 = Math.min(r0, Math.max(MID - 2, r1 - 4)), q0 = Math.min(c0, Math.max(MID - 2, c1 - 4));
    const inWin = i => { const r = (i / N) | 0, q = i % N; return r >= w0 && r < w0 + 5 && q >= q0 && q < q0 + 5; };
    for (let s = 0; s < N * N; s++) { const ts = t[s]; if (_seen[s] || ts < 0 || ts === CASTLE) continue;
      let sp = 0, size = 0, cr = 0, open = 0; const stamp = ++_stamp; _stack[sp++] = s; _seen[s] = 1;
      while (sp) { const x = _stack[--sp]; size++; cr += c[x]; const nb = NB[x];
        for (let k = 0; k < nb.length; k++) { const n = nb[k]; if (t[n] === ts) { if (!_seen[n]) { _seen[n] = 1; _stack[sp++] = n; } }
          else if (t[n] === EMPTY && _mark[n] !== stamp && inWin(n)) { _mark[n] = stamp; open++; } } }
      v += size * cr + (cr ? wt.open * cr * Math.min(open, wt.cap) : (open ? wt.plain * size : 0)); }
    if (r0 >= MID - 2 && r1 <= MID + 2 && c0 >= MID - 2 && c1 <= MID + 2) v += wt.centre;
    // squares that can no longer be covered by a domino: each costs a square, and any one of them costs the full-grid bonus
    let dead = 0;
    for (let s = 0; s < N * N; s++) { if (_seen[s] || t[s] !== EMPTY || !inWin(s)) continue; let sp = 0, size = 0; _stack[sp++] = s; _seen[s] = 1;
      while (sp) { const x = _stack[--sp]; size++; const nb = NB[x]; for (let k = 0; k < nb.length; k++) { const n = nb[k]; if (!_seen[n] && t[n] === EMPTY && inWin(n)) { _seen[n] = 1; _stack[sp++] = n; } } }
      if (size & 1) dead++; }
    return v + (dead ? -wt.dead * dead : wt.harmony);
  }
  const bestAfter = (b, tile, wt = WEIGHTS) => { let best = evaluate(b, wt) - wt.discard, bp = null;   // being forced to discard
    for (const p of placements(b, tile)) { const v = evaluate(place(b, tile, p), wt); if (v > best) { best = v; bp = p; } } return { v: best, p: bp }; };
  // One-domino look-ahead (the first version of the advice; now the baseline and the shortlist generator).
  // held: tile type to place now (or null). available: tile types still free to pick (may be empty on the last turn).
  function advise(b, held, available, wt = WEIGHTS) {
    const firstMoves = held ? placements(b, held).map(p => ({ p, b: place(b, held, p) })) : [];
    const mustDiscard = !!held && firstMoves.length === 0;
    if (!firstMoves.length) firstMoves.push({ p: null, b });
    let best = null;
    for (const m of firstMoves) {
      if (!available.length) { const v = evaluate(m.b, wt); if (!best || v > best.v) best = { v, place: m.p, pick: null, pickPlace: null }; continue; }
      for (const t of available) { const a = bestAfter(m.b, t, wt); if (!best || a.v > best.v) best = { v: a.v, place: m.p, pick: t, pickPlace: a.p }; } }
    return { ...best, mustDiscard };
  }

  // ---------- look-ahead: simulate the rest of the game ----------
  const rngFrom = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const tileCrowns = id => TYPES[id].a.c + TYPES[id].b.c;
  // Players who choose before us take a domino; crowned ones go first more often. OPP = how strongly.
  function oppTake(line, rng, opp) { let tot = 0; for (const id of line) tot += 1 + opp * tileCrowns(id);
    let x = rng() * tot; for (let i = 0; i < line.length; i++) { x -= 1 + opp * tileCrowns(line[i]); if (x <= 0) { line.splice(i, 1); return; } } line.pop(); }
  // Best official total reachable by placing `tile` now (or discarding it).
  function bestTotal(b, tile) { let best = totalScore(b); for (const p of placements(b, tile)) { const v = totalScore(place(b, tile, p)); if (v > best) best = v; } return best; }
  // Play the remaining `lines` rounds quickly: random lines from the unseen pool, `k` players choosing before us
  // (k = position of our last pick in its line), greedy placement and pick. Returns the final official total.
  function rollout(b, held, k, pool, lines, players, rng, wt, opp) {
    for (let L = 0; L < lines && pool.length >= players; L++) { const line = [];
      for (let i = 0; i < players; i++) { const j = (rng() * pool.length) | 0; line.push(pool[j]); pool[j] = pool[pool.length - 1]; pool.pop(); }
      line.sort((x, y) => x - y); const orig = line.slice();
      for (let i = 0; i < k; i++) oppTake(line, rng, opp);
      if (held) { let bv = -1e9, bb = null; for (const p of placements(b, held)) { const nb = place(b, held, p), v = evaluate(nb, wt); if (v > bv) { bv = v; bb = nb; } } if (bb) b = bb; }
      let pv = -1e9, pick = line[0]; for (let i = 0; i < line.length; i++) { if (i && line[i] === line[i - 1]) continue; const v = bestAfter(b, TYPES[line[i]], wt).v; if (v > pv) { pv = v; pick = line[i]; } }
      held = TYPES[pick]; k = orig.indexOf(pick); }
    return held ? bestTotal(b, held) : totalScore(b);
  }
  // Best official total when we still place `tile`, then pick one of `avail` and place that too (the last full round).
  function bestLastRound(b, tile, avail) { const boards = tile ? placements(b, tile).map(p => place(b, tile, p)) : []; if (!boards.length) boards.push(b);
    let best = -1; for (const nb of boards) for (let i = 0; i < avail.length; i++) { if (i && avail[i] === avail[i - 1]) continue; const v = bestTotal(nb, TYPES[avail[i]]); if (v > best) best = v; } return best; }

  const SEARCH = { K: 8, R: 60, opp: 3, seed: 1 };
  // The advice. st = { board, held: type|null, line: [{id, taken}], counts: unseen copies per type (line excluded), round, players }.
  // Returns { place, pick, pickPlace, mustDiscard, ev: expected final total, evByPick: {typeId: ev}, method }.
  function advise2(st, opts = {}) { const o = { ...SEARCH, ...opts }, wt = o.weights || WEIGHTS, b = st.board, held = st.held;
    const freeIds = [...new Set(st.line.filter(l => !l.taken).map(l => l.id))], free = freeIds.map(id => TYPES[id]), lines = 12 - st.round;
    const firstMoves = held ? placements(b, held).map(p => ({ p, b: place(b, held, p) })) : [];
    const mustDiscard = !!held && firstMoves.length === 0; if (!firstMoves.length) firstMoves.push({ p: null, b });
    const finish = (best, method, evByPick = {}) => ({ place: best.m.p, pick: best.t || null, pickPlace: best.t ? bestAfter(best.m.b, best.t, wt).p : null, mustDiscard, ev: best.v, evByPick, method });
    if (!free.length) { let best = null; for (const m of firstMoves) { const v = totalScore(m.b); if (!best || v > best.v) best = { m, t: null, v }; } return finish(best, 'exact'); }
    if (lines <= 0) { let best = null; const evByPick = {};          // last pick of the game: try everything, exact
      for (const m of firstMoves) for (const t of free) { const v = bestTotal(m.b, t); if (!(evByPick[t.id] >= v)) evByPick[t.id] = v; if (!best || v > best.v) best = { m, t, v }; }
      return finish(best, 'exact', evByPick); }
    // shortlist by one-domino look-ahead: the top K overall, plus the best placement for every pick
    const cands = []; for (const m of firstMoves) for (const t of free) cands.push({ m, t, h: bestAfter(m.b, t, wt).v });
    cands.sort((x, y) => y.h - x.h); const short = cands.slice(0, o.K); for (const t of free) if (!short.some(c => c.t === t)) short.push(cands.find(c => c.t === t));
    const sorted = st.line.map(l => l.id).sort((x, y) => x - y), pool = []; st.counts.forEach((n, id) => { for (let i = 0; i < n; i++) pool.push(id); });
    // One line left and few enough unseen dominoes (4 players: exactly the last four): go through every possible final line
    // and answer each with the true best play, instead of sampling.
    let combos = null; if (lines === 1 && pool.length >= st.players && pool.length <= 8) { combos = []; const n = pool.length, m = st.players;
      (function rec(start, acc) { if (acc.length === m) { combos.push(acc.slice()); return; } for (let i = start; i < n; i++) { acc.push(pool[i]); rec(i + 1, acc); acc.pop(); } })(0, []); }
    for (const c of short) { const k = sorted.indexOf(c.t.id); let sum = 0, n = 0;
      if (combos) { const S = k ? Math.max(3, Math.ceil(60 / combos.length)) : 1; combos.forEach((line, ci) => { for (let s = 0; s < S; s++) { const avail = line.slice(), rng = rngFrom(o.seed * 7919 + ci * 31 + s); for (let i = 0; i < k; i++) oppTake(avail, rng, o.opp); sum += bestLastRound(c.m.b, c.t, avail); n++; } }); }
      else for (let i = 0; i < o.R; i++) { sum += rollout(c.m.b, c.t, k, pool.slice(), lines, st.players, rngFrom(o.seed * 7919 + i), wt, o.opp); n++; }
      c.v = sum / n; }
    let best = short[0]; const evByPick = {}; for (const c of short) { if (c.v > best.v) best = c; if (!(evByPick[c.t.id] >= c.v)) evByPick[c.t.id] = c.v; }
    return finish(best, combos ? 'all final lines' : 'simulation', evByPick);
  }

  // ---------- difficulty levels ----------
  // easy:   one-domino look-ahead on points already on the board; no planning for either bonus.
  // medium: one-domino look-ahead with the tuned evaluation (bonuses, dead squares, room to grow).
  // hard:   medium's shortlist, then simulation of the rest of the game and exact endgame.
  const EASY_WEIGHTS = { open: 0, cap: 0, plain: 0, centre: 0, dead: 0, harmony: 0, discard: 0 };
  function adviseMode(st, mode = 'hard') { if (mode === 'hard') return advise2(st);
    const free = [...new Set(st.line.filter(l => !l.taken).map(l => l.id))].map(id => TYPES[id]);
    const a = advise(st.board, st.held, free, mode === 'easy' ? EASY_WEIGHTS : WEIGHTS);
    return { place: a.place, pick: a.pick, pickPlace: a.pickPlace, mustDiscard: a.mustDiscard, ev: null, evByPick: {}, method: mode }; }

  // ---------- reading a photo ----------
  const hsv = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
    if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    return [h, mx ? d / mx : 0, mx]; };
  // Features of one half-domino: rgba pixels of the half (w x h). Terrain votes come from the inner part
  // (tolerates sloppy framing); crown-coloured pixels are counted over the whole half (crowns sit in a corner).
  // Terrain colours as (hue, saturation, value). The defaults suit warm indoor light; `learn` re-centres them on
  // dominoes the player has confirmed, because room lighting and the camera's white balance move every colour.
  const DEFAULT_PROTOS = [{ h: 35, s: 0.82, v: 0.73 }, { h: 92, s: 0.47, v: 0.37 }, { h: 205, s: 0.68, v: 0.60 }, { h: 58, s: 0.76, v: 0.58 }, { h: 25, s: 0.56, v: 0.53 }];
  const HUE_TOL = [14, 26, 14, 14, 14];        // forest varies a lot in hue; it is told apart by being dull and dark
  const colourDist = (h, s, v, p, t) => ((h - p.h) / HUE_TOL[t]) ** 2 + ((s - p.s) / 0.22) ** 2 + ((v - p.v) / 0.4) ** 2;
  // model = { learned: { terrain: {h,s,v} } }. Terrains not yet learned follow the average drift of those that are.
  function effective(model) { const L = (model && model.learned) || {}, ks = Object.keys(L); let dh = 0, ds = 0, dv = 0;
    for (const k of ks) { dh += L[k].h - DEFAULT_PROTOS[k].h; ds += L[k].s - DEFAULT_PROTOS[k].s; dv += L[k].v - DEFAULT_PROTOS[k].v; }
    if (ks.length) { dh /= ks.length; ds /= ks.length; dv /= ks.length; }
    return DEFAULT_PROTOS.map((d, t) => L[t] || { h: d.h + dh, s: d.s + ds, v: d.v + dv }); }
  // The dominant colour of a half: the busiest hue, averaged. Buildings and crowns fall outside it.
  function dominant(data, w, h) { const bins = new Float32Array(72), px = [];
    for (let y = Math.round(h * 0.12); y < h * 0.88; y++) for (let x = Math.round(w * 0.12); x < w * 0.88; x++) { const k = 4 * (y * w + x); const c = hsv(data[k], data[k + 1], data[k + 2]);
      px.push(c); if (c[2] >= 0.25) bins[Math.floor(c[0] / 5)]++; }
    let best = 0; for (let i = 0; i < 72; i++) if (bins[i] + bins[(i + 1) % 72] > bins[best] + bins[(best + 1) % 72]) best = i;
    const mid = best * 5 + 5; let n = 0, sh = 0, ss = 0, sv = 0, dark = 0;
    for (const [H, S_, V] of px) { if (V < 0.25) { dark++; continue; } if (Math.abs(H - mid) <= 12) { n++; sh += H; ss += S_; sv += V; } }
    return { h: n ? sh / n : 0, s: n ? ss / n : 0, v: n ? sv / n : 0, frac: n / px.length, dark: dark / px.length }; }
  // Teach the model what a confirmed tile's two halves look like. doms = [dominant(left), dominant(right)].
  function learn(model, tile, doms) { const eff = effective(model);
    const d = (dom, t) => t === M ? (dom.dark > 0.3 ? 0 : 3) : colourDist(dom.h, dom.s, dom.v, eff[t], t);
    const straight = d(doms[0], tile.a.t) + d(doms[1], tile.b.t) <= d(doms[0], tile.b.t) + d(doms[1], tile.a.t);
    [[doms[0], straight ? tile.a.t : tile.b.t], [doms[1], straight ? tile.b.t : tile.a.t]].forEach(([dom, t]) => {
      if (t === M || dom.frac < 0.3) return; const old = model.learned[t];
      model.learned[t] = old ? { h: old.h + 0.6 * (dom.h - old.h), s: old.s + 0.6 * (dom.s - old.s), v: old.v + 0.6 * (dom.v - old.v) } : { h: dom.h, s: dom.s, v: dom.v }; }); }

  function features(data, w, h, model, shift = 0) {
    const protos = effective(model).map(p => ({ h: p.h + shift, s: p.s, v: p.v })), votes = [0, 0, 0, 0, 0, 0], mask = new Uint8Array(w * h); let inner = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = 4 * (y * w + x); const [H, Sx, V] = hsv(data[k], data[k + 1], data[k + 2]);
      if ((H <= 20 || H >= 345) && Sx >= 0.75 && V >= 0.4) mask[y * w + x] = 1;      // the red band at the foot of a crown badge
      if (x < w * 0.12 || x > w * 0.88 || y < h * 0.12 || y > h * 0.88) continue;
      inner++;
      if (V < 0.25) { votes[M]++; continue; }
      let bt = -1, bd = 4; for (let t = 0; t < 5; t++) { const d = colourDist(H, Sx, V, protos[t], t); if (d < bd) { bd = d; bt = t; } }
      if (bt >= 0) votes[bt] += bt === S ? 0.5 : 1; }
    const tot = votes.reduce((a, c) => a + c, 0) || 1;
    return { p: votes.map(v => v / tot), raw: votes.map(v => v / (inner || 1)), crowns: countCrowns(mask, w, h) };
  }
  // Read a whole line: halves = [[leftPixels, rightPixels], ...].
  function readLine(halves, w, h, model) { return { feats: halves.map(pair => pair.map(d => features(d, w, h, model))) }; }
  // Crowns = small, wide, solid red blobs. Balloons, roofs and squid are the wrong size or shape.
  function countCrowns(mask, w, h) {
    const raw = mask; mask = new Uint8Array(w * h);                  // grow by one pixel so a speckled band stays one blob
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x;
      if (raw[i] || raw[i - 1] || raw[i + 1] || raw[i - w] || raw[i + w]) mask[i] = 1; }
    const seen = new Uint8Array(w * h), stack = []; let count = 0; const blobs = [];
    for (let s = 0; s < w * h; s++) { if (!mask[s] || seen[s]) continue;
      let x0 = w, x1 = 0, y0 = h, y1 = 0, area = 0; stack.push(s); seen[s] = 1;
      while (stack.length) { const i = stack.pop(), x = i % w, y = (i / w) | 0; area++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const n = ny * w + nx; if (mask[n] && !seen[n]) { seen[n] = 1; stack.push(n); } } }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      const ok = area >= 0.0012 * w * h && bw >= 0.07 * w && bw <= 0.62 * w && bh >= 0.03 * h && bh <= 0.2 * h && bw / bh >= 0.95 && area / (bw * bh) >= 0.4;
      const r = bw / w, n = !ok ? 0 : r <= 0.26 ? 1 : r >= 0.32 && r <= 0.5 ? 2 : r >= 0.52 ? 3 : 0; count += n;
      if (area >= 0.0006 * w * h) blobs.push({ x0, y0, bw, bh, area, n }); }
    return { count, blobs };
  }
  function halfCost(f, t, c) { return (1 - f.p[t]) + 0.6 * Math.abs(c - Math.min(MAXCROWN[t], f.crowns.count)); }
  // Rank the tile types that are still unseen (counts[id] > 0) by how well they match the two halves.
  function matchTile(fa, fb, counts) {
    return TYPES.filter(t => counts[t.id] > 0).map(t => ({ type: t,
      cost: Math.min(halfCost(fa, t.a.t, t.a.c) + halfCost(fb, t.b.t, t.b.c), halfCost(fa, t.b.t, t.b.c) + halfCost(fb, t.a.t, t.a.c)) }))
      .sort((x, y) => x.cost - y.cost);
  }

  return { W, F, A, G, S, M, CASTLE, EMPTY, N, MID, CENTRE, NAMES, TYPES, NB, newBoard, clone, bbox, placements, place, regions,
    finalScore, totalScore, evaluate, bestAfter, advise, advise2, adviseMode, rollout, rngFrom, WEIGHTS, SEARCH, features, matchTile, windowOf, isCentred, dominant, learn, effective, readLine, DEFAULT_PROTOS };
})();
if (typeof module !== 'undefined') module.exports = KD;
