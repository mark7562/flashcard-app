// 快捷回覆、給機器人的指令（伺服器和瀏覽器共用）
(function (root) {
  // 快捷回覆：機器人對你說話時跳出 4 個選項（電腦按 1～4，手機點）
  // praise：隊友誇你　thank：隊友謝你　taunt：敵人被你打倒後講話　report：隊友報告狀況　good：隊友表現好，你可以誇他
  const QR = {
    praise: ['小意思 😎', '謝啦', '你也不錯', '一起贏下來'],
    thank: ['應該的', '下次換你救我', '欠我一次喔', '小事'],
    taunt: ['GG', '再來啊', '抱歉啦 😅', '太弱了吧'],
    report: ['收到', '我去幫你', '小心點', '等我'],
    good: ['好槍！', '幫大忙了', '就是你！', '穩 👍'],
  };
  // 回覆給全部人看（敵人）還是只有隊友看
  const QR_ALL = { taunt: true };
  // 機器人收到回覆後回哪一種話（null = 不回）
  const QR_BACK = { praise: 'replyThanks', thank: 'replyThanks', taunt: 'replyTaunt', report: null, good: 'replyPraised' };
  // 給隊友機器人的指令（電腦按 Z 打開，手機點 📢）
  const CMDS = [
    { id: 'support', text: '來支援我', say: '來支援我！' },
    { id: 'siteA', text: '回防 A', say: 'A 點！' },
    { id: 'siteB', text: '回防 B', say: 'B 點！' },
    { id: 'hold', text: '別太衝', say: '別太衝，守好位置' },
    { id: 'duel', text: '我去對槍', say: '我去對槍，你們別探頭' },
    { id: 'wait', text: '等我', say: '等我一下！' },
    { id: 'push', text: '一起衝', say: '一起衝！' },
    { id: 'spread', text: '散開', say: '散開！別擠在一起' },
  ];
  const Q = { QR, QR_ALL, QR_BACK, CMDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = Q;
  else root.QUICK = Q;
})(typeof window !== 'undefined' ? window : globalThis);
