let fake = 1e12; Date.now = () => fake; process.env.PORT = 0;
const ol = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && a[0].startsWith('[')) return; ol(...a); };
const S = require(__dirname + '/../../server.js');
const MAPN = process.env.MAPN || 'metro';
let A = 0, D = 0, planted = 0, defused = 0, find = [], unfound = 0;
for (let g = 0; g < +(process.argv[2] || 4); g++) {
  const r = S.simRoom('comp', MAPN, process.env.LV || 'normal', process.env.LV || 'normal', 5, {});
  S.startMatch(r);
  let pa = 0, found = false, round = -1;
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick();
    const b = r.bomb;
    if (b && b.state === 'planted' && b.plantedAt !== pa) { pa = b.plantedAt; found = false; planted++; }
    if (pa && !found && r.bombIntel?.at === pa && r.bombIntel.known) { found = true; find.push((Date.now() - pa) / 1000); }
    if (pa && b && b.state !== 'planted') { if (!found) unfound++; pa = 0; }
  }
  for (const e of r.roundLog) { e.side === 'attack' ? A++ : D++; if (e.reason === 'defuse') defused++; }
  S.rooms.delete(r.code);
}
find.sort((a, b) => a - b);
ol(MAPN, JSON.stringify({ A, D, atk: (A / (A + D)).toFixed(2), planted, defused, foundCount: find.length, unfound, findMedianS: find[find.length >> 1], findP90: find[Math.floor(find.length * 0.9)] }));
