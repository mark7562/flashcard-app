// 一隊用精確聽聲（舊版），一隊用大概位置（新版），看舊版贏多少
// FLAG=noMem：改成一隊沒有隊伍記憶（exact 那欄 = 沒有記憶的那隊）
// 每場輪流讓 0、1 隊當舊版，抵消攻守先後的影響
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0;
const ol = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && a[0].startsWith('[')) return; ol(...a); };
const S = require(process.cwd() + '/server.js');
const MAPN = process.env.MAPN || 'desert', LV = process.env.LV || 'hard';
let exactR = 0, newR = 0, exactM = 0, newM = 0;
for (let g = 0; g < +(process.argv[2] || 4); g++) {
  const r = S.simRoom('comp', MAPN, LV, LV, 5, {});
  const ex = g % 2;
  for (const p of r.players.values()) if (p.team === ex) p.bot[process.env.FLAG || 'exactHear'] = true;
  S.startMatch(r);
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick(); }
  for (const e of r.roundLog) if (e.winner >= 0) e.winner === ex ? exactR++ : newR++;
  if (r.roundWins[ex] > r.roundWins[1 - ex]) exactM++; else if (r.roundWins[ex] < r.roundWins[1 - ex]) newM++;
  S.rooms.delete(r.code);
}
ol(JSON.stringify({ MAPN, LV, exactRounds: exactR, newRounds: newR, exactRoundPct: (100 * exactR / (exactR + newR)).toFixed(1), exactMatches: exactM, newMatches: newM }));
