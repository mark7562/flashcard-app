// 每回合第一殺：在哪、多遠、誰先看到誰、高低差、武器、雙方附近人數
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js'); const MAP = require(__dirname + '/../../public/map.js');
const MAPN = process.env.MAPN || 'desert'; const map = MAP.get(MAPN);
const out = [];
const yawTo = (dx, dz) => Math.atan2(-dx, -dz), ad = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
for (let g = 0; g < +(process.argv[2] || 6); g++) {
  const r = S.simRoom('comp', MAPN, 'normal', 'normal', 5, {}); S.startMatch(r); let la = 0, ph = null, got = false;
  r.stats = { kill(k, v) {
    if (r.phase !== 'live' || got) return; got = true;
    const near = (t) => [...r.players.values()].filter((q) => q.alive && q !== v && q.team === t && Math.hypot(q.x - v.x, q.z - v.z) < 20).length;
    out.push({ atkKill: k.team === r.attackTeam, t: +((Date.now() - la) / 1000).toFixed(1), d: +Math.hypot(k.x - v.x, k.z - v.z).toFixed(1), kx: +k.x.toFixed(1), kz: +k.z.toFixed(1), vx: +v.x.toFixed(1), vz: +v.z.toFixed(1),
      dy: +(k.y - v.y).toFixed(1), w: k.weapon === 'primary' ? k.loadout.primary : k.loadout[k.weapon], vFace: +ad(v.yaw, yawTo(k.x - v.x, k.z - v.z)).toFixed(2), kFace: +ad(k.yaw, yawTo(v.x - k.x, v.z - k.z)).toFixed(2),
      vEng: v.bot?.state === 'engage' && v.bot?.target === k.id, vMove: Math.hypot(v.vx || 0, v.vz || 0) > 1, kMove: Math.hypot(k.vx || 0, k.vz || 0) > 1, kHp: k.hp, kMates: near(k.team), vMates: near(v.team) });
  } };
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick(); if (r.phase !== ph) { ph = r.phase; if (ph === 'live') { la = Date.now(); got = false; } } }
  S.rooms.delete(r.code);
}
ol(JSON.stringify(out));
