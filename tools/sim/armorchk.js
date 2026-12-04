// 爆頭／頭盔改動的檢查：攻方回合勝率、雙方開打時穿哪種甲、各把槍的擊殺數與爆頭擊殺
// 用法：MAPN=metro LV=hard PROG=1 node tools/sim/armorchk.js 場數（在要量的版本資料夾裡執行）
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0;
const ol = console.log; console.log = () => {};
const S = require(process.cwd() + '/server.js');
const MAPN = process.env.MAPN || 'metro', LV = process.env.LV || 'normal';
const o = { A: 0, D: 0, armor: { atk: {}, def: {} }, kills: {}, heads: {} };
const inc = (m, k, n = 1) => { m[k] = (m[k] || 0) + n; };
for (let g = 0; g < +(process.argv[2] || 4); g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  r.stats = { kill(p, t, head) { const w = p.loadout?.[p.weapon] || '?'; inc(o.kills, (p.team === r.attackTeam ? 'atk:' : 'def:') + w); if (head) inc(o.heads, w); } };
  let phase = '';
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) {
    fake += S.TICK_MS; S.tick();
    if (r.phase !== phase) {
      phase = r.phase;
      if (phase === 'live') for (const p of r.players.values()) inc(o.armor[p.team === r.attackTeam ? 'atk' : 'def'], p.armor ? p.armor.kind : 'none');
    }
  }
  for (const e of r.roundLog) e.side === 'attack' ? o.A++ : o.D++;
  S.rooms.delete(r.code);
  if (process.env.PROG) ol(`${g + 1} 場 A${o.A} D${o.D}`);
}
ol(MAPN, LV, JSON.stringify(o));
