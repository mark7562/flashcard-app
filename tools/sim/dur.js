let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js');
for (const m of ['metro', 'desert']) { const tot = [], rn = [], live = [];
  for (let g = 0; g < 4; g++) { const r = S.simRoom('comp', m, 'normal', 'normal', 5, {}); S.startMatch(r); const t0 = fake; let ph = null, la = 0;
    for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick(); if (r.phase !== ph) { if (ph === 'live') live.push((fake - la) / 1000); ph = r.phase; if (ph === 'live') la = fake; } }
    tot.push((fake - t0) / 60000); rn.push(r.roundLog.length); S.rooms.delete(r.code); }
  const a = (x) => (x.reduce((p, q) => p + q, 0) / x.length).toFixed(1); ol(m, '一場', a(tot), '分鐘', '回合', a(rn), '每回合開打', a(live), '秒'); }
