// 槍聲：分層合成（爆裂、衝擊、槍身、機械、回音），開遊戲時先做好，每把槍 3 個略有差異的版本輪流播
// render(取樣率) → { 武器 id: [Float32Array × 3] }
const G = {
  ak: { crack: 0.9, crackF: 2500, punch: 1.0, punchF: 170, punchEnd: 55, punchLen: 0.14, drive: 3.5, body: 0.9, bodyLo: 250, bodyHi: 1800, bodyLen: 0.12, mech: 0.12, mechF: 1400, mechAt: 0.03, tail: 0.35, tailF: 900, tailLen: 0.8 },
  rifle: { crack: 0.8, crackF: 3200, punch: 0.85, punchF: 200, punchEnd: 70, punchLen: 0.11, drive: 3, body: 0.8, bodyLo: 400, bodyHi: 2600, bodyLen: 0.1, mech: 0.12, mechF: 1700, mechAt: 0.025, tail: 0.3, tailF: 1100, tailLen: 0.7 },
  sniper: { crack: 1.2, crackF: 2000, punch: 1.2, punchF: 150, punchEnd: 40, punchLen: 0.22, drive: 4, body: 1.0, bodyLo: 200, bodyHi: 2200, bodyLen: 0.18, mech: 0, mechF: 0, mechAt: 0, tail: 0.5, tailF: 800, tailLen: 1.6 },
  deagle: { crack: 1.0, crackF: 2200, punch: 1.1, punchF: 160, punchEnd: 50, punchLen: 0.16, drive: 4, body: 0.9, bodyLo: 250, bodyHi: 2000, bodyLen: 0.13, mech: 0.15, mechF: 1300, mechAt: 0.04, tail: 0.35, tailF: 900, tailLen: 0.9 },
  pistol: { crack: 0.8, crackF: 3800, punch: 0.6, punchF: 260, punchEnd: 90, punchLen: 0.07, drive: 2.5, body: 0.7, bodyLo: 600, bodyHi: 3500, bodyLen: 0.07, mech: 0.12, mechF: 2000, mechAt: 0.02, tail: 0.2, tailF: 1300, tailLen: 0.5 },
  smg: { crack: 0.7, crackF: 3600, punch: 0.6, punchF: 240, punchEnd: 85, punchLen: 0.07, drive: 2.5, body: 0.7, bodyLo: 500, bodyHi: 3200, bodyLen: 0.07, mech: 0.15, mechF: 1900, mechAt: 0.02, tail: 0.2, tailF: 1200, tailLen: 0.45 },
  shotgun: { crack: 1.1, crackF: 1800, punch: 1.3, punchF: 130, punchEnd: 40, punchLen: 0.2, drive: 4.5, body: 1.2, bodyLo: 180, bodyHi: 1600, bodyLen: 0.2, mech: 0, mechF: 0, mechAt: 0, tail: 0.45, tailF: 700, tailLen: 1.1 },
  dmr: { crack: 1.1, crackF: 2400, punch: 1.05, punchF: 165, punchEnd: 48, punchLen: 0.17, drive: 3.8, body: 0.95, bodyLo: 230, bodyHi: 2200, bodyLen: 0.15, mech: 0.14, mechF: 1500, mechAt: 0.035, tail: 0.42, tailF: 850, tailLen: 1.1 },
  lmg: { crack: 0.85, crackF: 2600, punch: 1.0, punchF: 175, punchEnd: 55, punchLen: 0.12, drive: 3.6, body: 0.9, bodyLo: 250, bodyHi: 1900, bodyLen: 0.11, mech: 0.18, mechF: 1150, mechAt: 0.03, tail: 0.32, tailF: 850, tailLen: 0.8 },
  burst: { crack: 0.85, crackF: 3500, punch: 0.8, punchF: 215, punchEnd: 75, punchLen: 0.1, drive: 3, body: 0.8, bodyLo: 450, bodyHi: 2800, bodyLen: 0.09, mech: 0.1, mechF: 1800, mechAt: 0.02, tail: 0.28, tailF: 1150, tailLen: 0.65 },
  carbine: { crack: 0.15, crackF: 4000, punch: 0.45, punchF: 230, punchEnd: 90, punchLen: 0.06, drive: 1.5, body: 0.55, bodyLo: 700, bodyHi: 3500, bodyLen: 0.06, mech: 0.35, mechF: 1900, mechAt: 0.008, tail: 0.06, tailF: 1500, tailLen: 0.25 },
  autoshotgun: { crack: 1.0, crackF: 2000, punch: 1.15, punchF: 140, punchEnd: 45, punchLen: 0.17, drive: 4.2, body: 1.1, bodyLo: 200, bodyHi: 1800, bodyLen: 0.16, mech: 0.15, mechF: 1250, mechAt: 0.05, tail: 0.4, tailF: 750, tailLen: 0.9 },
  mpistol: { crack: 0.75, crackF: 3900, punch: 0.55, punchF: 270, punchEnd: 95, punchLen: 0.06, drive: 2.4, body: 0.65, bodyLo: 650, bodyHi: 3600, bodyLen: 0.06, mech: 0.13, mechF: 2100, mechAt: 0.018, tail: 0.18, tailF: 1300, tailLen: 0.4 },
  revolver: { crack: 1.15, crackF: 2100, punch: 1.15, punchF: 150, punchEnd: 45, punchLen: 0.18, drive: 4.2, body: 0.95, bodyLo: 220, bodyHi: 1900, bodyLen: 0.14, mech: 0.08, mechF: 1000, mechAt: 0.06, tail: 0.42, tailF: 850, tailLen: 1.1 },
  aks: { crack: 1.0, crackF: 3400, punch: 0.8, punchF: 200, punchEnd: 65, punchLen: 0.1, drive: 3.6, body: 0.95, bodyLo: 500, bodyHi: 3300, bodyLen: 0.09, mech: 0.12, mechF: 1600, mechAt: 0.025, tail: 0.3, tailF: 1200, tailLen: 0.65 },
  mac10: { crack: 0.65, crackF: 4200, punch: 0.5, punchF: 280, punchEnd: 100, punchLen: 0.05, drive: 2.2, body: 0.65, bodyLo: 800, bodyHi: 4000, bodyLen: 0.05, mech: 0.17, mechF: 2300, mechAt: 0.015, tail: 0.15, tailF: 1400, tailLen: 0.35 },
  sawedoff: { crack: 1.3, crackF: 1700, punch: 1.45, punchF: 120, punchEnd: 35, punchLen: 0.22, drive: 5, body: 1.3, bodyLo: 160, bodyHi: 1500, bodyLen: 0.22, mech: 0, mechF: 0, mechAt: 0, tail: 0.5, tailF: 650, tailLen: 1.2 },
  p90: { crack: 0.6, crackF: 4600, punch: 0.5, punchF: 300, punchEnd: 110, punchLen: 0.05, drive: 2.0, body: 0.6, bodyLo: 900, bodyHi: 4300, bodyLen: 0.05, mech: 0.12, mechF: 2600, mechAt: 0.015, tail: 0.14, tailF: 1500, tailLen: 0.35 },
  g3: { crack: 1.05, crackF: 2300, punch: 1.1, punchF: 150, punchEnd: 45, punchLen: 0.16, drive: 4.0, body: 1.0, bodyLo: 220, bodyHi: 1900, bodyLen: 0.14, mech: 0.16, mechF: 1300, mechAt: 0.04, tail: 0.4, tailF: 800, tailLen: 0.95 },
  tt33: { crack: 0.95, crackF: 4200, punch: 0.6, punchF: 280, punchEnd: 100, punchLen: 0.065, drive: 2.8, body: 0.75, bodyLo: 700, bodyHi: 4000, bodyLen: 0.065, mech: 0.12, mechF: 2200, mechAt: 0.02, tail: 0.24, tailF: 1400, tailLen: 0.55 },
};
export const GUN_IDS = Object.keys(G);
export function render(SR) {
  const rnd = () => Math.random() * 2 - 1;
  const lp1 = (x, f) => { const a = Math.exp(-2 * Math.PI * f / SR); let y = 0; return x.map((v) => (y = (1 - a) * v + a * y)); };
  const hp1 = (x, f) => { const l = lp1(x, f); return x.map((v, i) => v - l[i]); };
  const noiseSeg = (len) => { const b = new Float32Array(Math.floor(len * SR)); for (let i = 0; i < b.length; i++) b[i] = rnd(); return b; };
  const add = (b, t0, seg, vol, env) => { const i0 = Math.floor(t0 * SR); for (let i = 0; i < seg.length && i0 + i < b.length; i++) b[i0 + i] += seg[i] * vol * env(i / SR, i / seg.length); };
  function shot(p) {
    const b = new Float32Array(Math.ceil((p.tailLen + 0.1) * SR));
    const v = 1 + rnd() * 0.08, pf = 1 + rnd() * 0.04; // 每個版本有點不一樣
    add(b, 0, hp1(noiseSeg(0.012), p.crackF), p.crack * v, (t) => Math.exp(-t / 0.0025)); // 爆裂
    { // 衝擊：往下掉的低音過 tanh（產生泛音，手機也聽得到）
      const n = Math.floor(p.punchLen * SR), seg = new Float32Array(n); let ph = 0;
      for (let i = 0; i < n; i++) { const k = i / n; ph += 2 * Math.PI * p.punchF * pf * Math.pow(p.punchEnd / p.punchF, k) / SR; seg[i] = Math.tanh(Math.sin(ph) * p.drive) * Math.exp(-k * 4) * Math.min(1, i / 30); }
      add(b, 0, seg, p.punch * v, () => 1);
    }
    { const seg = lp1(lp1(hp1(noiseSeg(p.bodyLen), p.bodyLo), p.bodyHi), p.bodyHi); add(b, 0, seg, p.body * v * 2.2, (t) => Math.exp(-t / (p.bodyLen / 4))); } // 槍身
    if (p.mech) { // 機械：金屬小「喀」
      const n = Math.floor(0.05 * SR), seg = new Float32Array(n);
      for (const [m, a] of [[1, 1], [2.756, 0.6], [5.404, 0.3]]) for (let i = 0; i < n; i++) seg[i] += a * Math.sin(2 * Math.PI * p.mechF * m * i / SR) * Math.exp(-i / SR / 0.012);
      add(b, p.mechAt, seg, p.mech, () => 1);
    }
    { const seg = lp1(hp1(noiseSeg(p.tailLen), 150), p.tailF); add(b, 0.01, seg, p.tail * 2.5, (t, k) => Math.min(1, t / 0.03) * Math.exp(-k * 5)); } // 回音
    return b;
  }
  const out = {};
  let pk = 0;
  for (const [id, p] of Object.entries(G)) { out[id] = [0, 1, 2].map(() => shot(p)); for (const b of out[id]) for (const x of b) pk = Math.max(pk, Math.abs(x)); }
  // 全部槍用同一個基準做輕微壓縮＋破音（跟試聽樣本一樣，槍之間的大小比例不變）
  const k = 1.8 / pk, d = Math.tanh(1.8);
  for (const id in out) out[id] = out[id].map((b) => b.map((x) => Math.tanh(x * k) / d));
  return out;
}
