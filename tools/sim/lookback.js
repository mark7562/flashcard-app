// 進攻方進點後「邊走邊回頭看背後」的時間：在包點 25 公尺內、沒在交戰、正在走（>2 m/s），臉跟走的方向差超過 120 度
// 原因分開算：盯著剛打死的人倒下的地方（corpse）、其他
// MAPN=desert LV=hard node tools/sim/lookback.js 局數   （在要量的版本資料夾裡執行）
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; console.log = () => {};
const S = require(process.cwd() + '/server.js'); const MAP = require(process.cwd() + '/public/map.js');
const MAPN = process.env.MAPN || 'desert', LV = process.env.LV || 'hard', map = MAP.get(MAPN);
const ad = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
const c = { games: 0, onSiteMovingS: 0, lookBackS: 0, corpseS: 0 };
const dt = 1 / 20;
for (let g = 0; g < +(process.argv[2] || 10); g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r); c.games++;
  const deadAt = [];
  r.stats = { kill(k, v) { deadAt.push({ x: v.x, z: v.z, t: Date.now() }); } };
  const prev = new Map();
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) {
    fake += S.TICK_MS; S.tick(); if (!r.stats) r.stats = { kill(k, v) { deadAt.push({ x: v.x, z: v.z, t: Date.now() }); } };
    if (r.phase !== 'live') { prev.clear(); continue; }
    const now = Date.now();
    for (const p of r.players.values()) {
      if (!p.bot || !p.alive || p.team !== r.attackTeam) continue;
      const pv = prev.get(p.id); prev.set(p.id, [p.x, p.z]);
      if (!pv || p.bot.state === 'engage') continue;
      const vx = (p.x - pv[0]) / dt, vz = (p.z - pv[1]) / dt, sp = Math.hypot(vx, vz);
      if (sp < 2 || !map.sites.some((s) => Math.hypot(p.x - s.c[0], p.z - s.c[1]) < 25)) continue;
      c.onSiteMovingS += dt;
      const myaw = Math.atan2(-vx, -vz);
      if (ad(p.yaw, myaw) < 2.1) continue;
      c.lookBackS += dt;
      // 臉對著 5 秒內有人倒下的地方（10 度內）
      if (deadAt.some((d) => now - d.t < 5000 && ad(p.yaw, Math.atan2(-(d.x - p.x), -(d.z - p.z))) < 0.18)) c.corpseS += dt;
    }
  }
  S.rooms.delete(r.code);
}
c.lookBackPct = +(100 * c.lookBackS / c.onSiteMovingS).toFixed(1);
c.corpseShareOfLookBack = +(100 * c.corpseS / (c.lookBackS || 1)).toFixed(1);
for (const k of ['onSiteMovingS', 'lookBackS', 'corpseS']) c[k] = Math.round(c[k]);
process.stdout.write(MAPN + ' ' + LV + ' ' + JSON.stringify(c) + '\n');
