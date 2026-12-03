// 每回合怎麼結束：原因、有沒有下包、第一殺誰拿、進攻方死在哪、下包時剩幾個
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0;
const ol = console.log; console.log = () => {};
const ROOT = process.env.ROOT || __dirname + '/../..';
const S = require(ROOT + '/server.js'); const MAP = require(ROOT + '/public/map.js');
const MAPN = process.env.MAPN || 'desert', map = MAP.get(MAPN);
const zone = (x, z) => { for (const s of map.sites) if (Math.hypot(x - s.c[0], z - s.c[1]) < 18) return 'site' + s.id; return 'route'; };
const R = { rounds: 0, reasons: {}, firstKillAtk: 0, firstKillN: 0, firstKillT: [], atkDeathZone: {}, defDeathZone: {}, aliveAtPlant: [], plantT: [], noPlantAtkAliveAtEnd: [], tradeRatioPrePlant: [0, 0], fkWin: [0, 0], fkLoseWin: [0, 0] };
for (let g = 0; g < +(process.argv[2] || 8); g++) {
  const r = S.simRoom('comp', MAPN, 'normal', 'normal', 5, {}); S.startMatch(r);
  const was = new Map(); let liveAt = 0, ph = null, fk = null, planted = false, nLog = 0;
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick();
    if (r.phase !== ph) { ph = r.phase; if (ph === 'live') { liveAt = Date.now(); fk = null; planted = false; } }
    if (r.phase === 'live' && !planted && r.bomb?.state === 'planted') { planted = true; R.plantT.push((Date.now() - liveAt) / 1000); R.aliveAtPlant.push([...r.players.values()].filter((q) => q.alive && q.team === r.attackTeam).length); }
    for (const q of r.players.values()) {
      const w = was.get(q.id); was.set(q.id, q.alive);
      if (!(w && !q.alive && r.phase === 'live')) continue;
      const atk = q.team === r.attackTeam;
      if (!fk) { fk = atk ? 'def' : 'atk'; R.firstKillN++; if (fk === 'atk') R.firstKillAtk++; R.firstKillT.push((Date.now() - liveAt) / 1000); }
      if (!planted) { R.tradeRatioPrePlant[atk ? 1 : 0]++; const z = zone(q.x, q.z), D = atk ? R.atkDeathZone : R.defDeathZone; D[z] = (D[z] || 0) + 1; }
    }
    while (r.roundLog.length > nLog) {
      const e = r.roundLog[nLog++]; R.rounds++; const k = e.side + ':' + e.reason; R.reasons[k] = (R.reasons[k] || 0) + 1;
      if (fk) { const won = (fk === 'atk') === (e.side === 'attack'); R.fkWin[won ? 0 : 1]++; }
    }
  }
  S.rooms.delete(r.code);
}
const avg = (a) => +(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(1);
ol(JSON.stringify({ map: MAPN, rounds: R.rounds, reasons: R.reasons, firstKillByAttack: (R.firstKillAtk / R.firstKillN * 100).toFixed(0) + '%', firstKillAvgS: avg(R.firstKillT),
  firstKillTeamWins: (R.fkWin[0] / (R.fkWin[0] + R.fkWin[1]) * 100).toFixed(0) + '%', prePlantKills_byAtk_byDef: [R.tradeRatioPrePlant[0], R.tradeRatioPrePlant[1]],
  atkDeathZonePrePlant: R.atkDeathZone, defDeathZonePrePlant: R.defDeathZone, plantAvgS: avg(R.plantT), atkAliveAtPlant: avg(R.aliveAtPlant) }, null, 1));
