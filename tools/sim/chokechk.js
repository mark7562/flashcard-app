// 進攻方「同一個地方接連送死」：下包前，10 秒內、6 公尺內已經死了至少兩個隊友，又死第三個（以上）的次數
// FLAG=noChoke：全部機器人關掉那個行為，用來比較
// 也算攻方回合勝率、下包數。用法：MAPN=metro LV=hard node tools/sim/chokechk.js 場數（在要量的版本資料夾裡執行）
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0;
const ol = console.log; console.log = () => {};
const S = require(process.cwd() + '/server.js');
const MAPN = process.env.MAPN || 'metro', LV = process.env.LV || 'normal';
const o = { A: 0, D: 0, planted: 0, atkDeaths: 0, chain3: 0, chain2: 0 };
for (let g = 0; g < +(process.argv[2] || 4); g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  if (process.env.FLAG) for (const p of r.players.values()) if (p.bot) p.bot[process.env.FLAG] = true; // 模擬用：關掉某個行為（例如 FLAG=noChoke）
  const was = new Map(); let deaths = [], round = -1, pa = 0;
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick();
    if (r.round !== round) { round = r.round; deaths = []; }
    const b = r.bomb; if (b && b.state === 'planted' && b.plantedAt !== pa) { pa = b.plantedAt; o.planted++; }
    const now = Date.now();
    for (const q of r.players.values()) {
      const w = was.get(q.id); was.set(q.id, q.alive);
      if (!(w && !q.alive && r.phase === 'live' && r.bomb?.state !== 'planted' && q.team === r.attackTeam)) continue;
      o.atkDeaths++;
      const near = deaths.filter((d) => now - d.t < 10000 && Math.hypot(d.x - q.x, d.z - q.z) < 6).length;
      if (near >= 2) o.chain3++; else if (near === 1) o.chain2++;
      deaths.push({ x: q.x, z: q.z, t: now });
    }
  }
  for (const e of r.roundLog) e.side === 'attack' ? o.A++ : o.D++;
  S.rooms.delete(r.code);
  if (process.env.PROG) ol(`${g + 1} 場`, JSON.stringify(o)); // 每場印一次目前累計，跑到一半也能看
}
ol(MAPN, LV, JSON.stringify(o));
