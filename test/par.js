// Run arena.js on many cores and merge. Usage: node test/par.js <agent> <opponent> <gamesPerProc> [procs=16]
const { execFile } = require('child_process'); const path = require('path');
function run(A, B, games, procs = 16, seed0 = 1) { return Promise.all(Array.from({ length: procs }, (_, i) => new Promise((res, rej) =>
  execFile('node', [path.join(__dirname, 'arena.js'), A, B, String(games), String(seed0 + i)], { maxBuffer: 1 << 20 }, (e, out) => e ? rej(e) : res(JSON.parse(out)))))).then(rs => { const n = rs.length;
    const m = k => rs.reduce((s, r) => s + r[k], 0) / n; const score = m('score'); const se = Math.sqrt(rs.reduce((s, r) => s + r.se * r.se, 0)) / n;
    return { agent: A.slice(0, 60), vs: B, games: games * n, score: +score.toFixed(2), se: +se.toFixed(2), oppScore: +m('oppScore').toFixed(2), winRate: +m('winRate').toFixed(3), msPerDecision: +m('msPerDecision').toFixed(0), maxMs: Math.max(...rs.map(r => r.maxMs)) }; }); }
module.exports = { run };
if (require.main === module) { const [, , A, B, G, P] = process.argv; run(A, B, +G, +(P || 16)).then(r => console.log(JSON.stringify(r))); }
