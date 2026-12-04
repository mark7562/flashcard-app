// 炸彈埋了、攻方死光之後：守方多久拆掉（秒），以及有多少次來不及（炸了）
// MAPN=desert LV=hard node tools/sim/cleanup.js 局數   （在要量的版本資料夾裡執行）
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; console.log = () => {};
const S = require(process.cwd() + '/server.js');
const MAPN = process.env.MAPN || 'desert', LV = process.env.LV || 'hard';
const ts = []; let exploded = 0;
for (let g = 0; g < +(process.argv[2] || 10); g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  let t0 = 0, rd = -1;
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) {
    fake += S.TICK_MS; S.tick();
    const b = r.bomb;
    if (r.phase === 'live' && b?.state === 'planted' && !t0 && rd !== r.round && ![...r.players.values()].some((q) => q.alive && q.team === r.attackTeam)) { t0 = Date.now(); rd = r.round; }
    if (t0 && b && b.state !== 'planted') { if (b.state === 'defused') ts.push((Date.now() - t0) / 1000); else exploded++; t0 = 0; }
    if (t0 && r.round !== rd) t0 = 0;
  }
  S.rooms.delete(r.code);
}
ts.sort((a, b) => a - b);
process.stdout.write(JSON.stringify({ MAPN, LV, cases: ts.length + exploded, defused: ts.length, exploded, medianS: ts[ts.length >> 1], avgS: +(ts.reduce((a, b) => a + b, 0) / (ts.length || 1)).toFixed(1) }) + '\n');
