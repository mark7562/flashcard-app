// 分包點看攻守：電腦這回合打哪個點、什麼打法 → 下包率、攻方勝率；再記雙方下包前的死亡位置（給 mapsvg 畫熱點）
// 用法：MAPN=metro LV=hard PROG=1 OUT=檔名前綴 node tools/sim/sitechk.js 場數
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0;
const ol = console.log; console.log = () => {};
const S = require(process.cwd() + '/server.js');
const fs = require('fs');
const MAPN = process.env.MAPN || 'metro', LV = process.env.LV || 'normal';
const o = { site: {}, type: {}, plantAt: {}, reason: {} }, dpA = [], dpD = [];
// 安全檢查：電腦想走路（有路線、沒在打架）卻 2 秒都沒動 → 卡住一次；每分鐘每個人平均卡幾次
const safe = { stuck: 0, botSec: 0 }, lastPos = new Map();
const add = (m, k, f) => { const e = m[k] || (m[k] = { n: 0, plant: 0, win: 0 }); e.n++; if (f.planted) e.plant++; if (f.win) e.win++; };
for (let g = 0; g < +(process.argv[2] || 4); g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  r.stats = { kill(p, t) { if (r.phase !== 'live' || (r.bomb && r.bomb.state === 'planted')) return; (t.team === r.attackTeam ? dpA : dpD).push([+t.x.toFixed(1), +t.z.toFixed(1)]); } };
  let seen = 0;
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) {
    fake += S.TICK_MS; S.tick();
    if (i % 40 === 0 && r.phase === 'live') for (const p of r.players.values()) {
      if (!p.bot || !p.alive) { lastPos.delete(p.id); continue; }
      const lp = lastPos.get(p.id), b = p.bot;
      if (lp && b.path && b.pathIdx < b.path.length && b.goal && Math.hypot(b.goal[0] - p.x, b.goal[1] - p.z) > 2 && b.state !== 'engage' && b.state !== 'guard' && !p.actKind && !b.throwing && Math.hypot(p.x - lp[0], p.z - lp[1]) < 0.3) safe.stuck++;
      safe.botSec += 2; lastPos.set(p.id, [p.x, p.z]);
    }
    if (r.roundLog.length > seen) {
      const e = r.roundLog[seen++], plan = r.botPlan || {}, f = { planted: e.planted, win: e.side === 'attack' };
      add(o.site, '打' + (plan.site || '?'), f); add(o.type, plan.type || '?', f); add(o.reason, e.reason, f);
      if (e.planted && r.bomb?.site) { const k = '下在' + r.bomb.site; o.plantAt[k] = o.plantAt[k] || { n: 0, win: 0 }; o.plantAt[k].n++; if (f.win) o.plantAt[k].win++; }
    }
  }
  S.rooms.delete(r.code);
  if (process.env.PROG) ol(`${g + 1} 場`, JSON.stringify(o.site));
}
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
for (const [name, m] of Object.entries(o)) for (const [k, e] of Object.entries(m)) ol(MAPN, LV, name, k, 'n=' + e.n, e.plant !== undefined ? '下包率 ' + pct(e.plant, e.n) : '', '攻方勝 ' + pct(e.win, e.n));
ol(MAPN, LV, '安全檢查 卡住', safe.stuck, '次／每人每分鐘', (safe.stuck / Math.max(1, safe.botSec / 60)).toFixed(3));
if (process.env.OUT) { fs.writeFileSync(process.env.OUT + '-atk.json', JSON.stringify({ atk: dpA })); fs.writeFileSync(process.env.OUT + '-def.json', JSON.stringify({ atk: dpD })); }
