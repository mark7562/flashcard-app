// 測試對戰記錄：把一個老手機器人當成「真人」跑一整場，印出記錄摘要（MAPN=desert node tools/sim/mlogtest.js）
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0; const ol = console.log; console.log = () => {};
const S = require(__dirname + '/../../server.js');
const r = S.simRoom('comp', process.env.MAPN || 'desert', 'hard', 'hard', 5, {});
const you = [...r.players.values()][0]; you.rtt = +(process.env.RTT || 120);
r.logOn = true; r.mlogTestHuman = (p) => p === you;
let data = null;
S.startMatch(r);
const fin = r.mlog.finish; r.mlog.finish = () => (data = fin());
for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick(); }
if (!data) data = fin();
require('fs').writeFileSync(process.argv[2] || '/dev/stdout', JSON.stringify(data, null, 1));
ol('events', data.events.length, 'rounds', data.rounds.length);
