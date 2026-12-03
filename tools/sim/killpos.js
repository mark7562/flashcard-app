// 進攻方在 B 地道口／連接道（x14~26, z-23~-8）下包前被打死：死在哪、兇手站在哪
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require((process.env.ROOT || __dirname + '/../..') + '/server.js');
const out = [];
for (let g = 0; g < +(process.argv[2] || 16); g++) {
  const r = S.simRoom('comp', 'metro', 'normal', 'normal', 5, {}); S.startMatch(r);
  r.stats = { kill(k, v) { if (r.phase === 'live' && v.team === r.attackTeam && r.bomb?.state !== 'planted' && v.x >= 14 && v.x < 26 && v.z >= -23 && v.z < -8) out.push([+v.x.toFixed(1), +v.z.toFixed(1), +k.x.toFixed(1), +k.z.toFixed(1), +k.y.toFixed(1)]); } };
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick(); }
  S.rooms.delete(r.code);
}
ol(JSON.stringify(out));
