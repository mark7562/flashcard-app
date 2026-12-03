const BOT = require(__dirname + '/../../bots.js'); const MAP = require(__dirname + '/../../public/map.js');
const len = (nav, a, b) => { const p = BOT.findPath(nav, a[0], a[1], 0, b[0], b[1]); if (!p) return null; let L = 0, q = a; for (const w of p) { const x = w[0] ?? w.x, z = w[1] ?? w.z; L += Math.hypot(x - q[0], z - q[1]); q = [x, z]; } return Math.round(L); };
for (const n of (process.argv[2] || 'desert,metro').split(',')) {
  const m = MAP.get(n), nav = BOT.navFor(m), [A, B] = m.sites.map((s) => s.c);
  const def = [m.teamSpawns[0][2][0], m.teamSpawns[0][2][2]], atk = [m.teamSpawns[1][2][0], m.teamSpawns[1][2][2]];
  console.log(n, 'A↔B', len(nav, A, B), '守出生→A', len(nav, def, A), '→B', len(nav, def, B), '攻出生→A', len(nav, atk, A), '→B', len(nav, atk, B));
}
