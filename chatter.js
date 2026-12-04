// 機器人講話：6 種風格的台詞（誇獎玩家、被玩家殺掉的反應、回覆指令、回覆玩家的快捷回覆）
// 每個機器人加入時抽一種風格；中二、傲嬌比較少見，講話次數也比較少
const STYLES = {
  hot: { name: '熱血', w: 20, talk: 1 },
  calm: { name: '冷靜', w: 20, talk: 0.8 },
  funny: { name: '搞笑', w: 20, talk: 1 },
  vet: { name: '老鳥', w: 20, talk: 0.9 },
  chuuni: { name: '中二', w: 10, talk: 0.5 },
  tsun: { name: '傲嬌', w: 10, talk: 0.5 },
};
function pickStyle() {
  let t = Math.random() * Object.values(STYLES).reduce((a, s) => a + s.w, 0);
  for (const [k, s] of Object.entries(STYLES)) { t -= s.w; if (t <= 0) return k; }
  return 'calm';
}
// 台詞：每格用「｜」分開幾句，隨機挑一句（不會連續兩次講同一句）
const L = {
  // ---------- 隊友誇真人玩家 ----------
  headshot: {
    hot: '爆頭！！太帥了吧！｜這槍我看了都起雞皮疙瘩！｜頭線也太準！｜漂亮！正中腦門！',
    calm: '好槍。｜頭線很穩。｜乾淨的爆頭。｜準。',
    funny: '他的頭：我做錯了什麼｜你瞄準是開掛的吧？｜那顆頭已經不屬於他了｜我也想要這種準度…',
    vet: '嗯，有練過。｜這槍還行，繼續保持。｜不錯，記住這個手感。｜可以，算你有一套。',
    chuuni: '汝之頭顱，已被吾之魔眼鎖定。｜一擊必殺……這就是命運。｜被選中的子彈，從不落空。',
    tsun: '哼，也、也就還好啦，我也打得到。｜才、才沒有覺得很帥！｜運氣好而已啦…笨蛋。',
  },
  multi2: {
    hot: '雙殺！停不下來啊！｜兩個！手感火燙！｜再一個就三殺了！衝！',
    calm: '兩個，乾淨。｜雙殺，處理得好。｜很穩的兩殺。',
    funny: '我還沒看到人就結束了｜留一個給我好嗎…｜你是不是偷偷開了二倍速',
    vet: '這波處理得不錯。｜兩個，換位時機對了。｜嗯，有在看小地圖。',
    chuuni: '雙重審判……已經降下。｜第二道封印，解除。',
    tsun: '兩個而已，別得意喔！｜哼…還算可以啦。',
  },
  multi3: {
    hot: '三個！你是怪物嗎！｜三殺！！今天你最大！｜太猛了吧三殺！',
    calm: '三殺，很好的處理。｜三個，節奏完美。｜漂亮的連殺。',
    funny: '我宣布你是我們隊長｜我們其他人可以去買飲料了嗎｜你是不是有三隻手',
    vet: '三個？我年輕時也這樣。｜這波打得很有樣子。｜可以，這才是正確的打法。',
    chuuni: '三重業火……燃盡一切吧！｜吾等之中，竟藏著如此力量……',
    tsun: '三、三個？……也還好啦，我只是沒出手而已！｜哼，今天就讓你表現一下。',
  },
  ace: {
    hot: 'ACE！！！今天你最大！！｜全收！我要截圖！｜五個！！這是什麼神仙操作！',
    calm: 'ACE。無話可說。｜完美的回合。｜一個人清場，漂亮。',
    funny: '我們四個是來觀光的嗎｜這回合的薪水全給你｜對面在打電話報警了',
    vet: '行，這回合我服。｜ACE…好吧，你贏了。｜多少年沒看到這種回合了。',
    chuuni: '這就是……被選中之人的力量嗎……｜吾等見證了傳說的誕生。',
    tsun: '我才沒有覺得你很帥呢！笨蛋！｜ACE…哼，下次換我來！',
  },
  clutch: {
    hot: '一打多都能贏？！太神了！｜殘局之王！！｜我在天上叫到破音！',
    calm: '殘局處理得很好。｜冷靜，漂亮的殘局。｜一個人撐住了，好。',
    funny: '我在天上看得超緊張｜心臟差點停掉｜原來我們死掉是戰術的一部分',
    vet: '冷靜，這就是殘局的打法。｜不錯，沒有慌。｜這種殘局，我給滿分。',
    chuuni: '孤身一人……仍然逆轉了命運。｜英雄，總是最後登場。',
    tsun: '我、我早就知道你會贏的！…才沒有擔心！｜哼，算你厲害一次。',
  },
  revenge: {
    hot: '謝啦！幫我報仇了！｜太好了！仇報了！｜就是那傢伙！幹得好！',
    calm: '謝了，換得好。｜補得及時。｜換掉了，謝。',
    funny: '我死得很值！｜感謝你幫我討回公道｜我的死被賦予了意義',
    vet: '不錯，補得及時。｜換得好，這就是團隊。｜嗯，記得我的人情。',
    chuuni: '吾之怨念……由汝代為昇華。｜仇敵，已歸於虛無。',
    tsun: '我、我又沒叫你幫我報仇！…謝了啦。｜哼，本來我也打得到他。',
  },
  saved: {
    hot: '得救了！欠你一次！｜你是我的救命恩人！｜差點就掛了！謝啦！',
    calm: '謝謝支援。｜得救了，謝。｜時機很好。',
    funny: '差點去見我奶奶了｜我的保險可以退了｜你剛剛救了一個廢物',
    vet: '還算有點用嘛。｜嗯，掩護得不錯。｜謝了，下次換我罩你。',
    chuuni: '命運的齒輪……被汝扭轉了。｜吾之性命，暫且寄放在你那。',
    tsun: '誰要你救了！……不過還是謝謝。｜我、我本來就躲得掉啦！',
  },
  plant: {
    hot: '包下去了！守住它！｜埋好了！大家守住！｜漂亮！包下去了！',
    calm: '包下去了，守住。｜埋好了，各就各位。｜好，守包。',
    funny: '快遞已送達，請簽收｜包下去了，現在換對面緊張了｜滴滴滴…這聲音真療癒',
    vet: '穩，就是要這樣。｜埋得好，位置也選得對。｜好，接下來看守包。',
    chuuni: '毀滅的種子……已經播下。｜倒數開始了，凡人們。',
    tsun: '哼，埋個包而已，誰都會啦。｜埋、埋得還行吧。',
  },
  defuse: {
    hot: '拆掉了！帥啊！｜拆彈成功！英雄！｜沒炸！你太強了！',
    calm: '拆得好。｜乾淨的拆彈。｜好，回合拿下。',
    funny: '剪對線了，沒炸｜紅線還是藍線？你猜對了｜這下我們都不用飛上天了',
    vet: '穩，就是要這樣。｜頂著壓力拆掉了，不錯。｜這種時候最能看出實力。',
    chuuni: '終焉的時鐘……被汝停止了。｜世界，因你而延續。',
    tsun: '哼，拆個包而已嘛…不過拆得很漂亮啦。｜我、我才沒有緊張！',
  },
  mvp: {
    hot: '這回合全靠你！｜MVP！你最強！｜太猛了這回合！',
    calm: '這回合打得好。｜MVP，實至名歸。｜好回合。',
    funny: 'MVP 請客喔｜這回合我只負責呼吸｜下回合也拜託你了',
    vet: '今天狀態不錯啊。｜這回合你是主角。｜保持住，別驕傲。',
    chuuni: '今日之星……閃耀於汝身。｜傳說，又多了一頁。',
    tsun: '這回合…勉強算你最好吧。｜哼，下回合 MVP 是我的！',
  },
  // ---------- 敵方被真人玩家殺掉（全頻道） ----------
  enemyDown: {
    hot: '可惡！再來一次！｜這傢伙太強了吧！｜下回合絕對打爆你！',
    calm: '…他很準。｜注意那個人。｜記住你了。',
    funny: '我只是探個頭而已啊｜又是那個人…｜我的復活幣呢',
    vet: '哼，運氣好而已。｜下回合給我等著。｜年輕人，不要太囂張。',
    chuuni: '可惡……封印在右手的力量還沒解放……｜這、這只是吾的分身……',
    tsun: '剛、剛剛那不算！｜哼！我才沒有輸！',
  },
  enemySniped: {
    hot: '又是那個狙擊手！｜可惡的大狙！',
    calm: '小心，有狙。｜那個狙擊位要處理。',
    funny: '又是那個狙擊手…｜我連他在哪都不知道',
    vet: '有狙，別亂探頭。｜那支大狙很煩。',
    chuuni: '來自遠方的死神之眼……',
    tsun: '狙、狙擊而已！有本事近戰啊！',
  },
  // ---------- 回覆指令 ----------
  ack: {
    hot: '收到！馬上來！｜交給我！｜好！衝了！',
    calm: '收到。｜了解。｜明白。',
    funny: '收到，老大｜遵命～｜好啦好啦',
    vet: '收到，照你說的做。｜行，聽你的。｜了解。',
    chuuni: '契約……成立。｜吾聽見了汝的召喚。',
    tsun: '哼，這次就聽你的。｜才、才不是因為你叫我喔！',
  },
  busyPlant: { all: '等等，我在下包！｜下包中，等我！' },
  busyDefuse: { all: '等等，我在拆包！｜拆包中，掩護我！' },
  busyFight: { all: '交火中，等一下！｜正在打，晚點！' },
  busyBomb: { all: '炸彈優先，晚點！｜先處理炸彈要緊！' },
  busyCarry: { all: '我拿著包，先去下包！｜我帶著包，不能亂跑！' },
  cmdLater: { all: '好了，我來了！｜解決了，照你說的做！' },
  // ---------- 回覆玩家的快捷回覆（對方再回一句就結束，不能再回） ----------
  replyThanks: {
    hot: '嘿嘿！繼續衝！｜一起贏下來！',
    calm: '嗯。｜繼續。',
    funny: '不客氣，記得請客｜這是我的榮幸～',
    vet: '保持下去。｜別鬆懈。',
    chuuni: '……命運如此安排罷了。',
    tsun: '哼，誰要你謝啦…',
  },
  replyPraised: {
    hot: '嘿嘿！我會繼續努力的！｜謝啦！一起衝！',
    calm: '謝了。｜嗯，繼續。',
    funny: '被誇了，今天值得紀念｜我要錄下來給我媽聽',
    vet: '還行吧，基本功而已。｜謝了，你也不錯。',
    chuuni: '吾之實力……總算被認可了嗎。',
    tsun: '哼，我本來就很強好嗎…｜才、才沒有很開心！',
  },
  replyTaunt: {
    hot: '你給我等著！｜下回合一定贏你！',
    calm: '…下回合見。｜嗯，GG。',
    funny: '好啦你最強｜我要去哭一下',
    vet: '小子，別得意太早。｜下回合教你做人。',
    chuuni: '吾…還會回來的……',
    tsun: '哼！下回合絕對打爆你！｜誰、誰要你道歉啦！',
  },
};
const SPLIT = {};
function lines(kind, style) {
  const e = L[kind];
  if (!e) return [];
  const key = kind + ':' + style;
  if (!SPLIT[key]) SPLIT[key] = (e[style] || e.all || e.calm || '').split('｜').filter(Boolean);
  return SPLIT[key];
}
// 挑一句（避開這個機器人上一次講的）
function line(p, kind, vars = {}) {
  const st = p.bot?.style || 'calm';
  const list = lines(kind, st);
  if (!list.length) return null;
  let s = list[Math.floor(Math.random() * list.length)];
  if (list.length > 1 && s === p.bot?.lastLine) s = list[(list.indexOf(s) + 1) % list.length];
  if (p.bot) p.bot.lastLine = s;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}
const talkK = (p) => (STYLES[p.bot?.style] || STYLES.calm).talk;

// ---------- 講話排程：先排進 r.talkQ，伺服器每一格把到時間的送出去 ----------
// o.all：全部人都看得到（敵人也看得到）　o.q：可以快捷回覆的種類　o.to：誰可以回覆（真人玩家 id）
function say(r, p, text, o = {}) {
  if (!text) return;
  const now = o.now || Date.now();
  (r.talkQ ||= []).push({ at: now + (o.delay ?? 500 + Math.random() * 900), id: p.id, team: p.team, text, all: !!o.all, q: o.q || null, to: o.to || 0 });
}
// 同一個機器人 20 秒內只講一次；同一隊的誇獎 8 秒內只講一次（ACE、殘局不受限制）
function canTalk(r, p, now, big) {
  if (!p.bot || r.rules?.practice) return false; // 練習模式的靶子不講話
  if (!big && now - (p.bot.talkAt || -1e9) < 20000) return false;
  if (!big && now - ((r.praiseAt ||= [0, 0])[p.team] || -1e9) < 8000) return false;
  return true;
}
function talked(r, p, now) { p.bot.talkAt = now; (r.praiseAt ||= [0, 0])[p.team] = now; }
const pick = (a) => a[Math.floor(Math.random() * a.length)];
// 隊友機器人誇真人玩家（kind 是台詞種類；who：指定誰講，不然隨機挑一個隊友機器人）
function praise(r, human, kind, now, o = {}) {
  const big = kind === 'ace' || kind === 'clutch';
  let bots = o.who ? [o.who] : [...r.players.values()].filter((q) => q.bot && q.team === human.team);
  bots = bots.filter((q) => canTalk(r, q, now, big) && Math.random() < (o.chance ?? 1) * (big ? 1 : talkK(q)));
  if (!bots.length) return false;
  const b = pick(bots);
  say(r, b, line(b, kind), { now, q: o.q || 'praise', to: human.id });
  talked(r, b, now);
  return true;
}
// 擊殺事件：killer 打倒 victim
function onKill(r, killer, victim, head, weapon, now, W) {
  if (!r.talkQ && !(r.players && [...r.players.values()].some((q) => !q.bot))) return;
  const human = (q) => q && !q.bot;
  // 記錄：誰剛打了誰、誰剛殺了誰（用來判斷「幫我報仇」「救了我」）
  killer.lastKillAt = now; killer.lastKillId = victim.id;
  killer.chainN = now - (killer.chainAt || 0) < 6000 ? (killer.chainN || 1) + 1 : 1;
  killer.chainAt = now;
  if (killer.team === victim.team) return;
  if (human(killer)) {
    const foes = [...r.players.values()].filter((q) => q.team === victim.team).length;
    const said =
      (foes >= 3 && killer.roundKills >= foes && praise(r, killer, 'ace', now)) ||
      (killer.chainN >= 3 && praise(r, killer, 'multi3', now, { chance: 0.8 })) ||
      (killer.chainN === 2 && praise(r, killer, 'multi2', now, { chance: 0.45 })) ||
      // 幫隊友報仇：這個敵人 6 秒內殺了我們的機器人
      (victim.lastKillAt && now - victim.lastKillAt < 6000 && (() => {
        const mate = r.players.get(victim.lastKillId);
        return mate && mate.bot && mate.team === killer.team && praise(r, killer, 'revenge', now, { who: mate, chance: 0.6, q: 'thank' });
      })()) ||
      // 救了隊友：這個敵人 2.5 秒內正在打我們的機器人（而且那個機器人還活著）
      (victim.lastDmgAt && now - victim.lastDmgAt < 2500 && (() => {
        const mate = r.players.get(victim.lastDmgId);
        return mate && mate.bot && mate.alive && mate.team === killer.team && praise(r, killer, 'saved', now, { who: mate, chance: 0.7, q: 'thank' });
      })()) ||
      (head && praise(r, killer, 'headshot', now, { chance: 0.3 }));
    // 被真人打倒的敵方機器人：在全頻道講一句
    if (victim.bot && canTalk(r, victim, now, true) && now - (victim.bot.talkAt || -1e9) > 20000 && Math.random() < 0.25 * talkK(victim)) {
      say(r, victim, line(victim, W?.ads?.scope ? 'enemySniped' : 'enemyDown'), { now, all: true, q: 'taunt', to: killer.id });
      victim.bot.talkAt = now;
    }
    return said;
  }
  // 機器人連殺：讓真人隊友可以誇他
  if (killer.bot && killer.chainN >= 2) offerGood(r, killer, killer.chainN >= 3 ? '三殺' : '雙殺', now);
}
// 記錄誰在打誰（用來判斷「救了隊友」）
function onDamage(attacker, target, now) { attacker.lastDmgAt = now; attacker.lastDmgId = target.id; }
// 機器人表現好：真人隊友可以快捷誇他（每個真人 12 秒最多跳一次）
function offerGood(r, bot, why, now) {
  for (const h of r.players.values()) {
    if (h.bot || h.team !== bot.team || now - (h.goodAt || -1e9) < 12000) continue;
    h.goodAt = now;
    (r.talkQ ||= []).push({ at: now + 300, good: true, id: bot.id, team: bot.team, why, to: h.id });
  }
}
function onPlant(r, p, now, kind) {
  if (p.bot) offerGood(r, p, kind === 'plant' ? '埋包' : '拆包', now);
  else praise(r, p, kind, now, { chance: 0.6 });
}
function onRoundEnd(r, winner, clutch, now) {
  if (winner < 0) return;
  if (clutch) {
    const c = r.players.get(clutch.id);
    if (c && !c.bot) { praise(r, c, 'clutch', now); return; }
    if (c && c.bot) { offerGood(r, c, `殘局 1v${clutch.vs}`, now); return; }
  }
  // MVP：贏的那隊這回合殺最多的真人（至少 2 殺）
  const best = [...r.players.values()].filter((q) => q.team === winner && (q.roundKills || 0) >= 2).sort((a, b) => b.roundKills - a.roundKills)[0];
  if (best && !best.bot) praise(r, best, 'mvp', now, { chance: 0.5 });
}
// 把到時間的話送出去；send(q, msg) 由伺服器提供
function flush(r, now, send) {
  if (!r.talkQ?.length) return;
  const keep = [];
  for (const m of r.talkQ) {
    if (m.at > now) { keep.push(m); continue; }
    for (const h of r.players.values()) {
      if (h.bot || (!m.all && h.team !== m.team)) continue;
      if (m.good) { if (h.id === m.to) { h.qrOffer = { id: m.id, q: 'good', at: now }; send(h, { t: 'good', id: m.id, why: m.why }); } continue; }
      const mine = m.q && h.id === m.to;
      if (mine) h.qrOffer = { id: m.id, q: m.q, at: now };
      send(h, { t: 'radio', id: m.id, text: m.text, all: m.all || undefined, q: mine ? m.q : undefined });
    }
  }
  r.talkQ = keep;
}

module.exports = { STYLES, pickStyle, line, talkK, say, canTalk, onKill, onDamage, onPlant, onRoundEnd, offerGood, flush };
