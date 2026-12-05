// 守方站著守點時「看自己家（自己重生區那邊）」的情況：多常發生、在哪裡、當下是什麼狀態
// 用法：MAPN=metro LV=hard node tools/sim/homelook.js 場數
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js');
const MAPN = process.env.MAPN || 'metro', LV = process.env.LV || 'normal';
const yawVec = (y) => [-Math.sin(y), -Math.cos(y)];
let samples = 0, home = 0; const dump = [], allDump = []; let H0 = null; const why = {}, spots = {};
for (let g = 0; g < +(process.argv[2] || 6); g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {}); S.startMatch(r);
  let ph = null, defHome = null, last = new Map();
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) {
    fake += S.TICK_MS; S.tick();
    if (r.phase !== ph) { ph = r.phase; if (ph === 'live') { const d = [...r.players.values()].filter((q) => q.team !== r.attackTeam); defHome = [d.reduce((a, q) => a + q.x, 0) / d.length, d.reduce((a, q) => a + q.z, 0) / d.length]; } }
    if (r.phase !== 'live' || i % 20 || (r.bomb && r.bomb.state !== 'carried' && r.bomb.state !== 'dropped')) continue;
    for (const p of r.players.values()) {
      if (!p.bot || !p.alive || p.team === r.attackTeam) continue;
      const b = p.bot, lp = last.get(p.id); last.set(p.id, [p.x, p.z]);
      if (!lp || Math.hypot(p.x - lp[0], p.z - lp[1]) > 0.5 || b.target) continue; // 只看站著、沒在打的
      // 「家」= 守方重生區裡離他最近的那一點（沙漠的重生區很寬，用中心點會把「往西看」也算成看家）
      const Z = r.map?.spawnZones || require(__dirname + '/../../public/map.js').get(MAPN).spawnZones;
      const zn = Z.find((z) => defHome[0] >= z.x1 - 1 && defHome[0] <= z.x2 + 1 && defHome[1] >= z.z1 - 1 && defHome[1] <= z.z2 + 1) || Z[0];
      const nx = Math.min(zn.x2, Math.max(zn.x1, p.x)), nz = Math.min(zn.z2, Math.max(zn.z1, p.z));
      const hd = Math.hypot(nx - p.x, nz - p.z); if (hd < 4) continue; // 還在家裡不算
      samples++;
      { const [ax, az] = yawVec(p.yaw); if (allDump.length < 400 && Math.random() < 0.15) allDump.push({ x: +p.x.toFixed(1), z: +p.z.toFixed(1), look: [[+(p.x + ax * 7).toFixed(1), +(p.z + az * 7).toFixed(1)]], t: '', c: '#3d9bff' }); }
      const [fx, fz] = yawVec(p.yaw), hx = (nx - p.x) / hd, hz = (nz - p.z) / hd;
      if (fx * hx + fz * hz < Math.cos(Math.PI / 6)) continue; // 臉朝重生區 30 度以內
      home++; H0 = defHome;
      if (dump.length < 300 && Math.random() < 0.3) dump.push({ x: +p.x.toFixed(1), z: +p.z.toFixed(1), look: [[+(p.x + fx * 7).toFixed(1), +(p.z + fz * 7).toFixed(1)]], t: '', c: '#ff3df5' });
      const now = Date.now();
      const tags = [b.state, b.role || '-', b.anchor ? 'anchor' : '', b.alert && now - b.heardAt < 4000 ? 'heard' : '', b.dWatch && now - (b.dWatchAt || 0) < 400 ? 'danger' : '', b.fightSpot && now < (b.fightUntil || 0) ? 'fight' : '', b.smokeEdge && now - (b.smokeEdgeAt || 0) < 300 ? 'smoke' : '', b.retake ? 'retake' : ''].filter(Boolean).join('/');
      why[tags] = (why[tags] || 0) + 1;
      const k = `${Math.round(p.x / 4) * 4},${Math.round(p.z / 4) * 4}`; spots[k] = (spots[k] || 0) + 1;
    }
  }
  S.rooms.delete(r.code);
}
if (process.env.DUMP) require('fs').writeFileSync(process.env.DUMP, JSON.stringify({ pts: [...allDump, ...dump], text: H0 ? [{ x: H0[0], z: H0[1], t: '守方家', c: '#ff4d6d', fs: 30 }] : [] }));
ol(`${MAPN} ${LV} 守方站著守的取樣 ${samples} 次，看自己家 ${home} 次（${(100 * home / Math.max(1, samples)).toFixed(1)}%）`);
ol('狀態', JSON.stringify(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 12)));
ol('位置', JSON.stringify(Object.entries(spots).sort((a, b) => b[1] - a[1]).slice(0, 10)));
