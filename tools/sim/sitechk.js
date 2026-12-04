// 爆破地圖改動的對照：攻方回合勝率、在哪個包點下包（各點的攻方勝率）、下包前攻方死在 A 連接道附近的次數
// 用法：MAPN=metro LV=hard node tools/sim/sitechk.js 場數
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0;
const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js');
const MAPN = process.env.MAPN || 'metro', LV = process.env.LV || 'normal';
const o = { A: 0, D: 0, plantA: 0, plantB: 0, winA: 0, winB: 0, atkDeaths: 0, conn: 0, connDoor: 0, defDeaths: 0 };
const inConn = (x, z) => x > -26 && x < -14 && z > -23 && z < -17;
const nearDoor = (x, z) => x > -32 && x < -24 && z > -24 && z < -16;
for (let g = 0; g < +(process.argv[2] || 4); g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  const was = new Map(); let site = '', seen = 0;
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick();
    if (r.bomb?.state === 'planted') site = r.bomb.site;
    for (const q of r.players.values()) {
      const w = was.get(q.id); was.set(q.id, q.alive);
      if (!(w && !q.alive && r.phase === 'live' && r.bomb?.state !== 'planted')) continue;
      if (q.team !== r.attackTeam) { o.defDeaths++; continue; }
      o.atkDeaths++; if (inConn(q.x, q.z)) o.conn++; if (nearDoor(q.x, q.z)) o.connDoor++;
    }
    while (seen < r.roundLog.length) { const e = r.roundLog[seen++];
      if (site === 'A') { o.plantA++; if (e.side === 'attack') o.winA++; } else if (site === 'B') { o.plantB++; if (e.side === 'attack') o.winB++; }
      site = ''; }
  }
  for (const e of r.roundLog) e.side === 'attack' ? o.A++ : o.D++;
  S.rooms.delete(r.code);
}
ol(JSON.stringify(o));
