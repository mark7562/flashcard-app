// 沒發現近距離敵人：敵人在 25 公尺內、在視野裡、胸口或頭沒被擋（不是只露手腳），機器人卻超過 1 秒沒鎖定任何人
// MAPN=desert LV=hard node tools/sim/unnoticed.js 局數
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js'); const MAP = require(__dirname + '/../../public/map.js'); const BOT = require(__dirname + '/../../bots.js');
const NADE = require(__dirname + '/../../public/nades.js'); const { segmentBlocked } = require(__dirname + '/../../geom.js');
const MAPN = process.env.MAPN || 'desert', LV = process.env.LV || 'hard', map = MAP.get(MAPN);
function vis(p, q, r, now) {
  const eye = [p.x, p.y + 1.6, p.z];
  if (r.smokes?.length && NADE.segSmoke(eye, [q.x, q.y + 1.2, q.z], r.smokes, now)) return 0;
  for (const h of [1.05, 1.6]) if (!segmentBlocked(eye, [q.x, q.y + h, q.z], map.boxes)) return 2;
  return 0;
}
const yawTo = (dx, dz) => Math.atan2(-dx, -dz), ad = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
const N = +(process.argv[2] || 10), eps = []; let botMin = 0;
for (let g = 0; g < N; g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  const run = new Map();
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) {
    fake += S.TICK_MS; S.tick(); const now = Date.now();
    if (r.phase !== 'live') { run.clear(); continue; }
    for (const p of r.players.values()) {
      if (!p.bot || !p.alive) continue; botMin += S.TICK_MS / 60000;
      const b = p.bot, fov = (BOT.LEVELS[b.level] || BOT.LEVELS.normal).fov;
      let hit = null;
      if (!b.target && !((b.blindUntil || 0) > now) && !(b.sideBlind && b.sideBlind.until > now)) for (const q of r.players.values()) {
        if (!q.alive || q.team === p.team) continue;
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < 25 && ad(p.yaw, yawTo(q.x - p.x, q.z - p.z)) < fov && vis(p, q, r, now) === 2) { hit = { q, d }; break; }
      }
      const o = run.get(p.id);
      if (!hit) { if (o && now - o.t0 > 1000) eps.push(o.e); run.delete(p.id); continue; }
      if (!o) run.set(p.id, { t0: now, e: { ms: 0, d: +hit.d.toFixed(1), state: b.state, reload: (p.reloadUntil || 0) > now, act: p.actKind || null, throwing: !!b.throwing, notice: Math.round(b.notice?.get(hit.q.id) || 0), weapon: p.weapon } });
      else o.e.ms = now - o.t0;
    }
  }
  for (const o of run.values()) if (o.e.ms > 1000) eps.push(o.e);
  S.rooms.delete(r.code);
}
const by = (k) => eps.reduce((m, e) => ((m[e[k]] = (m[e[k]] || 0) + 1), m), {});
ol(JSON.stringify({ MAPN, LV, games: N, botMin: Math.round(botMin), episodes: eps.length, byState: by('state'), byReload: by('reload'), byAct: by('act'), byThrowing: by('throwing'), byWeapon: by('weapon'), sample: eps.slice(0, 8) }));
