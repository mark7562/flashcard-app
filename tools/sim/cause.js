// 中路第一殺（進攻殺中路守方）：守方「為什麼沒發現 / 為什麼輸」分類統計
// 快照時間點：兇手第一次朝守方開槍（target = 守方）那一刻，以及守方死亡那一刻
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js'); const MAP = require(__dirname + '/../../public/map.js');
const WPN = require(__dirname + '/../../public/weapons.js'); const WS = WPN.WEAPONS;
const NADE = require(__dirname + '/../../public/nades.js'); const { segmentBlocked } = require(__dirname + '/../../geom.js');
const MAPN = process.env.MAPN || 'desert', map = MAP.get(MAPN);
const pts = [...map.holds.mid, ...map.entries.mid], cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cz = pts.reduce((a, q) => a + q[1], 0) / pts.length;
const RR = Math.max(...pts.map((q) => Math.hypot(q[0] - cx, q[1] - cz))) + 4, inMid = (x, z) => Math.hypot(x - cx, z - cz) < RR;
const yawTo = (dx, dz) => Math.atan2(-dx, -dz), ad = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
// 跟 bots.js canSee 同一套：2 看得到胸口或頭，1 只露肩膀或腳，0 看不到（smoke 另外回報）
function see(p, q, r, now) {
  const eye = [p.x, p.y + 1.6, p.z];
  const smoke = !!(r.smokes?.length && NADE.segSmoke(eye, [q.x, q.y + 1.2, q.z], r.smokes, now));
  const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, sx = -dz / l * 0.3, sz = dx / l * 0.3;
  const P = [[0, 1.05, 0], [0, 1.6, 0], [sx, 1.2, sz], [-sx, 1.2, -sz], [0, 0.4, 0]];
  let part = 0;
  for (let i = 0; i < P.length; i++) if (!segmentBlocked(eye, [q.x + P[i][0], q.y + P[i][1], q.z + P[i][2]], map.boxes)) { if (i < 2) { part = 2; break; } part = 1; }
  return { vis: part, smoke };
}
function snap(r, v, k, now) {
  const b = v.bot, s = see(v, k, r, now), ks = see(k, v, r, now);
  const enemies = [...r.players.values()].filter((q) => q.alive && q.team !== v.team);
  return {
    vTgt: !b.target ? 'none' : b.target === k.id ? 'killer' : 'other', state: b.state,
    blind: (b.blindUntil || 0) > now, side: !!(b.sideBlind && b.sideBlind.until > now),
    ang: +ad(v.yaw, yawTo(k.x - v.x, k.z - v.z)).toFixed(2), vis: s.vis, smoke: s.smoke, kVis: ks.vis,
    d: +Math.hypot(k.x - v.x, k.z - v.z).toFixed(1), notice: Math.round(b.notice?.get(k.id) || 0),
    walk: !!b.objMove, fall: !!(b.fall && b.fall.round === r.round), throwing: !!b.throwing, switching: (v.switchUntil || 0) > now,
    reload: (v.reloadUntil || 0) > now, hp: v.hp,
    ...(() => { const o = b.target && b.target !== k.id ? r.players.get(b.target) : null; if (!o) return {};
      const os = see(v, o, r, now); return { oAlive: o.alive, oVis: os.vis, oSmoke: os.smoke, oD: +Math.hypot(o.x - v.x, o.z - v.z).toFixed(1), oAng: +ad(v.yaw, yawTo(o.x - v.x, o.z - v.z)).toFixed(2), sinceSeen: now - (b.lastSeenAt || 0), hurtByK: b.hurtBy === k.id, sinceHurt: now - (b.hurtAt || 0) }; })(), near30: enemies.filter((q) => Math.hypot(q.x - v.x, q.z - v.z) < 30).length,
  };
}
const out = [];
for (let g = 0; g < +(process.argv[2] || 8); g++) {
  const r = S.simRoom('comp', MAPN, 'normal', 'normal', 5, {}); S.startMatch(r);
  let got = false, ph = null;
  const first = new Map(), lastHit = new Map(), hpStart = new Map();
  r.stats = {
    shot(p, w) {
      if (r.phase !== 'live' || got || !p.bot || p.team !== r.attackTeam) return;
      const v = r.players.get(p.bot.target); if (!v || !v.bot || !v.alive) return;
      const key = p.id + '>' + v.id; if (!first.has(key)) first.set(key, { ...snap(r, v, p, Date.now()), t: Date.now() });
    },
    hit(p, t, head, weapon) {
      if (r.phase !== 'live' || p.team === t.team) return;
      lastHit.set(t.id, { by: p.id, weapon, head });
      if (!hpStart.has(t.id + '>' + p.id)) hpStart.set(t.id + '>' + p.id, t.hp);
    },
    kill(k, v) {
      if (r.phase !== 'live' || got) return; got = true;
      if (!(k.team === r.attackTeam && v.bot && inMid(v.x, v.z))) return;
      const now = Date.now(), lh = lastHit.get(v.id), w = WS[lh?.weapon];
      out.push({ atShot: first.get(k.id + '>' + v.id) || null, atDeath: snap(r, v, k, now),
        wKind: !w ? 'other' : w.melee ? 'melee' : (w.throwable || w.nade || w.kind === 'nade' || w.slot === 'nade') ? 'nade' : 'gun', weapon: lh?.weapon, head: lh?.head,
        ttk: first.get(k.id + '>' + v.id) ? Date.now() - first.get(k.id + '>' + v.id).t : null, hpBefore: hpStart.get(v.id + '>' + k.id) ?? null, kHp: k.hp, vEverTargeted: !!(v.bot.lastTarget === k.id || v.bot.target === k.id) });
    },
  };
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick();
    if (r.phase !== ph) { ph = r.phase; if (ph === 'live') { got = false; first.clear(); lastHit.clear(); hpStart.clear(); } }
  }
  S.rooms.delete(r.code);
}
ol(JSON.stringify(out));
