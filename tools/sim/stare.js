// 抓「看得到敵人卻很久不開槍、也不動」的機器人（預設只看霰彈槍；ALL=1 看全部武器）
// MAPN=desert LV=hard node tools/sim/stare.js 局數
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js'); const MAP = require(__dirname + '/../../public/map.js');
const WPN = require(__dirname + '/../../public/weapons.js'); const BOT = require(__dirname + '/../../bots.js');
const NADE = require(__dirname + '/../../public/nades.js'); const { segmentBlocked } = require(__dirname + '/../../geom.js');
const MAPN = process.env.MAPN || 'desert', LV = process.env.LV || 'hard', map = MAP.get(MAPN);
const yawTo = (dx, dz) => Math.atan2(-dx, -dz), ad = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
function sight(r, p, q, now) {
  const eye = [p.x, p.y + 1.6, p.z];
  if (r.smokes?.length && NADE.segSmoke(eye, [q.x, q.y + 1.2, q.z], r.smokes, now)) return 0;
  const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, sx = -dz / l * 0.3, sz = dx / l * 0.3;
  const P = [[0, 1.05, 0], [0, 1.6, 0], [sx, 1.2, sz], [-sx, 1.2, -sz], [0, 0.4, 0]];
  let part = 0;
  for (let i = 0; i < P.length; i++) if (!segmentBlocked(eye, [q.x + P[i][0], q.y + P[i][1], q.z + P[i][2]], map.boxes)) { if (i < 2) return 2; part = 1; }
  return part;
}
const out = []; let botTicks = 0;
for (let g = 0; g < +(process.argv[2] || 6); g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  const lastShot = new Map(), track = new Map();
  r.stats = { shot(p) { lastShot.set(p.id, Date.now()); } };
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick();
    if (r.phase !== 'live') { track.clear(); continue; }
    const now = Date.now();
    for (const p of r.players.values()) {
      if (!p.alive || !p.bot) continue;
      const W = WPN.WEAPONS[p.loadout.primary];
      if (!process.env.ALL && !W?.pellets) continue;
      botTicks++;
      const c = BOT.LEVELS[p.bot.level];
      let best = null;
      for (const q of r.players.values()) {
        if (!q.alive || q.team === p.team) continue;
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (ad(p.yaw, yawTo(q.x - p.x, q.z - p.z)) > c.fov || (p.bot.blindUntil || 0) > now) continue;
        const v = sight(r, p, q, now);
        if (v && (!best || d < best.d)) best = { q, d, v };
      }
      const t = track.get(p.id);
      if (!best) { if (t) { if (t.dur >= 3000) out.push(t.rec); track.delete(p.id); } continue; }
      const shotRecently = now - (lastShot.get(p.id) || 0) < 600;
      if (!t || t.q !== best.q.id || shotRecently || Math.hypot(p.x - t.x, p.z - t.z) > 1.5) {
        if (t && t.dur >= 3000) out.push(t.rec);
        track.set(p.id, { q: best.q.id, start: now, x: p.x, z: p.z, dur: 0 });
        continue;
      }
      t.dur = now - t.start;
      if (t.dur >= 3000 && !t.rec) {
        const b = p.bot;
        t.rec = { dist: +best.d.toFixed(1), dy: +(best.q.y - p.y).toFixed(1), vis: best.v, state: b.state, target: b.target === best.q.id ? '這個敵人' : b.target ? '別人' : '沒有',
          weapon: p.loadout[p.weapon], held: p.weapon, ammo: { primary: p.ammoBy.primary, secondary: p.ammoBy.secondary }, secondary: p.loadout.secondary || null,
          notice: Math.round(b.notice?.get(best.q.id) || 0), aimOff: +ad(p.yaw, yawTo(best.q.x - p.x, best.q.z - p.z)).toFixed(2), reloading: (p.reloadUntil || 0) > now,
          side: p.team === r.attackTeam ? '攻' : '守', pos: [Math.round(p.x), Math.round(p.z)], path: !!b.path, pushing: !!b.pushing, act: p.actKind || null };
      }
      if (t.rec) t.rec.durMs = t.dur;
    }
  }
  S.rooms.delete(r.code);
}
ol(JSON.stringify({ botTicks, out }));
