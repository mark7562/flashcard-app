let fake = 1e12; Date.now = () => fake; process.env.PORT = 0;
const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js');
const MAPN = process.env.MAPN || 'metro';
const out = { atk: [], def: [] };
for (let g = 0; g < +(process.argv[2] || 12); g++) {
  const r = S.simRoom('comp', MAPN, 'normal', 'normal', 5, {}); S.startMatch(r);
  const was = new Map();
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick();
    for (const q of r.players.values()) {
      const w = was.get(q.id); was.set(q.id, q.alive);
      if (w && !q.alive && r.phase === 'live' && r.bomb?.state !== 'planted') (q.team === r.attackTeam ? out.atk : out.def).push([+q.x.toFixed(1), +q.z.toFixed(1)]);
    }
  }
  S.rooms.delete(r.code);
}
ol(JSON.stringify(out));
