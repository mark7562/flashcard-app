// 小地圖（雷達）：左上角的圓形，只看得到自己周圍一定範圍，會跟著自己轉向一起轉（前方永遠在上面）
// 自己、隊友一直看得到；敵人要被自己或隊友看到才會出現，看不到之後留一個淡淡的「最後看到的位置」
const PPM = 4; // 地圖預先畫成圖片：每公尺 4 像素

export function createRadar(canvas) {
  const ctx = canvas.getContext('2d');
  let mapImg = null, half = 0, sites = [], size = 0, dpr = 1;

  function setMap(map) {
    half = map.half || 50;
    sites = map.sites || [];
    const n = Math.ceil(half * 2 * PPM);
    const c = document.createElement('canvas');
    c.width = n; c.height = n;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(40, 52, 72, 0.55)'; // 場地範圍
    g.fillRect(0, 0, n, n);
    // 包點：淡淡的紅色區塊
    for (const s of sites) {
      if (s.x1 === undefined) continue;
      g.fillStyle = 'rgba(255, 77, 109, 0.22)';
      g.fillRect((s.x1 + half) * PPM, (s.z1 + half) * PPM, (s.x2 - s.x1) * PPM, (s.z2 - s.z1) * PPM);
    }
    // 箱子、牆：越高越亮（矮的平台、地板淡淡的）；先畫矮的，高的蓋在上面
    const boxes = [...(map.boxes || [])].sort((a, b) => a.max[1] - b.max[1]);
    for (const b of boxes) {
      const h = b.max[1] - b.min[1], top = b.max[1];
      let col;
      if (top >= 1.5 && h >= 1) col = 'rgba(214, 224, 240, 0.9)'; // 擋得住人的牆
      else if (top >= 0.6) col = 'rgba(150, 165, 190, 0.8)'; // 矮掩體
      else col = 'rgba(90, 105, 130, 0.55)'; // 台階、平台
      g.fillStyle = col;
      g.fillRect((b.min[0] + half) * PPM, (b.min[2] + half) * PPM, Math.max(1, (b.max[0] - b.min[0]) * PPM), Math.max(1, (b.max[2] - b.min[2]) * PPM));
    }
    mapImg = c;
  }

  function resize(css) {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    size = css;
    canvas.width = Math.round(css * dpr);
    canvas.height = Math.round(css * dpr);
    canvas.style.width = css + 'px';
    canvas.style.height = css + 'px';
  }

  // s = { me: {x,z,yaw,color}, range, mates: [{x,z,yaw,color}], enemies: [{x,z,a}], bomb: {x,z,planted}|null }
  function draw(s) {
    if (!mapImg || !size) return;
    const W = canvas.width, c = W / 2, R = c - 2 * dpr, k = R / s.range;
    const cos = Math.cos(s.me.yaw), sin = Math.sin(s.me.yaw);
    // 世界座標 → 小地圖上的位置（以自己為中心、前方朝上）
    const toLocal = (x, z) => { const dx = x - s.me.x, dz = z - s.me.z; return [(dx * cos - dz * sin) * k, (dx * sin + dz * cos) * k]; };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, W);
    ctx.save();
    ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.closePath();
    ctx.fillStyle = 'rgba(7, 10, 24, 0.72)'; ctx.fill();
    ctx.clip();
    // 地圖
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(s.me.yaw);
    ctx.scale(k / PPM, k / PPM);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(mapImg, -(s.me.x + half) * PPM, -(s.me.z + half) * PPM);
    ctx.restore();
    // 包點字母
    ctx.font = `800 ${Math.round(13 * dpr)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const st of sites) {
      if (!st.c) continue;
      const [px, py] = toLocal(st.c[0], st.c[1]);
      ctx.fillStyle = 'rgba(255, 120, 140, 0.9)';
      ctx.fillText(st.id, c + px, c + py);
    }
    // 視野範圍（淡淡的扇形）
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, R, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); ctx.closePath(); ctx.fill();
    const edge = (px, py) => { const d = Math.hypot(px, py), m = R - 6 * dpr; return d > m ? [px / d * m, py / d * m, true] : [px, py, false]; };
    // 炸彈（只有進攻方會傳進來）
    if (s.bomb) {
      const [px, py] = edge(...toLocal(s.bomb.x, s.bomb.z));
      ctx.font = `${Math.round(13 * dpr)}px system-ui, sans-serif`;
      ctx.globalAlpha = s.bomb.planted ? 0.6 + 0.4 * Math.abs(Math.sin(performance.now() / 250)) : 1;
      ctx.fillText('💣', c + px, c + py);
      ctx.globalAlpha = 1;
    }
    // 敵人：被看到的實心紅點；最後看到的位置是空心圈，慢慢淡掉
    for (const e of s.enemies) {
      const [px, py] = toLocal(e.x, e.z);
      if (Math.hypot(px, py) > R) continue;
      ctx.globalAlpha = e.a;
      ctx.beginPath(); ctx.arc(c + px, c + py, 4.2 * dpr, 0, Math.PI * 2);
      if (e.a >= 1) { ctx.fillStyle = '#ff4d6d'; ctx.fill(); ctx.lineWidth = 1.2 * dpr; ctx.strokeStyle = '#2a0610'; ctx.stroke(); }
      else { ctx.lineWidth = 1.6 * dpr; ctx.strokeStyle = '#ff4d6d'; ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    // 隊友：隊伍色的點＋面向的短線；在範圍外就貼在邊上
    for (const m of s.mates) {
      const [px, py, out] = edge(...toLocal(m.x, m.z));
      const x = c + px, y = c + py, a = m.yaw - s.me.yaw;
      ctx.globalAlpha = out ? 0.6 : 1;
      if (!out) {
        ctx.strokeStyle = m.color; ctx.lineWidth = 1.6 * dpr;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.sin(a) * 8 * dpr, y - Math.cos(a) * 8 * dpr); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(x, y, 3.8 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = m.color; ctx.fill(); ctx.lineWidth = 1 * dpr; ctx.strokeStyle = '#000'; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // 自己：中間一個往上的箭頭
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(c, c - 7 * dpr); ctx.lineTo(c + 5 * dpr, c + 5 * dpr); ctx.lineTo(c, c + 2 * dpr); ctx.lineTo(c - 5 * dpr, c + 5 * dpr); ctx.closePath(); ctx.fill();
    // 外框
    ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2);
    ctx.lineWidth = 1.5 * dpr; ctx.strokeStyle = 'rgba(0, 229, 255, 0.55)'; ctx.stroke();
  }

  return { setMap, resize, draw };
}
