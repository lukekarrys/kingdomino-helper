// Coordinate search over the evaluation weights: one-step agent with candidate weights in seat 0 vs three v6 bots.
const { run } = require('./par.js'); const KD = require('../engine.js');
const STEPS = { open: 0.25, cap: 1, plain: 0.1, centre: 3, dead: 1, harmony: 2, discard: 1.5 };
(async () => { let w = { ...KD.WEIGHTS }; const G = +process.argv[2] || 150, sweeps = +process.argv[3] || 3;
  const evalW = async x => (await run('w:' + JSON.stringify(x), 'v6', G, 4)).score;
  let best = await evalW(w); console.log('start', best, JSON.stringify(w));
  for (let s = 0; s < sweeps; s++) { const keys = Object.keys(STEPS), cands = [];
    for (const k of keys) for (const d of [-1, 1]) { const x = { ...w, [k]: +(w[k] + d * STEPS[k] / (s + 1)).toFixed(3) }; if (x[k] >= 0) cands.push([k, x]); }
    const res = []; for (let i = 0; i < cands.length; i += 4) res.push(...await Promise.all(cands.slice(i, i + 4).map(async ([k, x]) => [k, x, await evalW(x)])));
    // take the better direction of every weight that helped, then re-check the combination
    const next = { ...w }; for (const k of keys) { const b = res.filter(r => r[0] === k).sort((a, c) => c[2] - a[2])[0]; if (b && b[2] > best + 0.25) next[k] = b[1][k]; }
    const nv = await evalW(next); console.log(`sweep ${s + 1}:`, res.map(r => `${r[0]}=${r[1][r[0]]}:${r[2]}`).join(' '), '\n   combined', nv, JSON.stringify(next));
    if (nv > best) { best = nv; w = next; } else { const b = res.sort((a, c) => c[2] - a[2])[0]; if (b[2] > best) { best = b[2]; w = b[1]; console.log('   kept single best', b[0], best); } } }
  console.log('RESULT', best, JSON.stringify(w)); })();
