// 俯視圖：牆／掩體（依高度上色）、包點、入口、進攻方下包前的死亡點
const MAP = require(__dirname + '/../../public/map.js');
const fs = require('fs');
const [MAPN, dpFile, outFile] = process.argv.slice(2, 5);
const m = MAP.get(MAPN), dp = JSON.parse(fs.readFileSync(dpFile, 'utf8'));
let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
for (const z of m.floor.zones) { x0 = Math.min(x0, z.x1); x1 = Math.max(x1, z.x2); z0 = Math.min(z0, z.z1); z1 = Math.max(z1, z.z2); }
const K = 9, W = (x1 - x0) * K, H = (z1 - z0) * K, X = (x) => ((x - x0) * K).toFixed(1), Z = (z) => ((z - z0) * K).toFixed(1);
let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + 40}" font-family="sans-serif"><rect width="100%" height="100%" fill="#111"/>`;
// 熱點：每 3 公尺一格數死亡
const cell = 3, grid = new Map();
for (const [x, z] of dp.atk) { const k = Math.floor(x / cell) + ',' + Math.floor(z / cell); grid.set(k, (grid.get(k) || 0) + 1); }
const mx = Math.max(...grid.values());
for (const [k, n] of grid) { const [gx, gz] = k.split(',').map(Number); s += `<rect x="${X(gx * cell)}" y="${Z(gz * cell)}" width="${cell * K}" height="${cell * K}" fill="rgb(255,40,40)" opacity="${(0.15 + 0.85 * n / mx).toFixed(2)}"/>`; }
for (const b of m.boxes) {
  const [bx0, by0, bz0] = b.min || [b.x1, b.y1, b.z1], [bx1, by1, bz1] = b.max || [b.x2, b.y2, b.z2];
  if (by0 > 3.5) continue; // 屋頂不畫
  const h = by1 - Math.max(0, by0), col = h >= 3 ? '#8a8fa0' : h >= 1.8 ? '#4fa3ff' : '#ffd166';
  s += `<rect x="${X(bx0)}" y="${Z(bz0)}" width="${((bx1 - bx0) * K).toFixed(1)}" height="${((bz1 - bz0) * K).toFixed(1)}" fill="${col}" opacity="0.85"/>`;
}
for (const st of m.sites) s += `<rect x="${X(st.x1)}" y="${Z(st.z1)}" width="${(st.x2 - st.x1) * K}" height="${(st.z2 - st.z1) * K}" fill="none" stroke="#ffbe0b" stroke-width="3" stroke-dasharray="8 5"/><text x="${X(st.c[0])}" y="${Z(st.c[1])}" fill="#ffbe0b" font-size="40" text-anchor="middle" dominant-baseline="middle">${st.id}</text>`;
for (const [id, es] of Object.entries(m.entries)) for (const e of es) s += `<circle cx="${X(e[0])}" cy="${Z(e[1])}" r="7" fill="none" stroke="#00e5ff" stroke-width="3"/>`;
// 格線（每 10 公尺）＋座標
for (let x = Math.ceil(x0 / 10) * 10; x <= x1; x += 10) s += `<line x1="${X(x)}" y1="0" x2="${X(x)}" y2="${H}" stroke="#fff" stroke-opacity="0.07"/><text x="${X(x)}" y="${H + 14}" fill="#888" font-size="11" text-anchor="middle">${x}</text>`;
for (let z = Math.ceil(z0 / 10) * 10; z <= z1; z += 10) s += `<line x1="0" y1="${Z(z)}" x2="${W}" y2="${Z(z)}" stroke="#fff" stroke-opacity="0.07"/><text x="2" y="${Z(z)}" fill="#888" font-size="11">${z}</text>`;
const EX = JSON.parse(process.argv[5] || '[]');
for (const [n, x0b, z0b, x1b, z1b] of EX) s += `<rect x="${X(x0b)}" y="${Z(z0b)}" width="${((x1b - x0b) * K).toFixed(1)}" height="${((z1b - z0b) * K).toFixed(1)}" fill="#ff3df5" stroke="#fff" stroke-width="2"/><text x="${X(x1b) * 1 + 6}" y="${Z(z0b)}" fill="#fff" font-size="22" font-weight="bold" stroke="#000" stroke-width="4" paint-order="stroke">${n}</text>`;
s += `<text x="8" y="${H + 34}" fill="#ccc" font-size="15">紅：進攻方下包前死亡（${dp.atk.length}）　灰：高牆　藍：高掩體 1.8–3m　黃：矮掩體　青圈：入口　北＝上（防守方）　粉紅：建議新增</text></svg>`;
fs.writeFileSync(outFile, s);
