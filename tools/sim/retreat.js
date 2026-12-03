// 撤退中的機器人：看得到兇手、準心也對著兇手，卻因為在「撤退」而沒開槍就被打死，佔所有機器人死亡的多少
// MAPN=desert LV=hard node tools/sim/retreat.js 局數
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js'); const MAP = require(__dirname + '/../../public/map.js');
const NADE = require(__dirname + '/../../public/nades.js'); const { segmentBlocked } = require(__dirname + '/../../geom.js');
const MAPN = process.env.MAPN || 'desert', LV = process.env.LV || 'hard', map = MAP.get(MAPN);
function vis(p, q, r, now) {
  const eye = [p.x, p.y + 1.6, p.z];
  if (r.smokes?.length && NADE.segSmoke(eye, [q.x, q.y + 1.2, q.z], r.smokes, now)) return 0;
  const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, sx = -dz / l * 0.3, sz = dx / l * 0.3;
  const P = [[0, 1.05, 0], [0, 1.6, 0], [sx, 1.2, sz], [-sx, 1.2, -sz], [0, 0.4, 0]];
  let part = 0;
  for (let i = 0; i < P.length; i++) if (!segmentBlocked(eye, [q.x + P[i][0], q.y + P[i][1], q.z + P[i][2]], map.boxes)) { if (i < 2) return 2; part = 1; }
  return part;
}
const yawTo = (dx, dz) => Math.atan2(-dx, -dz), ad = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
const N = +(process.argv[2] || 20);
const c = { deaths: 0, retreat: 0, retreatSaw: 0, retreatSawStill: 0, retreatSawShotLast1s: 0, byWhy: {} };
let botMin = 0;
for (let g = 0; g < N; g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  const lastShot = new Map(), why = new Map();
  r.stats = {
    shot(p) { lastShot.set(p.id, Date.now()); },
    kill(k, v) {
      if (r.phase !== 'live' || !v.bot || k.team === v.team) return;
      const now = Date.now(), b = v.bot; c.deaths++;
      if (b.state !== 'retreat') return;
      c.retreat++;
      const w = why.get(v.id) || '?'; 
      const saw = vis(v, k, r, now) > 0 && ad(v.yaw, yawTo(k.x - v.x, k.z - v.z)) < 0.3;
      if (!saw) return;
      c.retreatSaw++; c.byWhy[w] = (c.byWhy[w] || 0) + 1;
      const hs = v.history || [], a = hs[Math.max(0, hs.length - 4)], z = hs[hs.length - 1];
      if (a && z && Math.hypot(z.x - a.x, z.z - a.z) < 0.2) c.retreatSawStill++;
      if (now - (lastShot.get(v.id) || 0) < 1000) c.retreatSawShotLast1s++;
    },
  };
  const prev = new Map();
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) {
    fake += S.TICK_MS; S.tick();
    if (r.phase === 'live') for (const p of r.players.values()) if (p.bot && p.alive) {
      botMin += S.TICK_MS / 60000;
      const st = p.bot.state, ps = prev.get(p.id);
      if (st === 'retreat' && ps !== 'retreat') why.set(p.id, p.reloadUntil > Date.now() ? '換彈' : p.hp <= 35 ? '血少' : p.bot.avoidAt === Date.now() ? '距離太遠' : '其他');
      prev.set(p.id, st);
    }
  }
  S.rooms.delete(r.code);
}
ol(JSON.stringify({ MAPN, LV, games: N, botMin: Math.round(botMin), ...c }));
