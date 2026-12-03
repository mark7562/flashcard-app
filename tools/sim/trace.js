// 沙漠：中路第一殺的守方死者，死前 6 秒在做什麼
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js');
const out = [];
for (let g = 0; g < +(process.argv[2] || 5); g++) {
  const r = S.simRoom('comp', 'desert', 'normal', 'normal', 5, {}); S.startMatch(r); let la = 0, ph = null, got = false, nextSnap = 0;
  const tr = new Map();
  r.stats = { kill(k, v) {
    if (r.phase !== 'live' || got) return; got = true;
    if (k.team === r.attackTeam && Math.abs(v.x) < 20 && v.z > -30 && v.z < 20 && v.bot) {
      const b = v.bot;
      out.push({ t: +((Date.now() - la) / 1000).toFixed(1), role: b.role, plan: r.botPlan?.def, hold: b.holdPt && b.holdPt.map((x) => +x.toFixed(1)), pos: [+v.x.toFixed(1), +v.z.toFixed(1)], killer: [+k.x.toFixed(1), +k.z.toFixed(1)], trace: (tr.get(v.id) || []).slice(-12) });
    }
  } };
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick();
    if (r.phase !== ph) { ph = r.phase; if (ph === 'live') { la = Date.now(); got = false; tr.clear(); } }
    if (r.phase === 'live' && Date.now() >= nextSnap) { nextSnap = Date.now() + 500;
      for (const q of r.players.values()) if (q.alive && q.bot && q.team !== r.attackTeam) {
        const b = q.bot, now = Date.now(); const a = tr.get(q.id) || []; tr.set(q.id, a);
        a.push({ s: b.state, x: +q.x.toFixed(1), z: +q.z.toFixed(1), dh: b.holdPt ? +Math.hypot(q.x - b.holdPt[0], q.z - b.holdPt[1]).toFixed(1) : null, peek: !!b.peek, fall: !!(b.fall && b.fall.round === r.round), heard: now - (b.heardAt || 0) < 3000, seen: now - (b.lastSeenAt || 0) < 3000, hurt: now - (b.hurtAt || 0) < 3000, push: !!b.pushFwd || !!b.pushing });
        if (a.length > 20) a.shift();
      }
    }
  }
  S.rooms.delete(r.code);
}
ol(JSON.stringify(out));
