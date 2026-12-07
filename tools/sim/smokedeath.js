// 電腦「進敵人煙裡（或剛穿出來）被打死」：多常發生、哪一方、包下了沒、為什麼進去、身上還有什麼投擲物
// 用法：MAPN=desert LV=hard node tools/sim/smokedeath.js 場數
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js'); const NADE = require(__dirname + '/../../public/nades.js');
const MAPN = process.env.MAPN || 'metro', LV = process.env.LV || 'hard';
const inSm = (p, r, now) => (r.smokes || []).some((s) => s.team != null && s.team !== p.team && Math.abs(p.y - s.y) < 2.5 && Math.hypot(p.x - s.x, p.z - s.z) < NADE.smokeRadius(s, now) * 0.9);
const o = { deaths: 0, smokeDeaths: 0, by: {} }, add = (k) => (o.by[k] = (o.by[k] || 0) + 1);
for (let g = 0; g < +(process.argv[2] || 10); g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  const lastIn = new Map(), why = new Map();
  r.stats = { kill(k, v) {
    if (r.phase !== 'live' || !v.bot) return;
    o.deaths++;
    const t = lastIn.get(v.id);
    if (!(t && Date.now() - t < 1500)) return;
    o.smokeDeaths++;
    const side = v.team === r.attackTeam ? '攻' : '守', planted = r.bomb?.state === 'planted' ? '包下了' : '包沒下';
    const nades = ['throw1', 'throw2'].filter((s) => v.nadesLeft?.[s] > 0).map((s) => v.loadout[s]).join('+') || '沒投擲物';
    add(`${side}/${planted}/${why.get(v.id) || '?'}/${nades}`);
    add(`總計 ${side}/${planted}`);
  } };
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) {
    fake += S.TICK_MS; S.tick();
    if (r.phase !== 'live' || i % 2) continue;
    const now = Date.now();
    for (const p of r.players.values()) {
      if (!p.bot || !p.alive) continue;
      if (inSm(p, r, now)) {
        if (!(lastIn.get(p.id) > now - 1500)) {
          const b = p.bot, urgent = (r.bomb?.state === 'planted' && (r.bomb.explodeAt || 0) - now < 15000) || r.phaseUntil - now < 15000;
          why.set(p.id, b.state === 'engage' ? '交戰中' : p.actKind ? '下包拆包' : urgent ? '時間不夠' : b.smokeWaitAt && now - b.smokeWaitAt >= 4000 ? '等4秒硬闖' : '其他');
        }
        lastIn.set(p.id, now);
      }
    }
  }
  S.rooms.delete(r.code);
}
ol(`${MAPN} ${LV} 電腦陣亡 ${o.deaths}，其中在敵人煙裡（或剛出來 1.5 秒內）${o.smokeDeaths}（${(100 * o.smokeDeaths / Math.max(1, o.deaths)).toFixed(1)}%）`);
for (const [k, n] of Object.entries(o.by).sort((a, b) => b[1] - a[1])) ol('  ' + k, n);
