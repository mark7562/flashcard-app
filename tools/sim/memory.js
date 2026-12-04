// 隊伍記憶的量測（機器人對機器人）
// sameSpot：同一個殺手、同一回合、在上一殺 10 公尺內又殺一個（40 秒內）→ 被「同一個點」連續收人頭
// sameSpotLate：同上，但離上一殺已經超過 8 秒（隊友有時間反應，記憶該派上用場的情況）
// laneSmokes：機器人因為隊伍記憶往危險視線丟的煙（舊版沒有這個功能，一定是 0）
// lostThenDied：死者 6 秒內才看到過兇手（已經看不到了），結果被他打死；turnedAway：其中死的時候臉轉開超過 60 度
// MAPN=desert LV=hard node tools/sim/memory.js 局數
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(process.cwd() + '/server.js');
const MAPN = process.env.MAPN || 'desert', LV = process.env.LV || 'hard';
const yawTo = (dx, dz) => Math.atan2(-dx, -dz), ad = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
const N = +(process.argv[2] || 20);
const c = { games: N, kills: 0, sameSpot: 0, sameSpotLate: 0, sameSpotLateLong: 0, sameSpotLong: 0, laneSmokes: 0, lostThenDied: 0, turnedAway: 0, A: 0, D: 0 };
for (let g = 0; g < N; g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  let spots = [];
  r.stats = {
    dangerSmoke() { c.laneSmokes++; },
    kill(k, v) {
      if (r.phase !== 'live' || !v.bot || !k.bot || k.team === v.team) return;
      const now = Date.now(), b = v.bot; c.kills++;
      spots = spots.filter((s) => s.round === r.round && now - s.t < 40000);
      const prev = spots.filter((s) => s.id === k.id && Math.hypot(s.x - k.x, s.z - k.z) < 10);
      if (prev.length) {
        const far = Math.hypot(k.x - v.x, k.z - v.z) > 25;
        c.sameSpot++;
        if (far) c.sameSpotLong++;
        if (now - Math.max(...prev.map((s) => s.t)) > 8000) { c.sameSpotLate++; if (far) c.sameSpotLateLong++; }
      }
      spots.push({ id: k.id, x: k.x, z: k.z, t: now, round: r.round });
      const ago = now - (b.lastSeenAt || 0);
      if (b.lastTarget === k.id && ago > 300 && ago < 6000) {
        c.lostThenDied++;
        if (ad(v.yaw, yawTo(k.x - v.x, k.z - v.z)) > 1.05) c.turnedAway++;
      }
    },
  };
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick(); }
  for (const e of r.roundLog) e.side === 'attack' ? c.A++ : c.D++;
  S.rooms.delete(r.code);
}
c.sameSpotPct = +(100 * c.sameSpot / c.kills).toFixed(1);
c.sameSpotLatePct = +(100 * c.sameSpotLate / c.kills).toFixed(1);
c.turnedAwayPct = +(100 * c.turnedAway / c.kills).toFixed(1);
ol(MAPN, LV, JSON.stringify(c));
