// ---------- 對戰記錄（開發用）：網址加 ?log=1 開房才會記 ----------
// 記錄有真人參與的每一次擊殺／死亡：誰先看到誰、機器人反應多久、當下在做什麼、交火過程、附近隊友；
// 加上真人每回合的開槍統計（依武器、跳在空中另外算）和回合摘要。比賽結束時送給房間裡的真人下載。
const MAP = require('./public/map.js');
const WPN = require('./public/weapons.js');
const NADE = require('./public/nades.js');
const { segmentBlocked } = require('./geom.js');

const HUMAN_FOV = 0.94; // 真人畫面的左右半視角（直向 75 度、16:9 螢幕大約 ±54 度）
const GAP_MS = 1000; // 看不到超過 1 秒，再看到就算「重新出現」
const HIT_KEEP_MS = 5000;
const INTERP_MS = 100; // 跟 public/game.js 一樣：畫面上的別人比收到的位置再晚 0.1 秒（讓動作平順）

const yawTo = (dx, dz) => Math.atan2(-dx, -dz);
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
const r1 = (v) => Math.round(v * 10) / 10;
const xyz = (p) => [r1(p.x), r1(p.y), r1(p.z)];

// 跟 bots.js 的 canSee 同一套：2 看得到胸口或頭、1 只露肩膀或腳、0 看不到（煙霧算看不到）
function sight(r, map, p, q, now) {
  const eye = [p.x, p.y + 1.6, p.z];
  if (r.smokes?.length && NADE.segSmoke(eye, [q.x, q.y + 1.2, q.z], r.smokes, now)) return 0;
  const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, sx = -dz / l * 0.3, sz = dx / l * 0.3;
  const P = [[0, 1.05, 0], [0, 1.6, 0], [sx, 1.2, sz], [-sx, 1.2, -sz], [0, 0.4, 0]];
  let part = 0;
  for (let i = 0; i < P.length; i++) if (!segmentBlocked(eye, [q.x + P[i][0], q.y + P[i][1], q.z + P[i][2]], map.boxes)) { if (i < 2) return 2; part = 1; }
  return part;
}

function create(r, h) {
  const map = MAP.get(r.rules.map);
  const nav = h.navFor(map);
  const L = {
    v: 1, map: r.rules.map, mode: r.mode, startedAt: new Date().toISOString(),
    players: [...r.players.values()].map((p) => ({ id: p.id, name: p.name, bot: p.bot ? p.bot.level : null, team: p.team })),
    events: [], rounds: [],
  };
  const pair = new Map(); // `${機器人}>${真人}` → 這一段「互相可能看到」的時間點
  const hits = []; // 最近 5 秒內跟真人有關的命中
  let shots = {}; // 這回合真人的開槍統計
  let roundKills = new Map(), roundDeaths = new Map();
  let lastPhase = null;
  const aimed = new Map(); // `${真人}>${敵人}` → 這一段交火朝他開了幾槍（5 秒沒朝他開槍就重算）
  let pings = new Map(), pingAll = new Map(), pingAt = 0; // 真人 id → 每秒取一次的 ping
  const isH = h.isHuman || ((p) => !p.bot); // 測試時可以指定某個機器人當「真人」
  const humans = () => [...r.players.values()].filter(isH);
  const sideName = (team) => (h.isB(r) ? (team === r.attackTeam ? '攻' : '守') : MAP.teams[team]?.name || String(team));
  const levelOf = (p) => h.LEVELS[p.bot?.level] || h.LEVELS.normal;
  const inAir = (p) => { const k = nav.cellOf(p.x, p.z); return k >= 0 && nav.ok[k] ? p.y - nav.h[k] > 0.35 : false; };
  const speedOf = (p) => { const hs = p.history || []; if (hs.length < 2) return 0; const a = hs[Math.max(0, hs.length - 4)], b = hs[hs.length - 1]; const dt = (b.t - a.t) / 1000; return dt > 0 ? r1(Math.hypot(b.x - a.x, b.z - a.z) / dt) : 0; };
  const key = (bot, hum) => bot.id + '>' + hum.id;

  function seeFlags(p, q, now) {
    // p 看 q：視線有沒有被擋、在不在 p 的視野裡
    const los = sight(r, map, p, q, now);
    const fov = !isH(p) ? levelOf(p).fov : HUMAN_FOV;
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    const blind = !isH(p) ? (p.bot.blindUntil || 0) > now : false;
    const inFov = angDiff(p.yaw, yawTo(q.x - p.x, q.z - p.z)) < fov || d < 4;
    return { los, sees: los > 0 && inFov && !blind };
  }

  function tick(now) {
    if (r.phase !== lastPhase) {
      if (lastPhase === 'live') endRoundSummary();
      if (r.phase === 'live') { pair.clear(); aimed.clear(); hits.length = 0; shots = {}; roundKills = new Map(); roundDeaths = new Map(); pings = new Map(); }
      lastPhase = r.phase;
    }
    if (r.phase !== 'live' && r.mode !== 'tdm') return;
    while (hits.length && hits[0].t < now - HIT_KEEP_MS) hits.shift();
    if (now - pingAt >= 1000) {
      pingAt = now;
      for (const hum of humans()) for (const m of [pings, pingAll]) { const a = m.get(hum.id) || []; a.push(Math.round(hum.rtt || 0)); m.set(hum.id, a); }
    }
    for (const q of r.players.values()) if (q.alive) q._mlW = q.loadout?.[q.weapon] || q._mlW; // 死掉時手上的槍會被丟掉，先記住
    for (const hum of humans()) {
      if (!hum.alive) continue;
      for (const e of r.players.values()) {
        if (isH(e) || !e.alive || e.team === hum.team) continue;
        const k = key(e, hum);
        const s = pair.get(k) || {};
        const b = seeFlags(e, hum, now), u = seeFlags(hum, e, now);
        const mark = (flag, field) => {
          if (flag) { if (!s[field] || now - (s[field + 'Last'] || 0) > GAP_MS) s[field] = now; s[field + 'Last'] = now; }
        };
        mark(b.los > 0, 'los'); // 中間沒有東西擋
        mark(b.sees, 'botSees'); // 機器人的視野裡有你
        mark(e.bot.target === hum.id, 'botTgt'); // 機器人已經注意到你、鎖定你
        mark(u.sees, 'youSee'); // 你的畫面裡有它
        if (s.botShotLast && now - s.botShotLast > GAP_MS) s.botShot = 0;
        pair.set(k, s);
      }
    }
  }

  function shot(p, w, msg) {
    const now = Date.now();
    if (isH(p)) {
      const air = msg ? !!msg.j : inAir(p);
      const st = shots[w.id] || (shots[w.id] = { shots: 0, hits: 0, head: 0, air: 0, airHits: 0, engShots: 0, engHits: 0, engHead: 0 });
      st.shots++; if (air) st.air++;
      // 交戰中：開槍那一刻畫面裡有看得到的敵人（朝煙裡、轉角預瞄、掃射空地不算）
      // 同時算這一槍是朝誰開的：看得到、離準心最近（約 11 度內）的敵人
      let eng = false, aimAt = null, bestA = 0.2;
      for (const e of r.players.values()) {
        if (!e.alive || e.team === p.team || !seeFlags(p, e, now).sees) continue;
        eng = true;
        const a = angDiff(p.yaw, yawTo(e.x - p.x, e.z - p.z));
        if (a < bestA) { bestA = a; aimAt = e; }
      }
      if (eng) st.engShots++;
      if (aimAt) { const k = p.id + '>' + aimAt.id, s = aimed.get(k); if (!s || now - s.last > 5000) aimed.set(k, { n: 1, last: now }); else { s.n++; s.last = now; } }
      p._mlEng = eng;
      p._mlAir = air; p._mlShotAt = now;
      return;
    }
    const t = r.players.get(p.bot.target);
    if (t && isH(t)) {
      const s = pair.get(key(p, t)) || {};
      if (!s.botShot) s.botShot = now;
      s.botShotLast = now;
      pair.set(key(p, t), s);
    }
  }

  function hit(p, t, head, weapon, dmg) {
    if (p.team === t.team || (!isH(p) && !isH(t))) return;
    const now = Date.now();
    hits.push({ t: now, by: p.id, to: t.id, head: !!head, dmg: Math.round(dmg), w: weapon, hp: t.hp });
    if (isH(p)) {
      const w = WPN.WEAPONS[weapon];
      if (w && !w.melee && !w.nade) {
        const st = shots[weapon] || (shots[weapon] = { shots: 0, hits: 0, head: 0, air: 0, airHits: 0, engShots: 0, engHits: 0, engHead: 0 });
        st.hits++; if (head) st.head++;
        if (p._mlEng && now - (p._mlShotAt || 0) < 300) { st.engHits++; if (head) st.engHead++; }
        if (p._mlAir && now - (p._mlShotAt || 0) < 300) st.airHits++;
      }
    }
  }

  function botView(e, other, now) {
    const b = e.bot;
    return {
      level: e.bot.level, state: b.state, aimingAt: !b.target ? '沒人' : b.target === other.id ? '對方' : '別人',
      angleToOther: Math.round(angDiff(e.yaw, yawTo(other.x - e.x, other.z - e.z)) * 57.3), // 度
      speed: speedOf(e), moveK: r1(b.moveK || 0), reloading: (e.reloadUntil || 0) > now, blind: (b.blindUntil || 0) > now,
      sideBlind: !!(b.sideBlind && b.sideBlind.until > now), action: e.actKind || null, throwing: !!b.throwing, hp: e.hp,
      weapon: e.loadout?.[e.weapon] || e._mlW || null,
    };
  }
  function humanView(hum, now) {
    const w = WPN.WEAPONS[hum.loadout?.[hum.weapon] || hum._mlW];
    return { speed: speedOf(hum), air: inAir(hum), scoped: !!(w && h.scoped(hum, w, now)), hp: hum.hp, weapon: w?.id || null, reloading: (hum.reloadUntil || 0) > now };
  }

  function kill(k, v) {
    const now = Date.now();
    if (!isH(k) && !isH(v)) return;
    const you = isH(k) ? k : v, other = you === k ? v : k, bot = isH(other) ? null : other;
    const rel = (t) => (t ? now - t : null); // 擊殺前幾毫秒
    const lh = [...hits].reverse().find((x) => x.to === v.id && x.by === k.id);
    const ev = {
      type: you === k ? 'kill' : 'death', round: r.round, side: sideName(you.team),
      roundLeftS: r.phaseUntil ? Math.round((r.phaseUntil - now) / 1000) : null,
      you: you.name, other: other.name,
      youPos: xyz(you), otherPos: xyz(other),
      dist: r1(Math.hypot(k.x - v.x, k.z - v.z)), dy: r1(k.y - v.y),
      weapon: lh?.w || k.loadout?.[k.weapon] || null, head: !!lh?.head,
      ping: Math.round(you.rtt || 0), // 你當下的延遲（來回，毫秒）
      screenLagMs: Math.round((you.rtt || 0) / 2 + INTERP_MS), // 敵人動作大約晚多久才出現在你的畫面上
    };
    if (bot) {
      const s = pair.get(key(bot, you)) || {};
      // 從擊殺往前推：多久之前…（毫秒；null = 這段時間都沒有）
      ev.timeline = {
        lineOfSight: rel(s.los), botHadYouInView: rel(s.botSees), botLockedOnYou: rel(s.botTgt),
        botFirstShot: rel(s.botShot), youHadBotOnScreen: rel(s.youSee),
        // 最後一次（越小越接近擊殺那一刻；超過 300 代表那之前就已經看不到了）
        botLastHadYouInView: rel(s.botSeesLast), botLastLockedOnYou: rel(s.botTgtLast), youLastHadBotOnScreen: rel(s.youSeeLast), lastLineOfSight: rel(s.losLast),
        youFirstHit: rel(hits.find((x) => x.by === you.id && x.to === bot.id)?.t), botFirstHit: rel(hits.find((x) => x.by === bot.id && x.to === you.id)?.t),
      };
      ev.bot = botView(bot, you, now);
    }
    ev.youState = humanView(you, now);
    ev.hits = hits.filter((x) => (x.by === k.id && x.to === v.id) || (x.by === v.id && x.to === k.id))
      .map((x) => ({ ms: x.t - now, by: x.by === you.id ? '你' : '它', head: x.head, dmg: x.dmg, w: x.w, hpBefore: x.hp }));
    // 這段交火你朝對方開了幾槍、打中幾發（每一殺／每一死的命中率）
    const am = aimed.get(you.id + '>' + other.id);
    ev.yourShotsAtThem = am && now - am.last < 5000 ? am.n : 0;
    ev.yourHitsOnThem = ev.hits.filter((x) => x.by === '你').length;
    aimed.delete(you.id + '>' + other.id);
    ev.victimHpAtFirstHit = hits.find((x) => x.to === v.id)?.hp ?? null; // 5 秒內第一次被打中時還剩多少血
    // 死者附近的隊友：幾個、其中幾個看得到兇手
    const mates = [...r.players.values()].filter((q) => q.alive && q !== v && q.team === v.team && Math.hypot(q.x - v.x, q.z - v.z) < 30);
    ev.victimMates30m = mates.length;
    // 這一殺之後雙方各剩幾人（殘局判斷：例如 1 對 1）
    const alive = (t) => [...r.players.values()].filter((q) => q.alive && q !== v && q.team === t).length;
    ev.aliveAfter = { yourTeam: alive(you.team), enemy: alive(other.team) };
    ev.victimMatesSeeKiller = mates.filter((q) => seeFlags(q, k, now).sees).length;
    if (you === k) {
      // 10 秒內你在這附近（15 公尺）殺了幾個（含這一個）：看是不是一直在同一個地方收人頭
      const near = L.events.filter((e) => e.type === 'kill' && e.round === r.round && now - e._t < 10000 && Math.hypot(e.youPos[0] - you.x, e.youPos[2] - you.z) < 15).length + 1;
      ev.sameSpotKills10s = near;
    }
    ev._t = now;
    L.events.push(ev);
    const m = you === k ? roundKills : roundDeaths;
    m.set(you.id, (m.get(you.id) || 0) + 1);
  }

  const pingSum = (a) => (a && a.length ? { min: Math.min(...a), avg: Math.round(a.reduce((x, y) => x + y, 0) / a.length), max: Math.max(...a) } : null);
  function endRoundSummary() {
    const last = r.roundLog?.[r.roundLog.length - 1];
    L.rounds.push({
      round: r.round, result: last ? { winner: last.winner, side: last.side, reason: last.reason } : null,
      you: humans().map((p) => ({ name: p.name, side: sideName(p.team), kills: roundKills.get(p.id) || 0, deaths: roundDeaths.get(p.id) || 0, ping: pingSum(pings.get(p.id)) })),
      shots,
    });
    shots = {};
  }

  function finish() {
    if (lastPhase === 'live') endRoundSummary();
    lastPhase = null;
    L.endedAt = new Date().toISOString();
    L.final = [...r.players.values()].map((p) => ({ name: p.name, bot: p.bot ? p.bot.level : null, team: p.team, kills: p.kills, deaths: p.deaths, assists: p.assists || 0, ...(isH(p) ? { ping: pingSum(pingAll.get(p.id)) } : {}) }));
    for (const e of L.events) delete e._t;
    return L;
  }

  return { stats: { shot, hit, kill, tick }, finish };
}

module.exports = { create };
