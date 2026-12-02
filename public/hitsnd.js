// 擊殺／打中音效：開遊戲時先合成好（像特戰英豪：每多殺一個音就升一階，第五殺「等、等、燈～」）
// 用 render(取樣率) 產生聲音資料，audio.js 再轉成 AudioBuffer 播放
export function render(SR) {
  const buf = (sec) => new Float32Array(Math.ceil(sec * SR));
  const rnd = () => Math.random() * 2 - 1;
  // 鈴聲：不和諧泛音，指數衰減
  function bell(b, t0, f, dur, vol, bright = 1) {
    const parts = [[1, 1, 1], [2.0, 0.45 * bright, 1.6], [3.01, 0.25 * bright, 2.4], [4.17, 0.12 * bright, 3.5], [0.5, 0.15, 0.8]];
    const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR);
    for (const [m, a, dk] of parts) for (const det of [-0.0025, 0.0025]) {
      const w = 2 * Math.PI * f * m * (1 + det) / SR;
      for (let i = 0; i < n && i0 + i < b.length; i++) {
        const t = i / SR;
        b[i0 + i] += vol * a * 0.5 * Math.min(1, t / 0.002) * Math.exp(-t * dk * 5 / dur) * Math.sin(w * i);
      }
    }
  }
  // 金屬：金屬棒的泛音比例
  function metal(b, t0, f, dur, vol) {
    const parts = [[1, 1, 1], [2.756, 0.7, 0.8], [5.404, 0.45, 0.9], [8.933, 0.25, 1.2]];
    const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR);
    for (const [m, a, dk] of parts) for (const det of [-0.003, 0.003]) {
      const w = 2 * Math.PI * f * m * (1 + det) / SR;
      for (let i = 0; i < n && i0 + i < b.length; i++) {
        const t = i / SR;
        b[i0 + i] += vol * a * 0.5 * Math.min(1, t / 0.001) * Math.exp(-t * dk * 5 / dur) * Math.sin(w * i);
      }
    }
  }
  // 打擊感：高通的短噪音
  function click(b, t0, vol, len = 0.012, hp = 0.85) {
    const i0 = Math.floor(t0 * SR), n = Math.floor(len * SR);
    let prev = 0, y = 0;
    for (let i = 0; i < n && i0 + i < b.length; i++) { const x = rnd(); y = hp * (y + x - prev); prev = x; b[i0 + i] += vol * y * Math.exp(-i / n * 4); }
  }
  function sine(b, t0, f, len, vol) {
    const i0 = Math.floor(t0 * SR), n = Math.floor(len * SR);
    for (let i = 0; i < n && i0 + i < b.length; i++) b[i0 + i] += vol * Math.sin(2 * Math.PI * f * i / SR) * Math.min(1, i / (SR / 1500)) * Math.exp(-i / n * 6);
  }
  function sweep(b, t0, f1, f2, len, vol) {
    const i0 = Math.floor(t0 * SR), n = Math.floor(len * SR); let ph = 0;
    for (let i = 0; i < n && i0 + i < b.length; i++) { const k = i / n; ph += 2 * Math.PI * f1 * Math.pow(f2 / f1, k) / SR; b[i0 + i] += vol * Math.sin(ph) * Math.min(1, i / (SR / 1100)) * Math.exp(-k * 5); }
  }
  // 帶通噪音
  function noiseBand(b, t0, len, vol, lo, hi) {
    const i0 = Math.floor(t0 * SR), n = Math.floor(len * SR);
    const al = Math.exp(-2 * Math.PI * hi / SR), ah = Math.exp(-2 * Math.PI * lo / SR);
    let lp = 0, lp2 = 0;
    for (let i = 0; i < n && i0 + i < b.length; i++) { const x = rnd(); lp = (1 - al) * x + al * lp; lp2 = (1 - ah) * lp + ah * lp2; b[i0 + i] += vol * (lp - lp2) * 3 * Math.exp(-i / n * 5); }
  }
  // 爆頭擊殺多一層「鏘」
  function tink(b, t0, vol) {
    click(b, t0, vol * 0.8, 0.006, 0.95);
    for (const [f, a, d] of [[2350, 1, 0.09], [3520, 0.6, 0.06], [4700, 0.35, 0.04]]) {
      const i0 = Math.floor(t0 * SR), n = Math.floor(0.25 * SR);
      for (let i = 0; i < n && i0 + i < b.length; i++) b[i0 + i] += vol * a * 0.4 * Math.exp(-i / SR / d) * Math.sin(2 * Math.PI * f * i / SR);
    }
  }
  function reverb(b, mix = 0.22) {
    const out = Float32Array.from(b);
    for (const [d, g] of [[0.031, 0.5], [0.047, 0.42], [0.071, 0.35], [0.113, 0.28], [0.167, 0.2]]) {
      const k = Math.floor(d * SR);
      for (let i = k; i < out.length; i++) out[i] += mix * g * (b[i - k] + 0.5 * out[i - k] * 0.6);
    }
    return out;
  }
  // 手機喇叭聽得到的音量（濾掉 1000Hz 以下）
  function loud(b) {
    const rc = 1 / (2 * Math.PI * 1000), a = rc / (rc + 1 / SR);
    let y = 0, px = 0, s = 0; const n = Math.min(b.length, Math.floor(0.3 * SR));
    for (let i = 0; i < n; i++) { y = a * (y + b[i] - px); px = b[i]; s += y * y; }
    return Math.sqrt(s / n);
  }
  const NOTE = [329.6, 392.0, 440.0, 523.3]; // E4 G4 A4 C5
  const MK = 0.35; // 輕金屬
  function kill(n) {
    const b = buf(n === 5 ? 2.2 : 1.2);
    if (n <= 4) {
      click(b, 0, 0.5);
      bell(b, 0, NOTE[n - 1], 0.55 + n * 0.05, 0.6, 1 + n * 0.1);
      bell(b, 0.004, NOTE[n - 1] * 1.5, 0.35, 0.18);
      metal(b, 0, NOTE[n - 1] * 2, 0.35 + n * 0.04, MK);
    } else {
      const f = 587.3, top = 784.0; // 等（D5）等（D5）燈（G5）
      click(b, 0, 0.5); bell(b, 0, f, 0.18, 0.55, 1.2); metal(b, 0, f * 2, 0.16, MK);
      click(b, 0.13, 0.5); bell(b, 0.13, f, 0.18, 0.55, 1.2); metal(b, 0.13, f * 2, 0.16, MK);
      click(b, 0.26, 0.7, 0.02);
      bell(b, 0.26, top, 1.3, 0.7, 1.4);
      bell(b, 0.265, top * 1.26, 1.1, 0.3);
      bell(b, 0.27, top * 1.5, 1.0, 0.3);
      bell(b, 0.26, top / 2, 1.2, 0.35);
      metal(b, 0.26, top * 2, 0.9, MK * 1.1);
    }
    return b;
  }
  const raw = [1, 2, 3, 4, 5].map(kill);
  const L = raw.map(loud);
  const GAIN = L.map((x, i) => (L[0] / x) * [1, 1.04, 1.08, 1.12, 1.2][i]); // 每一殺聽起來差不多大，越後面大一點點
  const kills = raw.map((b, i) => reverb(b.map((v) => v * GAIN[i])));
  const head = buf(0.5); tink(head, 0, 0.45);
  const headK = reverb(head.map((v) => v * GAIN[0]));
  // 打中沒死（不加殘響）：身體＝悶的「噗」，頭＝清脆短「叮」
  const body = buf(0.12); sweep(body, 0, 520, 200, 0.07, 0.5); noiseBand(body, 0, 0.05, 0.6, 800, 2500);
  const headHit = buf(0.12); sine(headHit, 0, 1760, 0.08, 0.45); sine(headHit, 0, 3520, 0.05, 0.15); noiseBand(headHit, 0, 0.012, 0.5, 3000, 8000);
  // 整體音量：第 4 殺的最大值 = 0.6
  let pk = 0; for (const v of kills[3]) pk = Math.max(pk, Math.abs(v));
  const k = 0.6 / (pk || 1);
  const sc = (b) => b.map((v) => v * k);
  return { kills: kills.map(sc), headK: sc(headK), body: sc(body), headHit: sc(headHit) };
}
