/* ===== 牌の絵 ===== */
const TILE = (() => {
  const cache = {};
  const B = '#1f4fa8', G = '#13804d', R = '#cf2236';
  const KAN = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const pin = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="#fbf7ea"/><circle cx="${x}" cy="${y}" r="${r * 0.32}" fill="${c}"/>`;
  const stick = (x, y, h, c) => `<rect x="${x - 3.6}" y="${y - h / 2}" width="7.2" height="${h}" rx="3.4" fill="${c}"/><rect x="${x - 3.6}" y="${y - 0.9}" width="7.2" height="1.8" fill="#fbf7ea" opacity=".75"/><rect x="${x - 1}" y="${y - h / 2 + 2}" width="2" height="${h - 4}" fill="#fbf7ea" opacity=".35"/>`;
  const PIN = {
    1: [[30, 40, 17, R]],
    2: [[30, 22, 10, G], [30, 58, 10, B]],
    3: [[15, 17, 8.5, B], [30, 40, 8.5, R], [45, 63, 8.5, G]],
    4: [[18, 24, 9, B], [42, 24, 9, G], [18, 56, 9, G], [42, 56, 9, B]],
    5: [[17, 20, 8, B], [43, 20, 8, G], [30, 40, 8, R], [17, 60, 8, G], [43, 60, 8, B]],
    6: [[19, 16, 7.6, G], [41, 16, 7.6, G], [19, 42, 7.6, R], [41, 42, 7.6, R], [19, 64, 7.6, R], [41, 64, 7.6, R]],
    7: [[14, 13, 6.6, G], [30, 21, 6.6, G], [46, 29, 6.6, G], [19, 47, 7, R], [41, 47, 7, R], [19, 66, 7, R], [41, 66, 7, R]],
    8: [[19, 13, 7, B], [41, 13, 7, B], [19, 31, 7, B], [41, 31, 7, B], [19, 49, 7, B], [41, 49, 7, B], [19, 67, 7, B], [41, 67, 7, B]],
    9: [[15, 16, 7, B], [30, 16, 7, B], [45, 16, 7, B], [15, 40, 7, R], [30, 40, 7, R], [45, 40, 7, R], [15, 64, 7, G], [30, 64, 7, G], [45, 64, 7, G]],
  };
  const SOU = {
    2: [[30, 22, 26, G], [30, 58, 26, G]],
    3: [[30, 22, 26, G], [18, 58, 26, G], [42, 58, 26, G]],
    4: [[19, 22, 26, G], [41, 22, 26, G], [19, 58, 26, G], [41, 58, 26, G]],
    5: [[16, 22, 26, G], [44, 22, 26, G], [30, 40, 26, R], [16, 58, 26, G], [44, 58, 26, G]],
    6: [[14, 22, 26, G], [30, 22, 26, G], [46, 22, 26, G], [14, 58, 26, G], [30, 58, 26, G], [46, 58, 26, G]],
    7: [[30, 13, 18, R], [14, 40, 18, G], [30, 40, 18, G], [46, 40, 18, G], [14, 64, 18, G], [30, 64, 18, G], [46, 64, 18, G]],
    8: [[12, 22, 26, G], [24, 22, 26, G], [36, 22, 26, G], [48, 22, 26, G], [12, 58, 26, G], [24, 58, 26, G], [36, 58, 26, G], [48, 58, 26, G]],
    9: [[14, 15, 20, G], [30, 15, 20, R], [46, 15, 20, G], [14, 40, 20, G], [30, 40, 20, R], [46, 40, 20, G], [14, 65, 20, G], [30, 65, 20, R], [46, 65, 20, G]],
  };
  const BIRD = `<path d="M18 66 Q8 46 20 34 Q14 52 26 60Z" fill="${G}"/><path d="M42 66 Q54 46 40 34 Q48 52 34 60Z" fill="${B}"/><ellipse cx="30" cy="50" rx="11" ry="15" fill="${G}"/><ellipse cx="30" cy="54" rx="6" ry="9" fill="#fbf7ea" opacity=".5"/><circle cx="30" cy="27" r="8" fill="${R}"/><circle cx="32" cy="25" r="1.8" fill="#fbf7ea"/><path d="M37 27 L45 29 L37 31Z" fill="#e9a21b"/><path d="M26 64 L22 74 M34 64 L38 74" stroke="${R}" stroke-width="2.5" stroke-linecap="round"/>`;
  const FONT = `font-family="'Shippori Mincho B1','Hiragino Mincho ProN','Yu Mincho',serif" font-weight="800"`;

  function glyph(k, red) {
    if (k < 9) {
      const n = k % 9;
      return `<text x="30" y="35" font-size="27" text-anchor="middle" ${FONT} fill="${red ? R : '#1b1b2a'}">${KAN[n]}</text><text x="30" y="70" font-size="27" text-anchor="middle" ${FONT} fill="${R}">萬</text>`;
    }
    if (k < 18) {
      const n = k % 9 + 1;
      let arr = PIN[n];
      if (red) arr = arr.map(a => [a[0], a[1], a[2], R]);
      return arr.map(a => pin(...a)).join('');
    }
    if (k < 27) {
      const n = k % 9 + 1;
      if (n === 1) return BIRD;
      let arr = SOU[n];
      if (red) arr = arr.map(a => [a[0], a[1], a[2], R]);
      return arr.map(a => stick(...a)).join('');
    }
    if (k === 31) return `<rect x="13" y="15" width="34" height="50" rx="5" fill="none" stroke="#2a6fd0" stroke-width="3.5"/><rect x="18" y="20" width="24" height="40" rx="3" fill="none" stroke="#2a6fd0" stroke-width="1.5"/>`;
    const ch = ['東', '南', '西', '北', '', '發', '中'][k - 27];
    const col = k === 32 ? G : k === 33 ? R : '#1b1b2a';
    return `<text x="30" y="55" font-size="40" text-anchor="middle" ${FONT} fill="${col}">${ch}</text>`;
  }
  function svg(k, red) {
    const key = k + (red ? 'r' : '');
    if (!cache[key]) cache[key] = `<svg viewBox="0 0 60 80" aria-hidden="true">${glyph(k, red)}</svg>`;
    return cache[key];
  }
  // cls: 追加クラス, attrs: data属性など
  function html(t, cls = '', attrs = '') {
    const name = MJ.kindName(t.k) + (t.red ? '（赤）' : '');
    return `<span class="tile ${cls}" ${attrs} title="${name}" role="img" aria-label="${name}">${svg(t.k, t.red)}</span>`;
  }
  function kindHtml(k, cls = '') { return html({ k, red: false }, cls); }
  function back(cls = '') { return `<span class="tile back ${cls}"></span>`; }
  return { html, kindHtml, back, svg };
})();
