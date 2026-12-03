// 交叉火力規則：每一次「正在打 A 卻被 B 打中」都記下來，觸發了沒、為什麼沒觸發、觸發後怎樣
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js'); const MAP = require(__dirname + '/../../public/map.js');
const NADE = require(__dirname + '/../../public/nades.js'); const { segmentBlocked } = require(__dirname + '/../../geom.js');
const MAPN = process.env.MAPN || 'desert', map = MAP.get(MAPN);
const pts = [...map.holds.mid, ...map.entries.mid], cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cz = pts.reduce((a, q) => a + q[1], 0) / pts.length;
const RR = Math.max(...pts.map((q) => Math.hypot(q[0] - cx, q[1] - cz))) + 4, inMid = (x, z) => Math.hypot(x - cx, z - cz) < RR;
function vis(p, q, r, now) {
  const eye = [p.x, p.y + 1.6, p.z];
  if (r.smokes?.length && NADE.segSmoke(eye, [q.x, q.y + 1.2, q.z], r.smokes, now)) return 0;
  const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, sx = -dz / l * 0.3, sz = dx / l * 0.3;
  const P = [[0, 1.05, 0], [0, 1.6, 0], [sx, 1.2, sz], [-sx, 1.2, -sz], [0, 0.4, 0]];
  let part = 0;
  for (let i = 0; i < P.length; i++) if (!segmentBlocked(eye, [q.x + P[i][0], q.y + P[i][1], q.z + P[i][2]], map.boxes)) { if (i < 2) return 2; part = 1; }
  return part;
}
const ev = []; const why = {}; let candidates = 0;
for (let g = 0; g < +(process.argv[2] || 4); g++) {
  const r = S.simRoom('comp', MAPN, 'normal', 'normal', 5, {}); S.startMatch(r);
  const open = []; // 追蹤中的事件
  const deathBy = new Map(); // 受害者 id → { by, t }
  r.stats = {
    xfire(p, o) {
      if (r.phase !== 'live') return;
      candidates++;
      if (!o.ok) why[o.why] = (why[o.why] || 0) + 1; else why.triggered = (why.triggered || 0) + 1;
      const now = Date.now();
      const e = { side: p.team === r.attackTeam ? 'atk' : 'def', mid: inMid(p.x, p.z), branch: !o.ok ? 'none:' + o.why : o.cover ? 'cover' : 'turn', hp0: p.hp,
        coverD: o.ok && o.cover ? +Math.hypot(o.cover[0] - p.x, o.cover[1] - p.z).toFixed(1) : null, dA: +Math.hypot(o.a.x - p.x, o.a.z - p.z).toFixed(1), dT: +Math.hypot(o.tgt.x - p.x, o.tgt.z - p.z).toFixed(1),
        reachMs: null, visAtReach: null, dmgBeforeReach: 0, died3: false, died5: false, killedBy: null, kills5: 0, shots: 0, stuck: false, reengageMs: null };
      open.push({ e, p, aId: o.a.id, tId: o.tgt.id, t0: now, cover: o.ok ? o.cover : null, last: [p.x, p.z], still: 0 });
    },
    shot(p) { for (const o of open) if (o.p === p) o.e.shots++; },
    kill(k, v) {
      const now = Date.now();
      for (const o of open) {
        if (o.p === v) { const dt = now - o.t0; o.e.killedBy = k.id === o.aId ? 'B（交叉火力那個）' : k.id === o.tId ? 'A（原本在打的）' : '第三個人'; if (dt < 3000) o.e.died3 = true; if (dt < 5000) o.e.died5 = true; }
        if (o.p === k && now - o.t0 < 5000) o.e.kills5++;
      }
    },
  };
  let ph = null;
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick();
    if (r.phase !== ph) { ph = r.phase; for (const o of open.splice(0)) ev.push(o.e); }
    const now = Date.now();
    for (let j = open.length - 1; j >= 0; j--) {
      const o = open[j], p = o.p, b = p.bot, e = o.e;
      if (!p.alive || now - o.t0 > 5000) { ev.push(e); open.splice(j, 1); continue; }
      if (e.branch === 'cover' && e.reachMs === null) {
        e.dmgBeforeReach = e.hp0 - p.hp;
        const atCover = Math.hypot(p.x - o.cover[0], p.z - o.cover[1]) < 1.2;
        if (atCover || b.state !== 'retreat') {
          e.reachMs = now - o.t0; e.leftEarly = !atCover ? b.state : null;
          const A = r.players.get(o.aId), T = r.players.get(o.tId);
          e.visAtReach = { B: A && A.alive ? vis(A, p, r, now) : 'dead', A: T && T.alive ? vis(T, p, r, now) : 'dead' };
        }
        const mv = Math.hypot(p.x - o.last[0], p.z - o.last[1]); o.last = [p.x, p.z];
        if (mv < 0.02) o.still++; else o.still = 0;
        if (o.still > 20) e.stuck = true;
      }
      if (e.reachMs !== null && e.reengageMs === null && b.state === 'engage') e.reengageMs = now - o.t0;
    }
  }
  for (const o of open) ev.push(o.e);
  S.rooms.delete(r.code);
}
ol(JSON.stringify({ candidates, why, ev }));
