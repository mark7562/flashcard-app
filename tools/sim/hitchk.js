// 打中範圍（判定）大小對平衡的影響：命中率、爆頭佔比、攻方勝率、每回合擊殺時間
// 用法：HIT_W=0.3 HIT_HEAD=0.2 MAPN=metro LV=hard node tools/sim/hitchk.js 20
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js'); const WS = require(__dirname + '/../../public/weapons.js').WEAPONS;
const MAPN = process.env.MAPN || 'metro', LV = process.env.LV || 'normal';
const G = {}, cls = (w) => (w.pellets ? 'shotgun' : w.scope === 'bolt' ? 'sniper' : w.slot === 'pistol' || w.cat === 'pistol' ? 'pistol' : 'auto');
const st = (k) => (G[k] ||= { shots: 0, hits: 0, head: 0, kills: 0 });
let rounds = 0, atkWin = 0, planted = 0, defused = 0, reasons = {}, K = { hits: 0, head: 0 }, firstKill = [], roundLen = [];
for (let g = 0; g < +(process.argv[2] || 10); g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  let liveAt = 0, fk = false, seen = 0, ph = null;
  r.stats = {
    shot(p, w) { if (r.phase !== 'live' || w.melee) return; st(cls(w)).shots++; st('all').shots++; },
    hit(p, t, head, weapon) { const w = WS[weapon]; if (r.phase !== 'live' || !w || w.melee || p.team === t.team) return; for (const k of [cls(w), 'all']) { st(k).hits++; if (head) st(k).head++; } if (t.actKind) { K.hits++; if (head) K.head++; } },
    kill() { if (r.phase !== 'live') return; if (!fk) { fk = true; firstKill.push((Date.now() - liveAt) / 1000); } },
  };
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) {
    fake += S.TICK_MS; S.tick();
    if (r.phase !== ph) { ph = r.phase; if (ph === 'live') { liveAt = Date.now(); fk = false; } }
    if (r.roundLog.length > seen) { const e = r.roundLog[seen++]; rounds++; if (e.side === 'attack') atkWin++; if (e.planted) planted++; if (e.reason === 'defuse') defused++; reasons[e.reason] = (reasons[e.reason] || 0) + 1; roundLen.push((Date.now() - liveAt) / 1000); }
  }
  S.rooms.delete(r.code);
}
const pct = (a, b) => (100 * a / Math.max(1, b)).toFixed(1) + '%', avg = (a) => (a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(1);
ol(`${MAPN} ${LV} 判定 w=${process.env.HIT_W ?? 0.30} head=${process.env.HIT_HEAD ?? 0.20} 跪=${process.env.HIT_KNEEL !== '0' ? '開' : '關'} 回合=${rounds} 攻方勝 ${pct(atkWin, rounds)} 第一殺 ${avg(firstKill)}s 回合長 ${avg(roundLen)}s`);
ol(`  下包 ${pct(planted, rounds)}  下包後拆掉 ${pct(defused, planted)}  打中跪著的人 ${K.hits} 次（爆頭 ${pct(K.head, K.hits)}）  結束原因 ${JSON.stringify(reasons)}`);
for (const [k, s] of Object.entries(G)) ol(`  ${k.padEnd(7)} 命中 ${pct(s.hits, s.shots)}  爆頭佔命中 ${pct(s.head, s.hits)}  (開 ${s.shots} 槍)`);
