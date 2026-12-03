// 沙漠：下包前守方被打死的位置＋兇手位置；也記進攻方的
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js');
const out = { def: [], atk: [] };
for (let g = 0; g < +(process.argv[2] || 6); g++) {
  const r = S.simRoom('comp', 'desert', 'normal', 'normal', 5, {}); S.startMatch(r); let la = 0, ph = null;
  r.stats = { kill(k, v) { if (r.phase === 'live' && r.bomb?.state !== 'planted') (v.team === r.attackTeam ? out.atk : out.def).push([+v.x.toFixed(1), +v.z.toFixed(1), +k.x.toFixed(1), +k.z.toFixed(1), +k.y.toFixed(1), +((Date.now() - la) / 1000).toFixed(1)]); } };
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick(); if (r.phase !== ph) { ph = r.phase; if (ph === 'live') la = Date.now(); } }
  S.rooms.delete(r.code);
}
ol(JSON.stringify(out));
