// 武器資料：伺服器（判定傷害、射速、彈匣）和瀏覽器（畫面、手感）共用同一份
// slot：primary 主武器 / secondary 副武器 / melee 刀 / throw 投擲物
// body / head：打身體 / 打頭的傷害   fireMs：兩發之間最少隔多久   speed：拿著時的移動速度倍率
// spread：散布 [站著, 移動（跑滿速）, 空中]；走得越快越不準   moveSpread：霰彈槍移動時彈丸再散開幾倍   recoil：連射時散布累積多快
// rc：後座力彈道（全自動槍，見 recoilStep）   kick：沒有 rc 的槍每發槍口往上跳多少   pen：護甲穿透（有甲時多少比例直接扣血）
// reloadEmptyMs：子彈打光後換彈（要多拉一次槍機／放套筒，比較久）
// falloff：[開始衰減的距離, 衰減到最低的距離, 最低傷害倍率]
// ads：瞄準 { zoom 放大倍率, ms 開鏡時間, spread 散布倍率, speed 移動倍率, scope 狙擊鏡種類 }
// hipCone：狙擊槍不開鏡時，子彈落在以畫面中心為圓心、這個半徑（弧度）的大圈圈裡
// chest：打到胸口以上（腰部以上）的傷害   bolt：每發都要拉栓
// pellets：霰彈槍一發幾顆彈丸   pelletSpread：彈丸散開的半徑（弧度）
// shells：一顆一顆裝 { startMs 開始, eachMs 每顆, pumpMs 打光時最後要泵一次 }
// lockBack：打光時套筒停在後面
// burst：點放 { n 一次幾發, gapMs 每發間隔 }（fireMs = 一串打完後要等多久）
// settle：輕機槍站著連射越打越準 { per 每發縮小多少, min 最小倍率 }   quiet：消音（槍聲小、聽得到的距離短）
// 近戰：range 距離  back 從背後  head 打頭（重擊）  knock 把人打退（公尺／秒）  stun 電擊讓對方晃（毫秒）
// throwable：飛刀（右鍵丟出去，要撿回來） { speed, body, head }
(function (root) {
  const WEAPONS = {
    rifle: {
      id: 'rifle', slot: 'primary', name: 'M4A4', short: 'M4A4', side: 'def', icon: '🔫',
      mag: 30, fireMs: 100, reloadMs: 1800, reloadEmptyMs: 2300, body: 25, head: 110, speed: 1,
      spread: [0.004, 0.045, 0.09], recoil: 0.18, kick: 0.007, falloff: [22, 55, 0.8],
      rc: { up: 0.013, climb: 10, side: 0.009, sway: 7, dir: -1 }, pen: 0.7,
      ads: { zoom: 1.4, ms: 200, spread: 0.35, speed: 0.75 },
      desc: '全自動，射速快、彈匣大，什麼距離都能打；爆頭一發擊倒（對方沒戴頭盔、30 公尺內）',
    },
    smg: {
      id: 'smg', slot: 'primary', name: 'MK9', short: 'MK9', side: 'def', icon: '🔫',
      mag: 32, fireMs: 62, reloadMs: 1600, reloadEmptyMs: 2000, body: 21, head: 52, speed: 1.08,
      spread: [0.01, 0.03, 0.07], recoil: 0.12, kick: 0.0042, falloff: [8, 22, 0.45],
      rc: { up: 0.008, climb: 10, side: 0.01, sway: 4, dir: -1 }, pen: 0.5,
      ads: { zoom: 1.25, ms: 130, spread: 0.5, speed: 0.85 },
      desc: '射速最快、跑得快，近距離很兇；20 公尺外傷害掉很多',
    },
    shotgun: {
      id: 'shotgun', slot: 'primary', name: 'M87 泵動霰彈', short: 'M87', side: 'def', icon: '💥',
      mag: 6, fireMs: 850, reloadMs: 0, body: 17, head: 26, speed: 1,
      spread: [0, 0, 0], recoil: 0.5, kick: 0.03, falloff: [7, 22, 0.3],
      pen: 0.5,
      pellets: 9, pelletSpread: 0.075, moveSpread: 1.3, shells: { startMs: 500, eachMs: 480, pumpMs: 500 },
      ads: { zoom: 1.15, ms: 150, spread: 0.75, speed: 0.8 },
      desc: '一發 9 顆彈丸，近距離一發擊倒；每發要泵動上膛，一顆一顆裝彈（可以中途開槍）',
    },
    sniper: {
      id: 'sniper', slot: 'primary', name: 'M24 栓動狙擊', short: 'M24', icon: '🎯',
      mag: 5, fireMs: 1250, reloadMs: 2800, reloadEmptyMs: 3300, body: 75, chest: 150, head: 200, speed: 0.9,
      spread: [0.0004, 0.06, 0.12], recoil: 0.6, kick: 0.04, bolt: true, hipCone: 0.12,
      pen: 0.9,
      ads: { zoom: 4, ms: 320, spread: 1, speed: 0.55, scope: 'bolt' },
      desc: '開鏡打胸口以上一發擊倒（腹部、腿兩發）；每發都要拉栓；不開鏡幾乎打不準',
    },
    dmr: {
      id: 'dmr', slot: 'primary', name: 'M110 半自動狙擊', short: 'M110', icon: '🎯',
      mag: 7, fireMs: 340, reloadMs: 2400, reloadEmptyMs: 2900, body: 63, head: 125, speed: 0.93,
      spread: [0.0008, 0.05, 0.1], recoil: 0.4, kick: 0.035, hipCone: 0.1,
      pen: 0.8,
      ads: { zoom: 2.5, ms: 250, spread: 1, speed: 0.6, scope: 'dmr' },
      desc: '可以連發的狙擊槍：身體兩發、爆頭一發擊倒（有頭盔也是）；不開鏡幾乎打不準',
    },
    pistol: {
      id: 'pistol', slot: 'secondary', name: 'M9', short: 'M9', side: 'def', icon: '🔫',
      mag: 12, fireMs: 170, reloadMs: 1300, reloadEmptyMs: 1600, body: 22, head: 65, speed: 1.05,
      spread: [0.003, 0.03, 0.07], recoil: 0.3, kick: 0.02, falloff: [12, 35, 0.75], lockBack: true,
      pen: 0.7,
      ads: { zoom: 1.2, ms: 120, spread: 0.45, speed: 0.85 },
      desc: '換彈快、拿著跑得比較快，主武器沒子彈時的救命槍',
    },
    deagle: {
      id: 'deagle', slot: 'secondary', name: '沙鷹 .50', short: '沙鷹', icon: '🔫',
      mag: 7, fireMs: 340, reloadMs: 1700, reloadEmptyMs: 2000, body: 44, head: 115, speed: 1.05,
      spread: [0.004, 0.05, 0.1], recoil: 0.75, kick: 0.06, falloff: [25, 60, 0.88], lockBack: true,
      pen: 0.9,
      ads: { zoom: 1.25, ms: 170, spread: 0.4, speed: 0.85 },
      desc: '最強的手槍：爆頭一發（有頭盔 35 公尺內）、身體三發；後座很大，要練',
    },
    knife: {
      id: 'knife', slot: 'melee', name: '戰術刀', short: '刀', icon: '🔪', melee: true,
      fireMs: 500, range: 2.3, body: 55, back: 100, speed: 1.1,
      // 重擊：舉刀 windMs 後才砍中，傷害高但比較慢、距離比較短
      heavy: { body: 80, back: 100, range: 2.0, windMs: 300, fireMs: 1100 },
      desc: '輕擊兩刀擊倒；重擊（右鍵／手機長按）傷害 80；從背後一刀擊倒；拿著跑得最快',
    },
    // ---------- 第二批：新槍 ----------
    lmg: {
      id: 'lmg', slot: 'primary', name: 'M249', short: 'M249', icon: '🔫',
      mag: 50, fireMs: 82, reloadMs: 4300, reloadEmptyMs: 4900, body: 19, head: 50, speed: 0.82,
      spread: [0.012, 0.075, 0.13], recoil: 0.12, kick: 0.0055, falloff: [20, 50, 0.75], settle: { per: 0.05, min: 0.7 },
      rc: { up: 0.009, climb: 12, side: 0.011, sway: 8, dir: 1, tail: 0.12 }, pen: 0.75,
      ads: { zoom: 1.35, ms: 330, spread: 0.5, speed: 0.6 },
      desc: '50 發彈匣；單發傷害低但能一直壓制；站著連射會稍微變準，邊走邊打很散；換彈超久、走路很慢',
    },
    burst: {
      id: 'burst', slot: 'primary', name: 'FAMAS', short: 'FAMAS', side: 'def', icon: '🔫',
      mag: 30, fireMs: 380, reloadMs: 2000, reloadEmptyMs: 2400, body: 30, head: 100, speed: 1,
      spread: [0.0022, 0.045, 0.09], recoil: 0.2, kick: 0.008, falloff: [22, 55, 0.8], burst: { n: 3, gapMs: 62 },
      rc: { up: 0.011, climb: 9, side: 0.006, sway: 6, dir: -1 }, pen: 0.65,
      ads: { zoom: 1.6, ms: 220, spread: 0.3, speed: 0.72 },
      desc: '按一下打三發，一串之間會自動回正；中遠距離穩定，兩串（四發）擊倒；沒戴頭盔的人爆頭一發；近距離輸給步槍和衝鋒槍',
    },
    carbine: {
      id: 'carbine', slot: 'primary', name: 'M4A1-S', short: 'M4A1-S', side: 'def', icon: '🔫', quiet: true,
      mag: 20, fireMs: 115, reloadMs: 1900, reloadEmptyMs: 2300, body: 24, head: 105, speed: 1.03,
      spread: [0.0015, 0.04, 0.085], recoil: 0.15, kick: 0.006, falloff: [35, 70, 0.9],
      rc: { up: 0.011, climb: 10, side: 0.007, sway: 8, dir: -1 }, pen: 0.7,
      ads: { zoom: 1.6, ms: 190, spread: 0.25, speed: 0.78 },
      desc: '遠距離點射最準的步槍：第一發幾乎指哪打哪，遠距離傷害幾乎不掉（沒戴頭盔 50 公尺內爆頭一發）；有消音器；射速較慢、只有 20 發，近距離對掃會輸 M4A4',
    },
    autoshotgun: {
      id: 'autoshotgun', slot: 'primary', name: 'M1014 自動霰彈', short: 'M1014', icon: '💥',
      mag: 8, fireMs: 260, reloadMs: 2600, reloadEmptyMs: 3000, body: 11, head: 16, speed: 0.95,
      spread: [0.01, 0.05, 0.09], recoil: 0.5, kick: 0.025, pellets: 8, pelletSpread: 0.085, moveSpread: 1.3, falloff: [8, 22, 0.45],
      pen: 0.5,
      ads: { zoom: 1.15, ms: 180, spread: 0.8, speed: 0.8 },
      desc: '不用泵動、可以連發，近距離兩發擊倒；彈丸傷害比較低、彈匣小',
    },
    mpistol: {
      id: 'mpistol', slot: 'secondary', name: 'M93 機槍手槍', short: 'M93', icon: '🔫',
      mag: 18, fireMs: 62, reloadMs: 1500, reloadEmptyMs: 1800, body: 18, head: 45, speed: 1.05,
      spread: [0.012, 0.045, 0.08], recoil: 0.2, kick: 0.009, falloff: [10, 24, 0.65], lockBack: true,
      rc: { up: 0.011, climb: 6, side: 0.011, sway: 3, dir: 1 }, pen: 0.55,
      ads: { zoom: 1.15, ms: 120, spread: 0.6, speed: 0.85 },
      desc: '全自動手槍，射速超快但很散；近距離救命用',
    },
    revolver: {
      id: 'revolver', slot: 'secondary', name: '.357 左輪', short: '左輪', icon: '🔫',
      mag: 6, fireMs: 390, reloadMs: 2300, reloadEmptyMs: 2300, body: 40, head: 100, speed: 1.05,
      spread: [0.0018, 0.05, 0.1], recoil: 0.8, kick: 0.065, falloff: [30, 60, 0.85],
      pen: 0.85,
      ads: { zoom: 1.3, ms: 170, spread: 0.3, speed: 0.85 },
      desc: '6 發；最準、後座小、比沙鷹便宜；沒戴頭盔的人 30 公尺內爆頭一發；射速慢、換彈慢',
    },
    // ---------- 第四批：兩邊都能買 ----------
    p90: {
      id: 'p90', slot: 'primary', name: 'P90', short: 'P90', icon: '🔫',
      mag: 50, fireMs: 68, reloadMs: 2600, reloadEmptyMs: 3000, body: 20, head: 50, speed: 1.05,
      spread: [0.01, 0.035, 0.075], recoil: 0.14, kick: 0.006, falloff: [12, 30, 0.6],
      rc: { up: 0.009, climb: 8, side: 0.01, sway: 4, dir: 1 }, pen: 0.55,
      ads: { zoom: 1.25, ms: 150, spread: 0.55, speed: 0.85 },
      desc: '50 發、射速快、邊跑邊打也很穩；打不動有甲的人，遠距離很弱，換彈慢',
    },
    g3: {
      id: 'g3', slot: 'primary', name: 'G3', short: 'G3', icon: '🔫',
      mag: 20, fireMs: 160, reloadMs: 2300, reloadEmptyMs: 2800, body: 36, head: 120, speed: 0.94,
      spread: [0.005, 0.065, 0.12], recoil: 0.34, kick: 0.016, falloff: [30, 70, 0.85],
      rc: { up: 0.022, climb: 7, side: 0.012, sway: 5, dir: -1 }, pen: 0.85,
      ads: { zoom: 1.5, ms: 230, spread: 0.35, speed: 0.7 },
      desc: '射速慢、很痛：身體三發、爆頭一發（有頭盔 30 公尺內），遠距離也不太掉；只有 20 發，後座大，適合點射',
    },
    // ---------- 第三批：進攻方專用（爆破模式／爆破競賽只有進攻方能買；防守方的對應槍見 PAIR） ----------
    ak: {
      id: 'ak', slot: 'primary', name: 'AK-47', short: 'AK-47', icon: '🔫', side: 'atk',
      mag: 30, fireMs: 116, reloadMs: 2000, reloadEmptyMs: 2500, body: 27, head: 130, speed: 0.97,
      spread: [0.006, 0.06, 0.11], recoil: 0.26, kick: 0.01, falloff: [18, 50, 0.8],
      rc: { up: 0.016, climb: 9, side: 0.012, sway: 6, dir: 1 }, pen: 0.78,
      ads: { zoom: 1.4, ms: 210, spread: 0.4, speed: 0.73 },
      desc: '進攻方的主力步槍：爆頭一槍擊倒：有頭盔 20 公尺內、沒頭盔任何距離；射速比 M4A4 慢、後座大，要會壓槍',
    },
    aks: {
      id: 'aks', slot: 'primary', name: 'AKS-74U', short: 'AKS-74U', icon: '🔫', side: 'atk',
      mag: 35, fireMs: 92, reloadMs: 1800, reloadEmptyMs: 2200, body: 22, head: 58, speed: 1.03,
      spread: [0.006, 0.035, 0.08], recoil: 0.16, kick: 0.006, falloff: [16, 42, 0.7],
      rc: { up: 0.012, climb: 9, side: 0.011, sway: 5, dir: 1 }, pen: 0.65,
      ads: { zoom: 1.3, ms: 170, spread: 0.45, speed: 0.8 },
      desc: '進攻方的便宜步槍：35 發、跑起來也還算準；傷害比較低，遠距離會掉',
    },
    mac10: {
      id: 'mac10', slot: 'primary', name: 'MAC-10', short: 'MAC-10', icon: '🔫', side: 'atk',
      mag: 30, fireMs: 55, reloadMs: 1700, reloadEmptyMs: 2100, body: 18, head: 46, speed: 1.1,
      spread: [0.016, 0.03, 0.07], recoil: 0.14, kick: 0.005, falloff: [8, 22, 0.55],
      rc: { up: 0.008, climb: 8, side: 0.013, sway: 3, dir: 1 }, pen: 0.5,
      ads: { zoom: 1.2, ms: 120, spread: 0.6, speed: 0.88 },
      desc: '進攻方的衝鋒槍：射速超快、跑得快，邊跑邊打也不太散；站著也不會比較準，遠距離很弱',
    },
    sawedoff: {
      id: 'sawedoff', slot: 'primary', name: '雙管短霰彈', short: '雙管霰彈', icon: '💥', side: 'atk',
      mag: 2, fireMs: 220, reloadMs: 2100, reloadEmptyMs: 2100, body: 14, head: 22, speed: 1.02,
      spread: [0, 0, 0], recoil: 0.55, kick: 0.035, pellets: 10, pelletSpread: 0.11, moveSpread: 1.15, falloff: [4, 14, 0.2],
      pen: 0.5,
      ads: { zoom: 1.1, ms: 140, spread: 0.8, speed: 0.85 },
      desc: '進攻方的霰彈槍：只有 2 發但可以連開，貼臉一發擊倒；彈丸很散，距離一拉開就沒用',
    },
    tt33: {
      id: 'tt33', slot: 'secondary', name: 'TT-33', short: 'TT-33', icon: '🔫', side: 'atk',
      mag: 8, fireMs: 200, reloadMs: 1400, reloadEmptyMs: 1700, body: 26, head: 78, speed: 1.05,
      spread: [0.0035, 0.035, 0.075], recoil: 0.38, kick: 0.024, falloff: [14, 38, 0.75], lockBack: true,
      pen: 0.65,
      ads: { zoom: 1.2, ms: 120, spread: 0.45, speed: 0.85 },
      desc: '進攻方的基本手槍：只有 8 發，但每發比 M9 痛',
    },
    // ---------- 近戰 ----------
    butterfly: {
      id: 'butterfly', slot: 'melee', name: '蝴蝶刀', short: '蝴蝶刀', icon: '🦋', melee: true,
      fireMs: 360, range: 2.0, body: 38, back: 100, speed: 1.12,
      heavy: { body: 62, back: 100, range: 1.9, windMs: 220, fireMs: 800 },
      desc: '揮得最快、距離最短；從背後一刀擊倒',
    },
    karambit: {
      id: 'karambit', slot: 'melee', name: '爪刀', short: '爪刀', icon: '🌙', melee: true,
      fireMs: 420, range: 2.1, body: 45, back: 100, speed: 1.1,
      combo: { add: 10, max: 2, ms: 900 }, // 連擊：連續砍中同一個人，每下 +10（45 → 55 → 65），停手 0.9 秒就重算
      heavy: { body: 65, back: 100, range: 2.0, windMs: 260, fireMs: 950 },
      desc: '連擊：連續砍中同一個人越砍越痛（45 → 55 → 65，兩下接上就擊倒）；重擊往前勾刺 65；從背後一刀擊倒',
    },
    bat: {
      id: 'bat', slot: 'melee', name: '球棒', short: '球棒', icon: '⚾', melee: true,
      fireMs: 650, range: 2.6, body: 45, back: 55, speed: 1.0,
      heavy: { body: 70, back: 80, range: 2.6, windMs: 380, fireMs: 1150, knock: 9 },
      desc: '重擊會把人打飛退後幾步',
    },
    axe: {
      id: 'axe', slot: 'melee', name: '斧頭', short: '斧頭', icon: '🪓', melee: true,
      fireMs: 780, range: 2.5, body: 50, back: 60, speed: 1.0,
      heavy: { body: 80, back: 90, head: 120, range: 2.4, windMs: 450, fireMs: 1300 },
      desc: '重擊打中頭一下擊倒；揮得比較慢',
    },
    hammer: {
      id: 'hammer', slot: 'melee', name: '大錘', short: '大錘', icon: '🔨', melee: true,
      fireMs: 1000, range: 2.5, body: 60, back: 70, speed: 0.85,
      heavy: { body: 95, back: 100, head: 130, range: 2.5, windMs: 650, fireMs: 1600, knock: 5 },
      desc: '重擊幾乎一下擊倒；很慢，拿著走路也慢',
    },
    baton: {
      id: 'baton', slot: 'melee', name: '電擊棍', short: '電擊棍', icon: '⚡', melee: true,
      fireMs: 560, range: 2.1, body: 35, back: 45, speed: 1.05, stun: 500,
      heavy: { body: 50, back: 60, range: 2.1, windMs: 300, fireMs: 1000, stun: 1300 },
      desc: '打中會電到對方：畫面晃、移動變慢（重擊比較久）',
    },
    katana: {
      id: 'katana', slot: 'melee', name: '武士刀', short: '武士刀', icon: '⚔', melee: true,
      fireMs: 520, range: 3.2, body: 45, back: 70, speed: 1.0,
      heavy: { body: 75, back: 90, range: 3.4, windMs: 350, fireMs: 1050 },
      desc: '攻擊距離最長；重擊是居合斬（蓄力後拔刀橫斬）',
    },
    tknife: {
      id: 'tknife', slot: 'melee', name: '飛刀', short: '飛刀', icon: '🗡', melee: true,
      fireMs: 450, range: 2.0, body: 40, back: 70, speed: 1.08,
      heavy: { body: 40, back: 70, range: 2.0, windMs: 160, fireMs: 600 },
      throwable: { speed: 32, body: 75, head: 150 },
      desc: '右鍵（手機長按）把刀丟出去：打身體 75、爆頭一發擊倒；丟出去要走過去撿回來',
    },
    // ---------- 生化模式專用（不能自己選） ----------
    // 殭屍爪：打人類 50，兩下感染；每 0.8 秒一下；跑比較快
    claw: {
      id: 'claw', slot: 'melee', name: '殭屍爪', short: '爪子', icon: '🧟', melee: true, zombie: true,
      fireMs: 1500, range: 2.1, body: 50, back: 50, speed: 1.1,
      desc: '殭屍只能用爪子：1.5 秒抓一下，打人類兩下就會感染',
    },
    // 英雄長刀：扇形範圍，一刀可以砍到好幾隻殭屍並擊退（傷害再乘上人類最高等級加成）
    herosword: {
      id: 'herosword', slot: 'melee', name: '英雄長刀', short: '英雄刀', icon: '⚔', melee: true, hero: true,
      fireMs: 750, range: 3.0, body: 160, back: 160, speed: 1.1, cleave: 0.5, knock: 1.5,
      heavy: { body: 520, back: 520, range: 3.2, windMs: 450, fireMs: 1200, knock: 5 },
      desc: '生化英雄限定：發光長刀，扇形範圍砍到好幾隻殭屍並擊退；重擊蓄力後一刀 520（都再乘上最高等級加成）',
    },
    // 投擲物（爆破模式限定）：每回合各一顆；數值在 nades.js
    frag: { id: 'frag', slot: 'throw', name: '手榴彈', short: '手榴彈', icon: '🧨', nade: true, speed: 1.05, desc: '1.6 秒後爆炸，範圍 6.5 公尺、最多 100 傷害；會炸到自己，不會炸到隊友；可以暫時炸開煙霧' },
    flash: { id: 'flash', slot: 'throw', name: '閃光彈', short: '閃光彈', icon: '✨', nade: true, speed: 1.05, desc: '1.4 秒後爆開，看著它的人白畫面約 3 秒（側面 1.5 秒）；自己也會被閃' },
    smoke: { id: 'smoke', slot: 'throw', name: '煙霧彈', short: '煙霧彈', icon: '💨', nade: true, speed: 1.05, desc: '停下來後冒出半徑 4.5 公尺的濃煙，維持 15 秒；會蓋掉火焰' },
    molotov: { id: 'molotov', slot: 'throw', name: '火焰彈', short: '火焰彈', icon: '🔥', nade: true, speed: 1.05, desc: '碰到地面就燒起來，半徑 3 公尺、7 秒，每秒約 32 傷害；隊友和自己也會被燒；被煙霧蓋掉' },
    stun: { id: 'stun', slot: 'throw', name: '震撼彈', short: '震撼彈', icon: '🚨', nade: true, speed: 1.05, desc: '1.4 秒後爆開，8 公尺內看得到它的人 3 秒內畫面搖晃、移動和轉身變慢' },
    // 炸彈（爆破模式，進攻方帶著的那顆）：雙手拿，排在主武器上面；在包點按住開槍或埋彈鍵埋下；可以丟給隊友
    c4: { id: 'c4', slot: 'bomb', name: 'C4 炸彈', short: '炸彈', icon: '💣', bomb: true, fireMs: 300, speed: 1, desc: '進攻方的炸彈：到包點按住開槍（或埋彈鍵）埋下；可以丟給隊友' },
  };
  // 每個欄位可以選的武器
  const CHOICES = {
    primary: ['rifle', 'carbine', 'burst', 'ak', 'aks', 'g3', 'smg', 'mac10', 'p90', 'shotgun', 'sawedoff', 'autoshotgun', 'lmg', 'sniper', 'dmr'],
    secondary: ['pistol', 'tt33', 'mpistol', 'deagle', 'revolver'],
    melee: ['knife', 'butterfly', 'karambit', 'bat', 'axe', 'hammer', 'baton', 'katana', 'tknife'],
    throw1: ['frag', 'flash', 'smoke', 'molotov', 'stun'], throw2: ['frag', 'flash', 'smoke', 'molotov', 'stun'],
  };
  const SLOT_OF = { primary: 'primary', secondary: 'secondary', melee: 'melee', throw1: 'throw', throw2: 'throw' };
  const DEFAULT_LOADOUT = { primary: 'rifle', secondary: 'pistol', melee: 'knife', throw1: 'flash', throw2: 'smoke' };
  // 能拿在手上的欄位（投擲物只有爆破模式能用）
  const HAND_SLOTS = ['primary', 'secondary', 'melee'];
  const BOMB_SLOTS = ['primary', 'secondary', 'melee', 'throw1', 'throw2'];
  const isBombMode = (mode) => mode === 'bomb' || mode === 'comp'; // 爆破模式、爆破競賽
  // ---------- 攻守專用槍（只在爆破模式／爆破競賽生效；其他模式所有槍都能用） ----------
  // side：'atk' 進攻方專用 / 'def' 防守方專用 / 沒寫 = 兩邊都能用
  // PAIR：拿到另一方的槍時換成哪一把（爆破模式的自選套裝用；爆破競賽是用買的，撿到敵人的槍照樣能用）
  const PAIR = {
    ak: 'rifle', aks: 'burst', mac10: 'smg', sawedoff: 'shotgun', tt33: 'pistol',
    rifle: 'ak', carbine: 'ak', burst: 'aks', smg: 'mac10', shotgun: 'sawedoff', pistol: 'tt33',
  };
  const sideOk = (id, atk) => { const s = WEAPONS[id]?.side; return !s || (s === 'atk') === !!atk; };
  const forSide = (id, atk) => (id && !sideOk(id, atk) ? PAIR[id] || id : id);
  const basePistol = (atk) => (atk ? 'tt33' : 'pistol'); // 每回合免費的基本手槍
  // 整套裝備換成這一方能用的
  function kitForSide(l, atk) {
    const out = { ...l };
    for (const k of ['primary', 'secondary']) if (out[k]) out[k] = forSide(out[k], atk);
    return out;
  }
  const slotsFor = (mode, practice) => (isBombMode(mode) || practice ? BOMB_SLOTS : HAND_SLOTS); // 練習場也能拿投擲物

  // ---------- 爆破競賽：經濟系統 ----------
  // price：價格  reward：用它擊殺敵人拿到的錢（便宜的槍獎金高，讓存錢局也有翻盤的機會）
  // 刀免費、擊殺獎金最高；基本手槍每回合都有
  const ECON = {
    start: 800, max: 16000,
    win: 3000, winObj: 3300, // 回合勝利；炸彈爆炸／拆彈成功的那隊多一點
    loss: [1400, 1900, 2400, 2900, 3400], // 連敗獎金（贏一回合就歸零）
    plantTeam: 600, plant: 300, defuse: 300, // 進攻方輸了但有埋包：全隊加；埋包、拆包的人自己加
    buyMs: 15000, // 開打後還能買幾秒（要待在出生區）
    price: {
      pistol: 0, tt33: 0, mpistol: 500, revolver: 500, deagle: 700,
      sawedoff: 1000, mac10: 1050, shotgun: 1100, smg: 1200, aks: 1800, autoshotgun: 1500, burst: 2000, p90: 2350, ak: 2700, carbine: 2900, rifle: 3000, g3: 3300, dmr: 3800, sniper: 4700, lmg: 3300,
      flash: 200, smoke: 300, frag: 300, stun: 300, molotov: 500,
      light: 600, heavy: 1100, regen: 900, kit: 400,
    },
    reward: { shotgun: 900, sawedoff: 900, smg: 600, mac10: 600, p90: 300, autoshotgun: 600, sniper: 100, melee: 1500, def: 300 },
    // 護甲：保護身體；只有重甲附頭盔，爆頭也照比例擋。每次身體受到的傷害有一半轉給護甲、扣掉一樣多的護甲值，護甲扣完就全部打在血上
    absorb: 0.5,
    armor: {
      light: { id: 'light', name: '輕甲', short: '輕甲', icon: '🦺', max: 50, desc: '50 點護甲' },
      heavy: { id: 'heavy', name: '重甲', short: '重甲', icon: '🛡', max: 100, desc: '100 點護甲＋頭盔：爆頭也會擋（M4、FAMAS、手槍就打不出一槍爆頭）' },
      regen: { id: 'regen', name: '再生護甲', short: '再生甲', icon: '💠', max: 30, desc: '30 點護盾（沒頭盔）：子彈先全部打在護盾上，扣完才扣血；2.5 秒沒被打就回復，每秒 20 點（每回合最多回 50 點）', delay: 2500, rate: 20, cap: 50 },
    },
    kit: { id: 'kit', name: '拆彈器', short: '拆彈器', icon: '✂', desc: '拆彈時間 6 秒 → 4 秒（只有防守方能買）', ms: 4000 },
  };
  // 一樣東西多少錢、用它擊殺拿多少獎金
  const priceOf = (id) => ECON.price[id] ?? null;
  // 懸賞：連殺 3 次以上（中間沒死）的人被殺掉，殺他的人多拿 (連殺 - 2) × $200，最多 $1,000
  const bountyOf = (streak) => streak >= 3 ? Math.min(1000, (streak - 2) * 200) : 0;
  function rewardOf(id) {
    const w = WEAPONS[id];
    if (w?.melee) return ECON.reward.melee;
    return ECON.reward[id] ?? ECON.reward.def;
  }
  // 商店分頁
  const SHOP = {
    primary: ['mac10', 'smg', 'sawedoff', 'shotgun', 'autoshotgun', 'aks', 'burst', 'p90', 'ak', 'carbine', 'rifle', 'g3', 'dmr', 'sniper', 'lmg'],
    secondary: ['tt33', 'pistol', 'mpistol', 'revolver', 'deagle'],
    throw: ['flash', 'smoke', 'frag', 'stun', 'molotov'],
    gear: ['light', 'heavy', 'regen', 'kit'],
  };
  // 爆破競賽的身上裝備：欄位可以是空的（null），刀一定有
  function cleanInv(l, melee) {
    const ok = (slot, v) => v && CHOICES[slot].includes(v) ? v : null;
    return { primary: ok('primary', l?.primary), secondary: ok('secondary', l?.secondary), melee: CHOICES.melee.includes(melee || l?.melee) ? melee || l.melee : 'knife', throw1: ok('throw1', l?.throw1), throw2: ok('throw2', l?.throw2) };
  }
  const LIST = Object.keys(WEAPONS); // 同步位置時用編號代表武器

  // 檢查玩家送來的套裝，不合法的欄位換成預設
  function clean(l) {
    const out = {};
    for (const k of Object.keys(CHOICES)) {
      const v = l && l[k];
      out[k] = CHOICES[k].includes(v) ? v : DEFAULT_LOADOUT[k];
    }
    return out;
  }

  // 距離衰減：回傳傷害倍率
  function falloff(w, dist) {
    const f = w.falloff;
    if (!f || dist <= f[0]) return 1;
    if (dist >= f[1]) return f[2];
    return 1 - (1 - f[2]) * (dist - f[0]) / (f[1] - f[0]);
  }
  // 換彈要多久（霰彈槍一顆一顆裝：開始＋每顆＋打光時最後泵一次）
  function reloadTime(w, ammo) {
    if (w.shells) return w.shells.startMs + (w.mag - ammo) * w.shells.eachMs + (ammo <= 0 ? w.shells.pumpMs : 0);
    return ammo <= 0 && w.reloadEmptyMs ? w.reloadEmptyMs : w.reloadMs;
  }
  // 霰彈槍換彈開始 t 毫秒後已經裝進去幾顆
  function shellsLoaded(w, t) {
    return Math.max(0, Math.floor((t - w.shells.startMs) / w.shells.eachMs) + 1);
  }

  // 固定種子的亂數：伺服器和瀏覽器用同一個種子算出一模一樣的彈道
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // 以 d 為中心、半徑 radius（弧度）的圓裡，平均隨機挑 n 個方向
  function coneDirs(d, seed, n, radius) {
    const rand = rng(seed);
    let rx, ry, rz;
    if (Math.abs(d[1]) > 0.98) { rx = 1; ry = 0; rz = 0; } else {
      rx = -d[2]; ry = 0; rz = d[0]; // 右邊 = d × 上
      const l = Math.hypot(rx, rz); rx /= l; rz /= l;
    }
    const ux = ry * d[2] - rz * d[1], uy = rz * d[0] - rx * d[2], uz = rx * d[1] - ry * d[0]; // 上 = 右 × d
    const out = [];
    for (let i = 0; i < n; i++) {
      const r = radius * Math.sqrt(rand()), a = rand() * Math.PI * 2;
      const tx = Math.tan(r) * Math.cos(a), ty = Math.tan(r) * Math.sin(a);
      const x = d[0] + rx * tx + ux * ty, y = d[1] + ry * tx + uy * ty, z = d[2] + rz * tx + uz * ty;
      const l = Math.hypot(x, y, z);
      out.push([x / l, y / l, z / l]);
    }
    return out;
  }

  // ---- 後座力彈道（CS 式：每把槍固定的路線，可以背、可以反向壓） ----
  // rc：{ up 每發往上（弧度）, climb 前幾發主要往上爬（越爬越兇）, tail 爬完之後每發往上的比例,
  //       side 之後每發左右擺多少, sway 擺幾發換一次方向, dir 先往哪邊（1 左、-1 右）, back 停火後每秒回正多少 }
  // 沒有 rc 的槍（手槍、狙擊、霰彈）：每發往上跳 kick，左右小抖
  // 回傳第 n 發（1 = 第一發打出去之後）讓槍口移動多少 [左右, 上下]
  function recoilStep(w, n, rnd = Math.random) {
    const R = w.rc;
    const jit = () => 1 + (rnd() - 0.5) * 0.24; // 每發 ±12%，路線大致固定
    if (!R) return [(rnd() - 0.5) * (w.kick || 0) * 0.3, (w.kick || 0) * jit()];
    const c = R.climb;
    const up = n <= c ? R.up * (0.5 + n / c) : R.up * (R.tail ?? 0.15);
    const s0 = Math.round(c * 0.7);
    const side = n < s0 ? R.side * 0.2 * R.dir : R.side * R.dir * Math.cos(Math.PI * (n - s0) / R.sway);
    return [side * jit(), up * jit()];
  }
  const recoilBack = (w) => (w.rc && w.rc.back) || 7; // 停火後槍口回正的速度（每秒，指數）
  // 停火多久之後開始回正
  const recoilRestMs = (w) => (w.burst ? w.burst.gapMs : w.fireMs) * 1.15 + 20; // 點放：一串打完就開始回
  // 連射累積的散布（加在槍本身的散布上），上下比左右大
  const SPRAY = 0.025;
  // 散布落點：base 是槍本身（站著／移動／空中）的散布，spray 是連射累積的散布（0~1）
  // 回傳 [左右, 上下] 偏移（弧度）：圓形均勻分布 + 上下拉長的連射散布
  function spreadOffset(base, spray, rnd = Math.random) {
    const r1 = Math.sqrt(rnd()) * 0.5 * base, a1 = rnd() * Math.PI * 2;
    const r2 = Math.sqrt(rnd()) * 0.5 * spray * SPRAY, a2 = rnd() * Math.PI * 2;
    return [Math.cos(a1) * r1 + Math.cos(a2) * r2 * 0.6, Math.sin(a1) * r1 + Math.sin(a2) * r2 * 1.4];
  }
  // 護甲穿透：pen = 打在有甲的身體上，有多少比例直接扣血（其餘由護甲吸收、扣護甲）；沒寫的是 0.5
  const penOf = (w) => (w && w.pen) ?? ECON.absorb;

  const W = { recoilStep, recoilBack, recoilRestMs, spreadOffset, penOf, SPRAY, WEAPONS, PAIR, sideOk, forSide, basePistol, kitForSide, CHOICES, SLOT_OF, DEFAULT_LOADOUT, HAND_SLOTS, BOMB_SLOTS, slotsFor, isBombMode, ECON, SHOP, priceOf, rewardOf, bountyOf, cleanInv, LIST, clean, falloff, reloadTime, shellsLoaded, coneDirs };
  if (typeof module !== 'undefined' && module.exports) module.exports = W;
  else root.GAME_WEAPONS = W;
})(typeof self !== 'undefined' ? self : this);
