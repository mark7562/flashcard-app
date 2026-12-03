// 1) 中路第一殺那場對槍：誰先發現誰、守方有沒有預瞄、要轉幾度、在不在換彈、在不在撤退
// 2) 全部開槍：每邊開幾槍、命中率、命中裡爆頭佔比（只算步槍類，不算霰彈槍、刀）
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js'); const MAP = require(__dirname + '/../../public/map.js');
const WPN = require(__dirname + '/../../public/weapons.js'); const WS = WPN.WEAPONS;
const MAPN = process.env.MAPN || 'desert', map = MAP.get(MAPN);
const pts = [...map.holds.mid, ...map.entries.mid], cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cz = pts.reduce((a, q) => a + q[1], 0) / pts.length;
const RR = Math.max(...pts.map((q) => Math.hypot(q[0] - cx, q[1] - cz))) + 4, inMid = (x, z) => Math.hypot(x - cx, z - cz) < RR;
const yawTo = (dx, dz) => Math.atan2(-dx, -dz), ad = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
const duels = [], G = { atk: { shots: 0, hits: 0, head: 0, aimHead: 0 }, def: { shots: 0, hits: 0, head: 0 } };
for (let g = 0; g < +(process.argv[2] || 8); g++) {
  const r = S.simRoom('comp', MAPN, 'normal', 'normal', 5, {}); S.startMatch(r);
  let got = false, ph = null;
  const acq = new Map(); // id -> Map(tgtId -> 記錄)
  const reloadLog = new Map(); // id -> 最後一次開始換彈時間
  r.stats = {
    shot(p, w) { if (r.phase !== 'live' || w.pellets || w.melee) return; G[p.team === r.attackTeam ? 'atk' : 'def'].shots++; },
    hit(p, t, head, weapon) { const w = WS[weapon]; if (r.phase !== 'live' || !w || w.pellets || w.melee || p.team === t.team) return; const s = G[p.team === r.attackTeam ? 'atk' : 'def']; s.hits++; if (head) s.head++; },
    kill(k, v) {
      if (r.phase !== 'live' || got) return; got = true;
      if (!(k.team === r.attackTeam && v.bot && inMid(v.x, v.z))) return;
      const now = Date.now(), va = acq.get(v.id)?.get(k.id), ka = acq.get(k.id)?.get(v.id);
      duels.push({ vAcq: va ? +((now - va.t) / 1000).toFixed(2) : null, kAcq: ka ? +((now - ka.t) / 1000).toFixed(2) : null, vPre: va?.pre, vTurn: va?.turn, vReact: va?.react, kReact: ka?.react, kTurn: ka?.turn,
        vReloadAtAcq: va?.rel, vReloadAtDeath: v.reloadUntil > now, vReloadRecent: now - (reloadLog.get(v.id) || -1e9) < 3000, vFall: !!(v.bot.fall && v.bot.fall.round === r.round), vMove: va?.move,
        d: +Math.hypot(k.x - v.x, k.z - v.z).toFixed(1), vHp: v.hp, kHp: k.hp });
    },
  };
  const prevTgt = new Map(), prevRel = new Map();
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick();
    if (r.phase !== ph) { ph = r.phase; if (ph === 'live') { got = false; acq.clear(); } }
    if (r.phase !== 'live') continue;
    const now = Date.now();
    for (const q of r.players.values()) {
      if (!q.alive || !q.bot) continue;
      const b = q.bot;
      if ((q.reloadUntil || 0) > now && !(prevRel.get(q.id) > now)) reloadLog.set(q.id, now);
      prevRel.set(q.id, q.reloadUntil || 0);
      if (b.target && b.target !== prevTgt.get(q.id)) {
        const t = r.players.get(b.target);
        if (t) { const m = acq.get(q.id) || new Map(); acq.set(q.id, m);
          if (!m.has(t.id)) m.set(t.id, { t: now, turn: +ad(q.yaw, yawTo(t.x - q.x, t.z - q.z)).toFixed(2), pre: ad(q.yaw, yawTo(t.x - q.x, t.z - q.z)) < 0.35 && (b.moveK || 0) < 0.2, react: +((b.reactAt - now) / 1000).toFixed(2), rel: (q.reloadUntil || 0) > now, move: +(b.moveK || 0).toFixed(2) }); }
      }
      prevTgt.set(q.id, b.target);
    }
  }
  S.rooms.delete(r.code);
}
ol(JSON.stringify({ duels, G }));
