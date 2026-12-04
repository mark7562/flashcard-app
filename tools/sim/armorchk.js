// 爆頭／頭盔改動的檢查：攻方回合勝率、雙方開打時穿哪種甲、各把槍的擊殺數與爆頭擊殺
// 用法：MAPN=metro LV=hard PROG=1 node tools/sim/armorchk.js 場數（在要量的版本資料夾裡執行）
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0;
const ol = console.log; console.log = () => {};
const S = require(process.cwd() + '/server.js');
const MAPN = process.env.MAPN || 'metro', LV = process.env.LV || 'normal';
const o = { A: 0, D: 0, armor: { atk: {}, def: {} }, kills: {}, heads: {}, byArmor: {} };
// 依開打時穿的甲：回合數、活到回合結束、擊殺、再生甲實際回了多少
const ba = (k) => o.byArmor[k] || (o.byArmor[k] = { n: 0, alive: 0, kills: 0, regen: 0 });
const regenUsed = (q) => (q.armor && q.armor.kind === 'regen' ? (require(process.cwd() + '/public/weapons.js').ECON.armor.regen.cap) - q.armor.regenLeft : 0);
// 依主武器（開打時手上最好的槍）：回合數、活到最後、用它殺的人、帶著它死掉、用它打出的傷害
o.guns = {};
const gs = (g) => o.guns[g] || (o.guns[g] = { n: 0, alive: 0, k: 0, d: 0, dmg: 0 });
const w0 = (p) => p.loadout?.[p.weapon] || '?';
const sd = (r, q) => (q.team === r.attackTeam ? 'atk:' : 'def:');
const mainGun = (q) => q.loadout?.primary || q.loadout?.secondary || 'none';
const inc = (m, k, n = 1) => { m[k] = (m[k] || 0) + n; };
for (let g = 0; g < +(process.argv[2] || 4); g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  r.stats = { hit(p, t, head, w, dmg) { const id = typeof w === 'string' ? w : w?.id; if (id && p.team !== t.team) gs(sd(r, p) + id).dmg += Math.min(dmg, Math.max(0, t.hp)); }, kill(p, t, head) { gs(sd(r, p) + w0(p)).k++; if (t.__gun) gs(t.__gun).d++; const w = p.loadout?.[p.weapon] || '?'; inc(o.kills, (p.team === r.attackTeam ? 'atk:' : 'def:') + w); if (head) inc(o.heads, w); if (p.__bk) ba(p.__bk).kills++; if (t.__ak === 'regen') ba(t.__bk).regen += regenUsed(t); t.__done = 1; } };
  let seen = 0;
  let phase = '';
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) {
    fake += S.TICK_MS; S.tick();
    if (r.phase !== phase) {
      phase = r.phase;
      if (phase === 'live') for (const p of r.players.values()) { const k = p.armor ? p.armor.kind : 'none'; inc(o.armor[p.team === r.attackTeam ? 'atk' : 'def'], k); p.__ak = k; p.__bk = (p.team === r.attackTeam ? 'atk:' : 'def:') + k; p.__done = 0; ba(p.__bk).n++; p.__gun = sd(r, p) + mainGun(p); gs(p.__gun).n++; }
    }
    if (r.roundLog.length > seen) {
      seen = r.roundLog.length;
      for (const p of r.players.values()) if (p.__ak && !p.__done) { if (p.alive) { ba(p.__bk).alive++; gs(p.__gun).alive++; } if (p.__ak === 'regen') ba(p.__bk).regen += regenUsed(p); p.__done = 1; }
    }
  }
  for (const e of r.roundLog) e.side === 'attack' ? o.A++ : o.D++;
  S.rooms.delete(r.code);
  if (process.env.PROG) ol(`${g + 1} 場 A${o.A} D${o.D}`);
}
ol(MAPN, LV, JSON.stringify(o));
