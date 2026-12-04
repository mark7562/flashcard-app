// 分包點看攻守：電腦這回合打哪個點、什麼打法 → 下包率、攻方勝率；再記雙方下包前的死亡位置（給 mapsvg 畫熱點）
// 用法：MAPN=metro LV=hard PROG=1 OUT=檔名前綴 node tools/sim/sitechk.js 場數
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0;
const ol = console.log; console.log = () => {};
const S = require(process.cwd() + '/server.js');
const fs = require('fs');
const MAPN = process.env.MAPN || 'metro', LV = process.env.LV || 'normal';
const o = { site: {}, type: {}, plantAt: {} }, dpA = [], dpD = [];
const add = (m, k, f) => { const e = m[k] || (m[k] = { n: 0, plant: 0, win: 0 }); e.n++; if (f.planted) e.plant++; if (f.win) e.win++; };
for (let g = 0; g < +(process.argv[2] || 4); g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  r.stats = { kill(p, t) { if (r.phase !== 'live' || (r.bomb && r.bomb.state === 'planted')) return; (t.team === r.attackTeam ? dpA : dpD).push([+t.x.toFixed(1), +t.z.toFixed(1)]); } };
  let seen = 0;
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) {
    fake += S.TICK_MS; S.tick();
    if (r.roundLog.length > seen) {
      const e = r.roundLog[seen++], plan = r.botPlan || {}, f = { planted: e.planted, win: e.side === 'attack' };
      add(o.site, '打' + (plan.site || '?'), f); add(o.type, plan.type || '?', f);
      if (e.planted && r.bomb?.site) { const k = '下在' + r.bomb.site; o.plantAt[k] = o.plantAt[k] || { n: 0, win: 0 }; o.plantAt[k].n++; if (f.win) o.plantAt[k].win++; }
    }
  }
  S.rooms.delete(r.code);
  if (process.env.PROG) ol(`${g + 1} 場`, JSON.stringify(o.site));
}
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
for (const [name, m] of Object.entries(o)) for (const [k, e] of Object.entries(m)) ol(MAPN, LV, name, k, 'n=' + e.n, e.plant !== undefined ? '下包率 ' + pct(e.plant, e.n) : '', '攻方勝 ' + pct(e.win, e.n));
if (process.env.OUT) { fs.writeFileSync(process.env.OUT + '-atk.json', JSON.stringify({ atk: dpA })); fs.writeFileSync(process.env.OUT + '-def.json', JSON.stringify({ atk: dpD })); }
