// 煙霧相關：機器人站在敵人煙裡的時間、「剛從煙裡出來的人」打輸還是打贏
// MAPN=desert LV=hard node tools/sim/smoke.js 局數
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(process.cwd() + '/server.js'); const NADE = require(process.cwd() + '/public/nades.js');
const MAPN = process.env.MAPN || 'desert', LV = process.env.LV || 'hard';
const N = +(process.argv[2] || 10);
const c = { smokes: 0, botSecInSmoke: 0, botMin: 0, emergeKills: 0, emergeDeaths: 0, kills: 0 };
const inSmoke = (p, r, now) => (r.smokes || []).some((s) => Math.abs(p.y - s.y) < 2.5 && NADE.smokeRadius(s, now) > 1.5 && Math.hypot(p.x - s.x, p.z - s.z) < NADE.smokeRadius(s, now) * 0.9);
for (let g = 0; g < N; g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  const lastIn = new Map(); let seenSm = new Set();
  r.stats = {
    kill(k, v) {
      if (r.phase !== 'live' || k.team === v.team) return;
      const now = Date.now(); c.kills++;
      const ke = now - (lastIn.get(k.id) || -1e9) < 1500, ve = now - (lastIn.get(v.id) || -1e9) < 1500;
      if (ke && !ve) c.emergeKills++; // 剛從煙裡出來的人贏
      if (ve && !ke) c.emergeDeaths++; // 剛從煙裡出來的人輸
    },
  };
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) {
    fake += S.TICK_MS; S.tick(); const now = Date.now();
    if (r.phase !== 'live') continue;
    for (const s of r.smokes || []) if (!seenSm.has(s.id)) { seenSm.add(s.id); c.smokes++; }
    for (const p of r.players.values()) {
      if (!p.bot || !p.alive) continue;
      c.botMin += S.TICK_MS / 60000;
      if (inSmoke(p, r, now)) { lastIn.set(p.id, now); c.botSecInSmoke += S.TICK_MS / 1000; }
    }
  }
  S.rooms.delete(r.code);
}
c.botMin = Math.round(c.botMin); c.botSecInSmoke = Math.round(c.botSecInSmoke);
ol(JSON.stringify({ MAPN, LV, games: N, ...c, emergeWinPct: +(100 * c.emergeKills / Math.max(1, c.emergeKills + c.emergeDeaths)).toFixed(1) }));
