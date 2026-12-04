/* ===== キャラクター（オリジナルSVG立ち絵） ===== */
const CHARS = {
  P: { name: 'みつき', kana: '', age: 20, hair: '#6b4330', hair2: '#4a2c1f', eye: '#9a5a2e', style: 'bob', outfit: '#f6f1ff', trim: '#ff5c8a', acc: ['ribbon'],
    prof: 'あなた。大学二年生。ネット麻雀では負けなしだが、手で牌に触れるのは久しぶり。' },
  harumi: { name: '日美', kana: 'はるみ', age: 21, hair: '#f4c542', hair2: '#d39a1f', eye: '#e0662b', style: 'short', outfit: '#ff8a4c', trim: '#fff1c9', acc: ['sun'],
    prof: '21歳。元気でせっかち。字がとにかく汚い。略しすぎる文章で人を震え上がらせる天才。',
    q: { start: ['山田の力、見せてやる！', '先生、指揮して！　……ブルアカの話ね。', 'いいゾ〜これ。さっさと卓につけ！'], riichi: ['リーチ！ 地図より正確な待ちだよ！', 'リーチ！　遺書の代筆、あたしの字でしてあげようか？', 'リーチ！　ヘイロー、光ってきた！'], win: ['日美の勝ちっ！', 'やったぜ。', 'ご愁傷さま。点棒の葬式は家族葬でいい？'], hit: ['うっそ!?', 'ファッ!?', 'あたしの点棒、天に召されました……。'] } },
  narumi: { name: '晟美', kana: 'タイミー', age: 21, hair: '#ef7d3a', hair2: '#c45a1c', eye: '#2f8a5d', style: 'pony', outfit: '#2d3a74', trim: '#ffffff', acc: ['scrunchie'],
    prof: '21歳。思い込みが激しいムードメーカー。架空の紳士プロ「ジェントルマン古林」に心酔している。紳士を名乗るが、中身はアーマード・コアとエースコンバットとデュエマを愛する淫夢厨。',
    q: { start: ['ごきげんよう。', 'メインシステム、紳士モード起動。', '僚機へ。これより作戦空域に入る。', '夏じゃない、春の陽だった。……対局を始めよう。'], riichi: ['紳士のリーチでございます。', 'フォックス・ツー……いや、リーチ。', 'シールド・トリガーに警戒されたし。'], win: ['失礼、アガりです。', 'ミッション完了。報酬は点棒で。', 'スプラッシュ・ワン。……紳士的に撃墜。', 'おまえ、やりますねぇスギィ！　……失礼、わたしがアガった。'], hit: ['ブッチャリ……', '機体損傷……APが……', 'メーデー、メーデー……', 'ファッ!?'] } },
  chikako: { name: '慎子', kana: 'ちかこ', age: 20, hair: '#25213a', hair2: '#120f22', eye: '#6a5ad8', style: 'long', outfit: '#7fa6d6', trim: '#e8f0ff', acc: ['glasses'],
    prof: '20歳。物静かな眼鏡っ子。愛車のヴィッツ（2008年式）の話になると止まらない。',
    q: { start: ['シートベルト、締めてください。', 'ただの麻雀には興味ありません。……一度言ってみたかったんです。', '今日は前戯なしで、いきなり本番です。'], riichi: ['リーチ。燃費重視で。', 'リーチ。……ここからは奥まで攻めます。', 'リーチ。検索履歴は見ないでくださいね。'], win: ['コンパクトにまとめました。', '……すごく、大きいです。点数が。', '気持ちよかったです。アガりが。'], hit: ['エンスト……しました。', '……入っちゃいました。ロンが。', 'うしろから突かれるなんて……。車の話です。'] } },
  aiko: { name: '藍子', kana: 'あいこ', age: 20, hair: '#3d6fe0', hair2: '#2449a8', eye: '#27b7c7', style: 'twin', outfit: '#8fdcd2', trim: '#ffffff', acc: ['hood', 'phones', 'ahoge'],
    prof: '20歳。いつも眠そうなネットミーム好き。夢の中で十万局打ったと言い張る。',
    q: { start: ['ふぁ……おはよ。', 'キックオフ。……ねむい。', 'デュエマ・スタート。……じゃなかった、麻雀。'], riichi: ['リーチ。夢で見た待ち。', 'リーチ。オフサイドじゃないよ。', 'リーチ。シールド・トリガー、あるかもね。'], win: ['やりますねぇ。', 'ゴール。……ねむい。', 'ダイレクトアタック。勝ち。'], hit: ['ねむい……', 'レッドカード……。', 'シールド、全部割られた……。'] } },
  kanatarou: { name: '金太郎', kana: 'かなたろう', age: 20, hair: '#2b2230', hair2: '#17121c', eye: '#e2a21b', style: 'bob', outfit: '#e23b3b', trim: '#ffd86b', acc: ['kin', 'antenna'],
    prof: 'AIナビゲーター。見た目は20歳設定。昔話の金太郎の腹掛けがトレードマークで、次に切るべき牌をこっそり教えてくれる。' },
  hiino: { name: '樋乃', kana: 'ひいの', age: 20, hair: '#e9e4f7', hair2: '#b9b0d8', eye: '#d6304a', style: 'wavy', outfit: '#2a1f4f', trim: '#ffd86b', acc: ['moon'], lid: true,
    prof: '20歳。サークル「ルナティック」の頂点。こたつと手加減が好き。本気の彼女を見た者はいない。',
    q: { start: ['……ふふ。', '最近の子は、牌の持ち方から教えないといけないのかな。', 'スーパーリアル麻雀なら、ここで一枚脱ぐところ。……脱がないよ。'], riichi: ['リーチ。月が満ちた。', 'リーチ。赤いのは、三倍速いんだよ。', 'リーチ。……硬くなってきた？　手牌の話。'], win: ['ルナティック。', 'いい？　負けた理由を三つ言える人だけが、次に勝てるの。', 'ぶったね。……麻雀で、二度もぶった。'], hit: ['……片手だったから。', '若さゆえの過ち……認めたくないけど、放銃。', '……入れられちゃった。点棒の話だよ。'] } },
};

const CharArt = (() => {
  let uid = 0;
  const SK = '#ffe6d8', SKS = '#f4c7b2', LINE = '#3a2222';
  const backHair = {
    long: c => `<path d="M46 86 Q36 34 100 28 Q164 34 154 86 L164 236 L36 236Z" fill="${c.hair2}"/>`,
    wavy: c => `<path d="M46 86 Q34 30 100 26 Q166 30 154 86 Q172 140 160 186 Q174 214 156 238 L44 238 Q26 214 40 186 Q28 140 46 86Z" fill="${c.hair2}"/>`,
    bob: c => `<path d="M44 84 Q38 30 100 28 Q162 30 156 84 L160 168 Q130 178 100 172 Q70 178 40 168Z" fill="${c.hair2}"/>`,
    short: c => `<path d="M46 84 Q40 30 100 28 Q160 30 154 84 L154 140 Q100 156 46 140Z" fill="${c.hair2}"/>`,
    pony: c => `<path d="M46 84 Q40 30 100 28 Q160 30 154 84 L154 146 Q100 162 46 146Z" fill="${c.hair2}"/><path d="M138 48 Q196 36 186 118 Q182 172 158 206 Q170 140 146 92Z" fill="${c.hair2}"/>`,
    twin: c => `<path d="M46 84 Q40 30 100 28 Q160 30 154 84 L156 146 Q100 162 44 146Z" fill="${c.hair2}"/><path d="M52 66 Q4 96 14 196 Q20 226 38 214 Q26 150 60 96Z" fill="${c.hair2}"/><path d="M148 66 Q196 96 186 196 Q180 226 162 214 Q174 150 140 96Z" fill="${c.hair2}"/>`,
  };
  const eyes = (c, ex, gid) => {
    const out = [];
    for (const x of [78, 122]) {
      const y = 112;
      if (ex === 'h') {
        out.push(`<path d="M${x - 12} ${y + 2} Q${x} ${y - 12} ${x + 12} ${y + 2}" fill="none" stroke="${LINE}" stroke-width="3.6" stroke-linecap="round"/>`);
        continue;
      }
      const big = ex === 's' ? 1.08 : 1;
      out.push(`<ellipse cx="${x}" cy="${y}" rx="${12.5 * big}" ry="${14.5 * big}" fill="#fff"/>`);
      out.push(`<ellipse cx="${x}" cy="${y + 1.5}" rx="${10 * big}" ry="${12.5 * big}" fill="url(#${gid})"/>`);
      out.push(`<ellipse cx="${x}" cy="${y + 2}" rx="${ex === 's' ? 3 : 4.6}" ry="${ex === 's' ? 4 : 6.4}" fill="#1c1026"/>`);
      out.push(`<circle cx="${x - 4}" cy="${y - 5}" r="3.4" fill="#fff"/><circle cx="${x + 4.5}" cy="${y + 6}" r="1.6" fill="#fff"/>`);
      const lidDown = c.lid || ex === 'g';
      if (lidDown) out.push(`<path d="M${x - 14} ${y - 16} L${x + 14} ${y - 16} L${x + 14} ${y - 3} Q${x} ${y - 7} ${x - 14} ${y - 3}Z" fill="${SK}"/>`);
      const ly = lidDown ? y - 4 : y - 10;
      const outer = x < 100 ? -1 : 1;
      out.push(`<path d="M${x - 14} ${ly + 3} Q${x} ${ly - 8} ${x + 14} ${ly + 3}" fill="none" stroke="${LINE}" stroke-width="3.6" stroke-linecap="round"/>`);
      out.push(`<path d="M${x + outer * 13} ${ly + 2} l${outer * 5} -3" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/>`);
    }
    return out.join('');
  };
  const brows = (c, ex) => {
    const col = c.hair2;
    const set = {
      n: [[66, 92, 88, 90], [112, 90, 134, 92]],
      h: [[66, 90, 88, 88], [112, 88, 134, 90]],
      g: [[66, 94, 88, 92], [112, 92, 134, 94]],
      s: [[66, 86, 88, 84], [112, 84, 134, 86]],
      a: [[66, 88, 88, 95], [112, 95, 134, 88]],
      d: [[66, 93, 88, 87], [112, 87, 134, 93]],
    }[ex] || [[66, 92, 88, 90], [112, 90, 134, 92]];
    return set.map(([a, b, c2, d]) => `<path d="M${a} ${b} L${c2} ${d}" stroke="${col}" stroke-width="3.4" stroke-linecap="round"/>`).join('');
  };
  const mouth = ex => ({
    n: `<path d="M93 141 Q100 146 107 141" fill="none" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/>`,
    h: `<path d="M89 138 Q100 154 111 138Z" fill="#c43b52"/><path d="M93 146 Q100 151 107 146" fill="#ff8fa3"/>`,
    g: `<path d="M93 142 Q103 145 109 136" fill="none" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/>`,
    s: `<ellipse cx="100" cy="143" rx="5" ry="6.5" fill="#a8304a"/>`,
    a: `<path d="M92 145 Q100 138 108 145" fill="none" stroke="${LINE}" stroke-width="2.6" stroke-linecap="round"/>`,
    d: `<path d="M92 145 Q96 141 100 144 Q104 141 108 145" fill="none" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/>`,
  }[ex] || '');
  const acc = {
    kin: () => `<circle cx="100" cy="214" r="17" fill="#fff4d6" stroke="#ffd86b" stroke-width="3"/><text x="100" y="222" font-size="22" text-anchor="middle" font-weight="900" fill="#c41f2e" font-family="'Shippori Mincho B1',serif">金</text>`,
    antenna: () => `<path d="M128 44 Q140 18 150 12" stroke="#ffd86b" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="151" cy="11" r="6" fill="#7ff0d0" stroke="#fff" stroke-width="2"/>`,
    ribbon: c => `<path d="M138 52 L162 38 L160 66Z" fill="${c.trim}"/><path d="M138 52 L116 38 L118 64Z" fill="${c.trim}"/><circle cx="138" cy="52" r="6" fill="#e2386b"/>`,
    sun: () => `<g transform="translate(62 62)">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<rect x="-1.6" y="-13" width="3.2" height="6" rx="1.5" fill="#ff9a1f" transform="rotate(${a})"/>`).join('')}<circle r="7.5" fill="#ffd93f" stroke="#ff9a1f" stroke-width="2"/></g>`,
    scrunchie: () => `<ellipse cx="146" cy="52" rx="9" ry="7" fill="#ff5c8a"/>`,
    glasses: () => `<rect x="62" y="100" width="32" height="25" rx="9" fill="rgba(255,255,255,.12)" stroke="#3a3458" stroke-width="3"/><rect x="106" y="100" width="32" height="25" rx="9" fill="rgba(255,255,255,.12)" stroke="#3a3458" stroke-width="3"/><path d="M94 109 Q100 105 106 109" stroke="#3a3458" stroke-width="3" fill="none"/>`,
    phones: () => `<path d="M64 182 Q100 206 136 182" stroke="#2a2a3a" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="62" cy="180" rx="10" ry="12" fill="#ff5c8a"/><ellipse cx="138" cy="180" rx="10" ry="12" fill="#ff5c8a"/>`,
    ahoge: c => `<path d="M100 40 Q88 12 112 6 Q98 20 106 40Z" fill="${c.hair}"/>`,
    moon: () => `<circle cx="64" cy="58" r="13" fill="#ffd86b"/><circle cx="71" cy="53" r="11" fill="#e9e4f7"/><path d="M58 70 L56 88 M64 71 L64 92" stroke="#ffd86b" stroke-width="1.8"/><circle cx="56" cy="90" r="2.6" fill="#ffd86b"/><circle cx="64" cy="94" r="2.6" fill="#ffd86b"/>`,
  };
  const hood = c => `<path d="M34 128 Q24 36 100 22 Q176 36 166 128 L172 210 L28 210Z" fill="${shade(c.outfit, -18)}"/>`;
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.max(0, Math.min(255, v + amt));
    return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  const gentleman = () => `<rect x="70" y="-6" width="60" height="44" rx="4" fill="#17151f"/><rect x="70" y="28" width="60" height="7" fill="#c8243c"/><ellipse cx="100" cy="40" rx="46" ry="8" fill="#17151f"/>`;
  const mustache = `<path d="M100 132 Q90 123 81 131 Q76 137 82 139 Q88 132 100 136 Q112 132 118 139 Q124 137 119 131 Q110 123 100 132Z" fill="#2b1a12"/>`;

  function svg(id, ex = 'n', variant = '') {
    const c = CHARS[id];
    const gid = 'ig' + (uid++);
    const gent = variant === 'gentleman';
    const outfit = gent ? '#17151f' : c.outfit;
    const st = c.style;
    const bangs = st === 'short'
      ? `<path d="M48 100 Q42 34 104 32 Q160 36 152 98 Q146 76 134 66 L126 90 Q118 70 104 62 L96 88 Q86 70 74 70 L66 92 Q58 80 52 86Z" fill="${c.hair}"/>`
      : `<path d="M50 104 Q44 38 100 34 Q156 38 150 104 Q146 84 138 74 L132 96 Q126 76 116 66 L110 92 Q104 70 96 62 L90 90 Q82 70 72 70 L68 94 Q60 80 56 82Z" fill="${c.hair}"/>`;
    const sideLen = (st === 'short' || st === 'pony') ? 150 : 172;
    const sides = `<path d="M52 88 Q42 130 50 ${sideLen} Q60 ${sideLen - 10} 62 140 Q58 110 64 92Z" fill="${c.hair}"/><path d="M148 88 Q158 130 150 ${sideLen} Q140 ${sideLen - 10} 138 140 Q142 110 136 92Z" fill="${c.hair}"/>`;
    const body = `<path d="M26 240 Q30 192 76 180 L124 180 Q170 192 174 240Z" fill="${outfit}"/>`
      + (gent
        ? `<path d="M86 180 L100 214 L114 180Z" fill="#fff"/><path d="M88 186 L100 192 L88 198Z M112 186 L100 192 L112 198Z" fill="#c8243c"/>`
        : `<path d="M82 180 L100 204 L118 180Z" fill="${c.trim}"/>`)
      + (id === 'P' ? `<path d="M96 200 L100 206 L104 200 L100 226Z" fill="${c.trim}"/>` : '')
      + (id === 'hiino' ? `<path d="M40 226 Q100 214 160 226" stroke="${c.trim}" stroke-width="4" fill="none"/>` : '')
      + (id === 'harumi' ? `<circle cx="132" cy="214" r="9" fill="#ffd93f"/>` : '');
    const neck = `<rect x="88" y="150" width="24" height="34" fill="${SK}"/><path d="M88 160 Q100 170 112 160 L112 168 Q100 176 88 168Z" fill="${SKS}"/>`;
    const face = `<ellipse cx="53" cy="116" rx="6" ry="9" fill="${SK}"/><ellipse cx="147" cy="116" rx="6" ry="9" fill="${SK}"/><path d="M52 96 Q50 150 100 166 Q150 150 148 96 Q148 46 100 44 Q52 46 52 96Z" fill="${SK}"/>`;
    const blush = `<ellipse cx="72" cy="132" rx="9" ry="5" fill="#ff8aa0" opacity="${ex === 'h' || ex === 's' ? 0.55 : 0.32}"/><ellipse cx="128" cy="132" rx="9" ry="5" fill="#ff8aa0" opacity="${ex === 'h' || ex === 's' ? 0.55 : 0.32}"/>`;
    const nose = `<path d="M100 126 l-1.5 4" stroke="${SKS}" stroke-width="2" stroke-linecap="round"/>`;
    const ring = `<path d="M68 58 Q100 46 132 58" stroke="#fff" stroke-opacity=".35" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    const accs = c.acc.filter(a => a !== 'hood' && a !== 'phones' && a !== 'ahoge').map(a => acc[a](c)).join('');
    const sweat = ex === 'd' ? `<path d="M146 84 Q152 96 146 100 Q140 96 146 84Z" fill="#8ad4ff"/>` : '';
    const angry = ex === 'a' ? `<path d="M140 64 l8 -4 m-4 -4 l4 8 m6 -6 l-4 8" stroke="#e23b3b" stroke-width="2.4" stroke-linecap="round"/>` : '';
    return `<svg viewBox="0 0 200 240" class="chr" aria-label="${c.name}">
<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c.eye, -70)}"/><stop offset=".55" stop-color="${c.eye}"/><stop offset="1" stop-color="${shade(c.eye, 60)}"/></linearGradient></defs>
${c.acc.includes('hood') ? hood(c) : ''}${backHair[st](c)}${body}${neck}${c.acc.includes('phones') ? acc.phones(c) : ''}${face}${blush}${eyes(c, ex, gid)}${brows(c, ex)}${nose}${mouth(ex)}${gent ? mustache : ''}${sides}${bangs}${ring}${c.acc.includes('ahoge') ? acc.ahoge(c) : ''}${gent ? gentleman() : accs}${sweat}${angry}</svg>`;
  }
  // アニメ調の立ち絵（PORTRAITS）。無いときは従来のベクター絵
  const PMAP = { P: 'mitsuki' };
  const EXMAP = { h: 'h', s: 's', d: 's', a: 's' };
  const pic = (href, label, extra = '') => `<svg viewBox="0 0 200 240" class="chr pic" aria-label="${label}"><image href="${href}" x="-50" y="-10" width="300" height="300"/>${extra}</svg>`;
  function art(id, ex = 'n', variant = '') {
    // assets.js で登録された絵があれば最優先（差し替え・新キャラ用）
    const ac = typeof ASSETS !== 'undefined' ? ASSETS.chara : null;
    const a = ac && (ac[`${id}_${ex}`] || ac[id] || ac[`${id}_n`]);
    if (a && a.src) return pic(a.src, (CHARS[id] && CHARS[id].name) || a.name || id);
    if (!CHARS[id]) return '';
    const key = (PMAP[id] || id) + '_' + (EXMAP[ex] || 'n');
    if (typeof PORTRAITS === 'undefined' || !PORTRAITS[key] || (typeof G !== 'undefined' && G.settings && G.settings.art === 'vector')) return svg(id, ex, variant);
    const c = CHARS[id];
    // 512pxの絵を、顔がおおよそ (100,86) に来るよう配置（ベクター絵と同じ座標系）
    const must = variant === 'gentleman' ? `<g transform="translate(0,-14)">${mustache}</g>` : '';
    return pic(`data:image/webp;base64,${PORTRAITS[key]}`, c.name, must);
  }
  return { svg: art, vector: svg };
})();
