// 統計：投擲物使用次數／傷害／閃到幾個人；護甲購買率、有甲沒甲存活率
let fake = 1e12; Date.now = () => fake; process.env.PORT = 0;
const ol = console.log; console.log = () => {};
const S = require((process.env.ROOT || __dirname + '/../..') + '/server.js');
const MAPN = process.env.MAPN || 'desert';
const N = {}; const nk = (k) => (N[k] ||= { atk: 0, def: 0, dmg: 0, tdmg: 0, kills: 0, hitThrows: new Set(), fl: 0, flTeam: 0, flSec: 0 });
const AR = {}; const ak = (k) => (AR[k] ||= { n: 0, alive: 0, atkN: 0, atkAlive: 0, defN: 0, defAlive: 0 });
const VETO = {}, MISS = {}; let flashCarried = 0; let smokeShots = 0, teamFull = 0;
let rounds = 0; let diedWith = 0; const W = {}; const last = new Map();
for (let g = 0; g < +(process.argv[2] || 4); g++) {
  const r = S.simRoom('comp', MAPN, 'normal', 'normal', 5, {}); S.startMatch(r);
  r.stats = {
    thrown(p, kind) { nk(kind)[p.team === r.attackTeam ? 'atk' : 'def']++; const rec = { kind, eff: false }; (W[kind] ||= []).push(rec); last.set(p.id + kind, rec); },
    nadeHit(o, q, w, d, killed) { const s = nk(w); if (o && o.team !== q.team) { s.dmg += d; if (killed) s.kills++; if (d > 0 && last.get(o.id + w)) last.get(o.id + w).eff = true; } else s.tdmg += d; },
    flashed(o, q, ms, full) { if (ms < 1000) return; if (full && o && o.team === q.team) teamFull++; const s = nk('flash'); if (o && o.team !== q.team) { s.fl++; s.flSec += ms / 1000; if (last.get(o.id + 'flash')) last.get(o.id + 'flash').eff = true; } else s.flTeam++; },
    flashVeto(why) { VETO[why] = (VETO[why] || 0) + 1; },
    flashMiss(w) { MISS[w] = (MISS[w] || 0) + 1; },
    smokeShot() { smokeShots++; },
    stunned(o, q, ms) { const s = nk('stun'); if (o && o.team !== q.team) { s.fl++; s.flSec += ms / 1000; if (last.get(o.id + 'stun')) last.get(o.id + 'stun').eff = true; } else s.flTeam++; },
  };
  let ph = null, snap = null; const held = new Map();
  for (let i = 0; i < 20 * 60 * 120 && r.state === 'playing'; i++) { fake += S.TICK_MS; S.tick();
    if (r.phase === 'live') for (const q of r.players.values()) {
      const h = held.get(q.id);
      if (h && h.alive && !q.alive) diedWith += h.n;
      held.set(q.id, { alive: q.alive, n: q.alive ? ['throw1', 'throw2'].filter((sl) => q.loadout[sl] && q.nadesLeft?.[sl] > 0).length : 0 });
    } else held.clear();
    if (r.phase !== ph) {
      ph = r.phase;
      if (ph === 'live') for (const q of r.players.values()) for (const sl of ['throw1', 'throw2']) if (q.loadout[sl] === 'flash' && q.nadesLeft?.[sl] > 0) flashCarried++;
      if (ph === 'live') snap = [...r.players.values()].map((q) => [q, q.armor ? q.armor.kind : 'none', q.team === r.attackTeam]);
      if (ph === 'post' && snap) { rounds++; for (const [q, k, atk] of snap) { const a = ak(k); a.n++; a.alive += q.alive ? 1 : 0; if (atk) { a.atkN++; a.atkAlive += q.alive ? 1 : 0; } else { a.defN++; a.defAlive += q.alive ? 1 : 0; } } snap = null; }
    }
  }
  S.rooms.delete(r.code);
}
const out = { map: MAPN, rounds, nades: {}, armor: {} };
for (const [k, s] of Object.entries(N)) {
  const t = s.atk + s.def;
  out.nades[k] = { perRound: +(t / rounds).toFixed(2), atk: s.atk, def: s.def, enemyDmgPerThrow: +(s.dmg / Math.max(1, t)).toFixed(1), teamDmgPerThrow: +(s.tdmg / Math.max(1, t)).toFixed(1), kills: s.kills,
    enemiesAffectedPerThrow: +(s.fl / Math.max(1, t)).toFixed(2), avgSec: +(s.flSec / Math.max(1, s.fl)).toFixed(1), teammatesAffected: s.flTeam };
}
out.wastedPct = {}; for (const [k, a] of Object.entries(W)) if (k !== 'smoke') out.wastedPct[k] = (a.filter((x) => !x.eff).length / a.length * 100).toFixed(0) + '% of ' + a.length;
out.flashVetoChecks = VETO; out.flashMiss = MISS; out.flashCarriedPerRound = +(flashCarried / rounds).toFixed(2); out.teammatesFullWhite = teamFull; out.smokeShotsPerRound = +(smokeShots / rounds).toFixed(2);
out.diedHoldingPerRound = +(diedWith / rounds).toFixed(2);
const tot = Object.values(AR).reduce((a, x) => a + x.n, 0);
for (const [k, a] of Object.entries(AR)) out.armor[k] = { share: (a.n / tot * 100).toFixed(0) + '%', survive: (a.alive / a.n * 100).toFixed(0) + '%', atkSurvive: (a.atkAlive / Math.max(1, a.atkN) * 100).toFixed(0) + '%', defSurvive: (a.defAlive / Math.max(1, a.defN) * 100).toFixed(0) + '%' };
ol(JSON.stringify(out, null, 1));
