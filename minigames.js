/* ---------- ミニゲーム ---------- */
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const MINIS = [
  { id: 'add', series: '適性検査', name: '1.1 加算', time: 60, rate: 3, how: '上の2つの数字を足して、答えの下一桁を下の枠に打ちます。次の段は、その答え同士を足していきます。1マス正解で1点、1問解き切るとボーナス2点。' },
  { id: 'rule', series: '適性検査', name: '1.2 法則', time: 90, rate: 15, how: '上の段に何かの計算をすると下の段になります（×、÷、＋、−、それらの組み合わせ）。法則を見抜いて「？」に入る数を答えます。' },
  { id: 'seq', series: '適性検査', name: '1.3 数列', time: 90, rate: 15, how: '並んだ数の規則を見つけて、次に来る数を答えます。' },
  { id: 'same', series: '適性検査', name: '1.4 照合', time: 45, rate: 4, how: '左右の文字列が「同じ」か「ちがう」かをすばやく判定します。まちがえると1点減ります。キーボードなら ← と →。' },
  { id: 'goroku', series: '淫夢語録', name: '2.1 淫夢語録', time: 90, rate: 10, how: '四人の会話が流れてきます。語録が入っている吹き出しだけをクリック！　語録のない吹き出しをクリックすると1点減ります。ひっかけに注意。' },
  { id: 'g_ana', series: '淫夢語録', name: '2.2 語録穴埋め', time: 60, rate: 12, how: '語録の一部が「＿＿」になっています。入る言葉を4つから選びます。' },
  { id: 'g_karuta', series: '淫夢語録', name: '2.3 語録カルタ', time: 60, rate: 10, how: '会話の【？】に入る語録の札を、8枚の中からすばやく取ります。お手つきは1点減ります。' },
  { id: 'g_narabe', series: '淫夢語録', name: '2.4 語録並べ替え', time: 90, rate: 15, how: 'バラバラになった語録のかけらを、正しい順にタップして組み立てます。まちがえると最初からやり直し。' },
  { id: 'g_mogura', series: '淫夢語録', name: '2.5 語録モグラ叩き', time: 45, rate: 8, how: '穴から次々に言葉が出てきます。語録だけを叩こう！　語録でない言葉を叩くと1点減ります。' },
  { id: 'nani', series: '麻雀ドリル', name: '3.1 何切る', time: 90, rate: 25, how: '14枚の手牌から、いちばん手が進む牌（向聴数が最小、その中で受け入れ枚数が最多）を切ってください。' },
  { id: 'machi', series: '麻雀ドリル', name: '3.2 待ち当て', time: 120, rate: 35, how: 'テンパイしている13枚の待ちを、すべて選んで「決定」。ひとつでも過不足があると不正解です。' },
  { id: 'hyaku', series: '脳トレ', name: '4.1 100ます計算', time: 300, rate: 2, how: 'たし算・ひき算・かけ算から選んで、10×10のますを左上から順に埋めます。答えを打つと自動で次のますへ。全部埋めると、残り時間に応じてボーナス点。' },
  { id: 'flash', series: '脳トレ', name: '4.2 フラッシュ暗算', time: 150, rate: 4, how: '数字が次々に表示されます。全部の合計を答えます。正解するたびに、数字の数・けた数・速さが上がり、得点も増えます（まちがえると1段階下がります）。' },
];

let MG = null; // 実行中のミニゲーム
let miniFrom = 'map';
function keypad() {
  return `<div class="kpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, 'OK'].map(k => `<button class="btn kp ${k === 'OK' ? 'main' : ''}" data-key="${k}">${k}</button>`).join('')}</div>`;
}
/* テンキー入力の共通部品：数字・⌫・OK を受けて入力中の文字列を管理する。
   max=最大けた数、onChange=再描画、onOk(数値)=確定、autoLen()=この長さで自動確定（省略可） */
function numPad({ max = 5, onChange, onOk, autoLen }) {
  const p = {
    buf: '',
    clear() { p.buf = ''; },
    key(k) {
      if (typeof k === 'number') {
        if (p.buf.length >= max) return true;
        p.buf += k;
        if (autoLen && p.buf.length >= autoLen()) onOk(+p.buf); else onChange();
        return true;
      }
      if (k === '⌫') { p.buf = p.buf.slice(0, -1); onChange(); return true; }
      if (k === 'OK') { if (p.buf) onOk(+p.buf); return true; }
      return false;
    },
  };
  return p;
}
/* ミニゲームを抜けたときの戻り先（表＝脳トレ、ゲーム＝ミニゲーム一覧） */
const miniHome = () => (MODE === 'skin' ? renderSkin('brain') : miniMenu());
/* 一覧つきモーダル：selector に合うボタンを押すと、その要素から作った値で閉じる */
function modalPick(html, buttons, selector, valueOf) {
  return new Promise(res => {
    modal(html, buttons).then(res);
    $('#modal-box').querySelectorAll(selector).forEach(b => b.addEventListener('click', () => {
      $('#modal').classList.remove('on');
      res(valueOf(b));
    }));
  });
}
function miniTiles(ts, attrs = () => '', cls = () => '') {
  return ts.map((t, i) => TILE.html(t, cls(t, i), attrs(t, i))).join('');
}

async function miniMenu() {
  if (!G.save) { await modal('<h3>ミニゲーム</h3><p>先に「はじめから」でゲームを始めてね。</p>'); return; }
  const best = G.save.best || {};
  const groups = [...new Set(MINIS.map(m => m.series))];
  const html = `<h3>ミニゲーム</h3><p>遊んでポイントをためよう。いまのポイント：<b class="ptv">${G.points.toLocaleString()}pt</b><br><small>ポイントは対局前に「ツモ運アップ」「好配牌」に使えます。</small></p>
    ${groups.map(gname => `<h4 class="mg-h">${gname}シリーズ</h4><div class="mg-list">${MINIS.filter(m => m.series === gname).map(m => `<button class="mg-item" data-mg="${m.id}"><b>${m.name}</b><small>${m.time}秒・1点＝${m.rate}pt・ベスト ${best[m.id] ?? '—'}</small></button>`).join('')}${gname === '適性検査' ? `<button class="mg-item" data-mg="spi"><b>1.5 言語・非言語</b><small>言語8分野・非言語18分野／正誤で難易度が変わる・難しいほど高得点・解説つき</small></button>` : ''}</div>`).join('')}`;
  const chosen = await modalPick(html, [{ t: '閉じる', v: null, main: true }], '.mg-item', b => b.dataset.mg);
  if (chosen === 'spi') { spiMenu(); return; }
  if (chosen) await playMini(chosen);
  else if ($('#scr-mini').classList.contains('on')) { if (miniFrom === 'title') renderTitle(); else renderMap(); }
}

async function playMini(id) {
  const m = MINIS.find(x => x.id === id);
  let extra = '';
  if (id.startsWith('g')) extra = `<p>今回の語録（${GOROKU.length}種）</p><ul class="gl">${GOROKU.map(g => `<li><b>${esc(g.w)}</b><small>${esc(g.note)}</small></li>`).join('')}</ul>`;
  const go = await modal(`<h3>${esc(m.name)}</h3><p>${esc(m.how)}</p>${extra}<p><small>制限時間 ${m.time}秒。スコア1点につき ${m.rate}pt。</small></p>`, [{ t: 'やめる', v: false }, { t: 'スタート', v: true, main: true }]);
  if (!go) { miniHome(); return; }
  show('scr-mini');
  $('#mg-title').textContent = m.name;
  const st = { score: 0, left: m.time, done: false };
  const body = $('#mg-body');
  body.innerHTML = '';
  const api = {
    body, st,
    add(n) { st.score += n; $('#mg-score').textContent = st.score; },
    flash(ok) { SND.se(ok ? 'ok' : 'ng'); body.classList.remove('good', 'bad'); void body.offsetWidth; body.classList.add(ok ? 'good' : 'bad'); },
  };
  $('#mg-score').textContent = 0;
  const game = GAMES[id](api);
  MG = { game, st };
  const tick = () => { $('#mg-time').textContent = st.left; $('#mg-bar').style.width = (st.left / m.time * 100) + '%'; };
  tick();
  await new Promise(res => {
    st.finish = res;
    st.iv = setInterval(() => { if (st.paused) return; st.left--; tick(); if (st.left <= 0) res(); }, 1000);
  });
  clearInterval(st.iv);
  st.done = true;
  game.stop && game.stop();
  MG = null;
  if (st.quit) { miniHome(); return; }
  const score = Math.max(0, st.score);
  const pts = score * m.rate;
  G.points += pts;
  // ベスト記録：ゲームを始めていればセーブに、表（脳トレ）だけなら設定に保存
  const BEST = G.save ? (G.save.best = G.save.best || {}) : (G.settings.best = G.settings.best || {});
  const newBest = !(BEST[id] >= score);
  if (newBest) BEST[id] = score;
  store();
  const again = await modal(`<h3>おつかれさま！</h3><p class="big">${score}点</p><p>ポイント <b>+${pts.toLocaleString()}pt</b>（合計 ${G.points.toLocaleString()}pt）${newBest && score ? '<br>ベスト更新！' : ''}</p>`,
    MODE === 'skin' ? [{ t: '脳トレへ', v: 'brain' }, { t: 'もう一回', v: 'again', main: true }] : [{ t: 'マップへ', v: 'map' }, { t: 'ミニゲーム一覧', v: 'menu' }, { t: 'もう一回', v: 'again', main: true }]);
  if (again === 'again') return playMini(id);
  if (MODE === 'skin') return renderSkin('brain');
  if (again === 'menu') return miniMenu();
  if (miniFrom === 'title') renderTitle(); else renderMap();
}

const GAMES = {
  /* 4.1 100ます計算 */
  hyaku(api) {
    const st = api.st;
    const OPS = { add: ['たし算', '＋', (r, c) => r + c], sub: ['ひき算', '−', (r, c) => r - c], mul: ['かけ算', '×', (r, c) => r * c] };
    let op = null, rows, cols, idx = 0, ng = false, done = false;
    const want = () => OPS[op][2](rows[Math.floor(idx / 10)], cols[idx % 10]);
    const pad = numPad({ max: 2, onChange: () => { ng = false; draw(); }, onOk: v => commit(v), autoLen: () => String(want()).length });
    st.paused = true;
    const choose = () => {
      api.body.innerHTML = `<p class="rv">計算の種類を選んでください（選ぶまで時間は止まっています）</p>
        <div class="hk-ops">${Object.entries(OPS).map(([k, v]) => `<button class="btn main" data-key="op:${k}">${v[0]}（${v[1]}）</button>`).join('')}</div>`;
    };
    const draw = () => {
      const r = Math.floor(idx / 10), c = idx % 10;
      let h = `<div class="hk"><span class="hk-op">${OPS[op][1]}</span>${cols.map((x, j) => `<span class="hk-h ${!done && j === c ? 'on' : ''}">${x}</span>`).join('')}`;
      for (let i = 0; i < 10; i++) {
        h += `<span class="hk-h ${!done && i === r ? 'on' : ''}">${rows[i]}</span>`;
        for (let j = 0; j < 10; j++) {
          const k = i * 10 + j;
          h += k < idx ? `<span class="hk-c ok">${OPS[op][2](rows[i], cols[j])}</span>` : k === idx && !done ? `<span class="hk-c cur ${ng ? 'ng' : ''}">${pad.buf}</span>` : '<span class="hk-c"></span>';
        }
      }
      api.body.innerHTML = h + `</div><p class="rv">${done ? '全部できました！' : `${rows[r]} ${OPS[op][1]} ${cols[c]} ＝ ${pad.buf || '？'}`}　${idx}/100</p>${done ? '' : keypad()}`;
    };
    const commit = v => {
      pad.clear();
      if (v === want()) {
        api.add(1); SND.se('tile'); idx++; ng = false;
        if (idx >= 100) { done = true; const bonus = Math.floor(st.left / 3); api.add(bonus); api.flash(true); draw(); $('#mg-body').insertAdjacentHTML('beforeend', `<p class="rv">残り${st.left}秒 → ボーナス +${bonus}点</p>`); setTimeout(() => st.finish && st.finish(), 1200); return; }
      } else { ng = true; api.flash(false); }
      draw();
    };
    choose();
    return {
      key(k) {
        if (typeof k === 'string' && k.startsWith('op:')) {
          op = k.slice(3);
          cols = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
          rows = op === 'sub' ? shuffle([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]) : shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
          st.paused = false; draw(); return;
        }
        if (!op || done) return;
        pad.key(k);
      },
    };
  },
  /* 4.2 フラッシュ暗算 */
  flash(api) {
    const st = api.st;
    // 段階：[口数, けた数, 1口の表示ms]
    const LV = [[3, 1, 1000], [4, 1, 900], [5, 1, 800], [5, 1, 600], [4, 2, 1000], [5, 2, 900], [6, 2, 800], [7, 2, 700], [8, 2, 600], [5, 3, 1000], [6, 3, 900], [8, 3, 800], [10, 3, 700]];
    let lv = 0, nums = [], phase = 'ready', timers = [], msg = '';
    const pad = numPad({ max: 6, onChange: () => draw(), onOk: v => judge(v) });
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const later = (f, ms) => timers.push(setTimeout(() => { if (!st.done) f(); }, ms));
    const info = () => `<p class="fl-lv">段階 ${lv + 1}　${LV[lv][0]}口・${LV[lv][1]}けた・${(LV[lv][2] / 1000).toFixed(1)}秒　<small>正解で +${lv + 1}点</small></p>`;
    const ready = () => {
      phase = 'ready'; pad.clear(); st.paused = true;
      api.body.innerHTML = `${info()}<div class="fl-box"><small>${msg || '準備ができたらスタート'}</small></div><button class="btn main big" data-key="go">スタート</button>`;
    };
    const run = () => {
      const [n, d, ms] = LV[lv];
      const lo = d === 1 ? 1 : 10 ** (d - 1), hi = 10 ** d - 1;
      nums = [];
      while (nums.length < n) { const x = lo + rnd(hi - lo + 1); if (x !== nums[nums.length - 1]) nums.push(x); }
      phase = 'show';
      api.body.innerHTML = `${info()}<div class="fl-box" id="fl-box"></div>`;
      const box = $('#fl-box');
      nums.forEach((x, i) => {
        later(() => { box.textContent = x; box.classList.add('on'); SND.se('select'); }, 500 + i * ms);
        later(() => { box.textContent = ''; box.classList.remove('on'); }, 500 + i * ms + ms * 0.7);
      });
      later(answer, 500 + n * ms);
    };
    const answer = () => { phase = 'ans'; st.paused = false; draw(); };
    const judge = v => {
      const sum = nums.reduce((a, b) => a + b, 0);
      const ok = v === sum;
      api.flash(ok);
      if (ok) { api.add(lv + 1); msg = `正解！ ${nums.join(' + ')} ＝ ${sum}`; lv = Math.min(LV.length - 1, lv + 1); }
      else { msg = `ざんねん。${nums.join(' + ')} ＝ ${sum}`; lv = Math.max(0, lv - 1); }
      ready();
    };
    const draw = () => { api.body.innerHTML = `${info()}<div class="fl-box ans">${pad.buf || '？'}</div><p class="rv">合計は？</p>${keypad()}`; };
    ready();
    return {
      stop: clear,
      key(k) {
        if ((k === 'go' || k === 'OK') && phase === 'ready') { run(); return; }
        if (phase === 'ans') pad.key(k);
      },
    };
  },
  /* 1.1 加算 */
  add(api) {
    let d, ans, idx, wrong;
    const next = () => {
      d = Array.from({ length: 6 }, () => rnd(10));
      const r1 = [0, 1, 2].map(i => (d[i * 2] + d[i * 2 + 1]) % 10);
      const r2 = [0, 1].map(i => (r1[i] + r1[i + 1]) % 10);
      ans = [...r1, ...r2, (r2[0] + r2[1]) % 10];
      idx = 0; wrong = false;
      draw();
    };
    const cell = i => `<span class="cell ${i < idx ? 'ok' : i === idx ? (wrong ? 'cur ng' : 'cur') : ''}">${i < idx ? ans[i] : ''}</span>`;
    const draw = () => {
      api.body.innerHTML = `<div class="kr top">${[0, 1, 2].map(i => `<span class="pair"><b>${d[i * 2]}</b><b>${d[i * 2 + 1]}</b></span>`).join('')}</div>
        <div class="kr">${[0, 1, 2].map(cell).join('')}</div><div class="kr">${[3, 4].map(cell).join('')}</div><div class="kr">${cell(5)}</div>${keypad()}`;
    };
    next();
    return {
      key(k) {
        if (typeof k !== 'number') return;
        if (k === ans[idx]) {
          api.add(1); idx++; wrong = false;
          if (idx >= 6) { api.add(2); api.flash(true); next(); } else draw();
        } else { wrong = true; api.flash(false); draw(); }
      },
    };
  },
  /* 1.2 法則 */
  rule(api) {
    let q, reveal = '';
    const pad = numPad({
      onChange: () => draw(),
      onOk: v => {
        const ok = v === q.b[q.hole];
        if (ok) api.add(1);
        api.flash(ok);
        reveal = `${ok ? '正解！' : `ざんねん、答えは ${q.b[q.hole]}`}　法則は「${q.lab}」`;
        next();
      },
    });
    const RULES = [
      () => { const k = 2 + rnd(4); return { f: a => a * k, lab: `×${k}`, gen: () => 2 + rnd(19) }; },
      () => { const k = 2 + rnd(4); return { f: a => a / k, lab: `÷${k}`, gen: () => k * (1 + rnd(15)) }; },
      () => { const k = 3 + rnd(28); return { f: a => a + k, lab: `＋${k}`, gen: () => 1 + rnd(60) }; },
      () => { const k = 2 + rnd(20); return { f: a => a - k, lab: `−${k}`, gen: () => k + 1 + rnd(60) }; },
      () => { const k = 2 + rnd(3), m = 1 + rnd(9); return { f: a => a * k + m, lab: `×${k}＋${m}`, gen: () => 1 + rnd(15) }; },
      () => { const k = 2 + rnd(3), m = 1 + rnd(9); return { f: a => a * k - m, lab: `×${k}−${m}`, gen: () => 2 + rnd(15) + Math.ceil(m / k) }; },
      () => { const k = 2 + rnd(4), m = 1 + rnd(12); return { f: a => a / k + m, lab: `÷${k}＋${m}`, gen: () => k * (1 + rnd(12)) }; },
    ];
    const next = () => {
      const r = pick(RULES)();
      const xs = new Set();
      while (xs.size < 3) xs.add(r.gen());
      const a = [...xs];
      q = { a, b: a.map(r.f), lab: r.lab, hole: rnd(3) };
      pad.clear();
      draw();
    };
    const draw = () => {
      api.body.innerHTML = `<div class="rgrid">${q.a.map(x => `<span>${x}</span>`).join('')}${q.b.map((x, i) => `<span class="${i === q.hole ? 'hole' : ''}">${i === q.hole ? (pad.buf || '？') : x}</span>`).join('')}</div>
        <p class="rv">${reveal}</p>${keypad()}`;
    };
    next();
    return {
      key(k) {
        pad.key(k);
      },
    };
  },
  /* 1.3 数列 */
  seq(api) {
    let q, reveal = '';
    const pad = numPad({
      onChange: () => draw(),
      onOk: v => {
        const ok = v === q.xs[5];
        if (ok) api.add(1);
        api.flash(ok);
        reveal = `${ok ? '正解！' : `ざんねん、答えは ${q.xs[5]}`}（${q.lab}）`;
        next();
      },
    });
    const TYPES = [
      () => { const s = 1 + rnd(20), d = 2 + rnd(11); return { xs: [0, 1, 2, 3, 4, 5].map(i => s + d * i), lab: `${d}ずつ増える` }; },
      () => { const s = 1 + rnd(5), r = 2 + rnd(2); return { xs: [0, 1, 2, 3, 4, 5].map(i => s * r ** i), lab: `${r}倍ずつ` }; },
      () => { const s = 1 + rnd(10), a = 1 + rnd(9), b = 1 + rnd(9); const xs = [s]; for (let i = 1; i < 6; i++) xs.push(xs[i - 1] + (i % 2 ? a : b)); return { xs, lab: `＋${a}と＋${b}を交互に` }; },
      () => { const s = 1 + rnd(10), d = 1 + rnd(3); const xs = [s]; for (let i = 1; i < 6; i++) xs.push(xs[i - 1] + d * i); return { xs, lab: `増え方が${d}ずつ大きくなる` }; },
      () => { const a = 1 + rnd(5), b = 1 + rnd(5); const xs = [a, b]; for (let i = 2; i < 6; i++) xs.push(xs[i - 1] + xs[i - 2]); return { xs, lab: '前の2つを足す' }; },
      () => { const s = 60 + rnd(60), d = 3 + rnd(9); return { xs: [0, 1, 2, 3, 4, 5].map(i => s - d * i), lab: `${d}ずつ減る` }; },
    ];
    const next = () => { q = pick(TYPES)(); pad.clear(); draw(); };
    const draw = () => {
      api.body.innerHTML = `<div class="sq">${q.xs.slice(0, 5).map(x => `<span>${x}</span>`).join('<i>→</i>')}<i>→</i><span class="hole">${pad.buf || '？'}</span></div><p class="rv">${reveal}</p>${keypad()}`;
    };
    next();
    return {
      key(k) {
        pad.key(k);
      },
    };
  },
  /* 1.4 照合 */
  same(api) {
    const CH = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789';
    const SIM = { 'シ': 'ツ', 'ツ': 'シ', 'ソ': 'ン', 'ク': 'ケ', 'ケ': 'ク', 'ア': 'マ', 'ウ': 'ワ', 'コ': 'ユ', 'チ': 'テ', 'テ': 'チ', 'ヌ': 'ス', 'ス': 'ヌ', '6': '8', '8': '6', '1': '7', '7': '1', '3': '8', '0': '9', '9': '0' };
    let q;
    const next = () => {
      const len = 6 + rnd(3);
      const s = Array.from({ length: len }, () => CH[rnd(CH.length)]);
      const same = Math.random() < 0.5;
      const t = s.slice();
      if (!same) { const i = rnd(len); t[i] = SIM[t[i]] || CH[(CH.indexOf(t[i]) + 1 + rnd(CH.length - 1)) % CH.length]; }
      q = { a: s.join(''), b: t.join(''), same: s.join('') === t.join('') };
      api.body.innerHTML = `<div class="cmp"><span>${esc(q.a)}</span><span>${esc(q.b)}</span></div><div class="row2"><button class="btn main" data-key="same">同じ</button><button class="btn" data-key="diff">ちがう</button></div>`;
    };
    next();
    return {
      key(k) {
        if (k !== 'same' && k !== 'diff') return;
        const ok = (k === 'same') === q.same;
        api.add(ok ? 1 : -1);
        api.flash(ok);
        next();
      },
    };
  },
  /* 2.1 淫夢語録 */
  goroku(api) {
    const pool = shuffle([...TALK_GOROKU.map(l => ({ s: l[0], t: l[1], g: true })), ...TALK_NORMAL.map(l => ({ s: l[0], t: l[1], g: false }))]);
    // 語録が3割くらいになるよう並べ替え
    const gs = pool.filter(x => x.g), ns = pool.filter(x => !x.g);
    const seq = [];
    while (gs.length || ns.length) {
      if (gs.length && (Math.random() < 0.34 || !ns.length)) seq.push(gs.pop()); else seq.push(ns.pop());
    }
    let i = 0, timer = null, interval = 1700;
    api.body.innerHTML = `<div class="feed" id="feed"></div><p class="rv">語録が入った吹き出しをタップ！</p>`;
    const feed = api.body.querySelector('#feed');
    const push = () => {
      if (api.st.done) return;
      if (i >= seq.length) { shuffle(seq); i = 0; }
      const l = seq[i++];
      const el = document.createElement('div');
      el.className = 'fl';
      const text = esc(l.t).replace(/\{(.+?)\}/g, '<span class="gw">$1</span>');
      el.innerHTML = `<span class="ff">${face(l.s, 'n')}</span><div><b>${CHARS[l.s].name}</b><p>${text}</p></div>`;
      el.addEventListener('click', () => {
        if (el.dataset.done) return;
        el.dataset.done = '1';
        if (l.g) { api.add(1); el.classList.add('hit'); api.flash(true); }
        else { api.add(-1); el.classList.add('miss'); api.flash(false); }
      });
      feed.appendChild(el);
      while (feed.children.length > 7) feed.removeChild(feed.firstChild);
      interval = Math.max(900, interval - 12);
      timer = setTimeout(push, interval);
    };
    push();
    return { key() {}, stop() { clearTimeout(timer); } };
  },
  /* 2.2 語録穴埋め */
  g_ana(api) {
    let q, reveal = '';
    const next = () => {
      const g = pick(GOROKU).w;
      const chars = [...g];
      const len = Math.min(chars.length - 1, 2 + rnd(3));
      const st = rnd(chars.length - len + 1);
      const ans = chars.slice(st, st + len).join('');
      const wrong = new Set();
      let guard = 0;
      while (wrong.size < 3 && guard++ < 200) {
        const o = [...pick(GOROKU).w];
        const l = Math.min(o.length, len);
        const s2 = rnd(o.length - l + 1);
        const w = o.slice(s2, s2 + l).join('');
        if (w !== ans && w.trim()) wrong.add(w);
      }
      ['ますね', 'ったぞ', 'なのか', 'たしか', 'ですか'].forEach(w => { if (wrong.size < 3 && w !== ans) wrong.add(w); });
      const ch = shuffle([ans, ...[...wrong].slice(0, 3)]);
      q = { g, shown: chars.slice(0, st).join('') + '＿'.repeat(len) + chars.slice(st + len).join(''), ans, ch };
      api.body.innerHTML = `<p class="gq">${esc(q.shown)}</p><div class="gch">${q.ch.map((c, i) => `<button class="btn" data-key="c${i}">${esc(c)}</button>`).join('')}</div><p class="rv">${reveal}</p>`;
    };
    next();
    return {
      key(k) {
        if (typeof k !== 'string' || k[0] !== 'c') return;
        const ok = q.ch[+k.slice(1)] === q.ans;
        api.add(ok ? 1 : 0); api.flash(ok);
        reveal = `${ok ? '正解！' : 'ざんねん。'}「${esc(q.g)}」`;
        next();
      },
    };
  },
  /* 2.3 語録カルタ */
  g_karuta(api) {
    let q, reveal = '';
    const next = () => {
      const line = pick(TALK_GOROKU);
      const m = line[1].match(/\{(.+?)\}/);
      const cards = shuffle(GOROKU.map(g => g.w));
      q = { ans: m[1], line, cards };
      const text = esc(line[1]).replace(/\{(.+?)\}/, '<span class="hole2">【？】</span>');
      api.body.innerHTML = `<div class="fl solo"><span class="ff">${face(line[0], 'n')}</span><div><b>${CHARS[line[0]].name}</b><p>${text}</p></div></div>
        <div class="cards">${cards.map((c, i) => `<button class="card" data-key="k${i}">${esc(c)}</button>`).join('')}</div><p class="rv">${reveal}</p>`;
    };
    next();
    return {
      key(k) {
        if (typeof k !== 'string' || k[0] !== 'k') return;
        const ok = q.cards[+k.slice(1)] === q.ans;
        api.add(ok ? 1 : -1); api.flash(ok);
        reveal = ok ? 'いただき！' : `お手つき！　正解は「${esc(q.ans)}」`;
        next();
      },
    };
  },
  /* 2.4 語録並べ替え */
  g_narabe(api) {
    let q, reveal = '';
    const split = w => {
      const ch = [...w];
      const n = Math.min(ch.length, ch.length >= 9 ? 5 : ch.length >= 6 ? 4 : 3);
      const cuts = new Set();
      while (cuts.size < n - 1) cuts.add(1 + rnd(ch.length - 1));
      const cs = [0, ...[...cuts].sort((a, b) => a - b), ch.length];
      const parts = [];
      for (let i = 0; i < cs.length - 1; i++) parts.push(ch.slice(cs[i], cs[i + 1]).join(''));
      return parts;
    };
    const next = () => {
      const w = pick(GOROKU).w;
      const parts = split(w);
      let order = shuffle(parts.map((_, i) => i));
      if (order.every((v, i) => v === i)) order = order.reverse();
      q = { w, parts, order, got: [] };
      draw();
    };
    const draw = () => {
      api.body.innerHTML = `<p class="gq">${esc(q.got.map(i => q.parts[i]).join('')) || '　'}<span class="caret">｜</span></p>
        <div class="gch">${q.order.map(i => `<button class="btn ${q.got.includes(i) ? 'used' : ''}" data-key="n${i}" ${q.got.includes(i) ? 'disabled' : ''}>${esc(q.parts[i])}</button>`).join('')}</div><p class="rv">${reveal}</p>`;
    };
    next();
    return {
      key(k) {
        if (typeof k !== 'string' || k[0] !== 'n') return;
        const i = +k.slice(1);
        const built = q.got.map(j => q.parts[j]).join('') + q.parts[i];
        if (q.w.startsWith(built)) {
          q.got.push(i);
          if (built === q.w) { api.add(1); api.flash(true); reveal = `完成！「${esc(q.w)}」`; next(); return; }
        } else { api.flash(false); q.got = []; reveal = 'ちがう！　最初からやり直し'; }
        draw();
      },
    };
  },
  /* 2.5 語録モグラ叩き */
  g_mogura(api) {
    const DECOY = ['やりますか', '多少はいい', 'いいね〜', 'ふぁ〜', 'そっか', 'そうだね', '疲れたね', '夜行こう', 'ありがとう', 'おはよう', 'まあまあ', 'ほんとに？', 'すごいね', 'がんばろう'];
    const holes = Array.from({ length: 9 }, () => null);
    let timer = null, gap = 900;
    api.body.innerHTML = `<div class="mole" id="mole">${holes.map((_, i) => `<button class="hole3" data-key="h${i}"><span></span></button>`).join('')}</div><p class="rv">語録だけ叩こう！</p>`;
    const el = i => api.body.querySelector(`[data-key="h${i}"]`);
    const set = (i, v) => {
      holes[i] = v;
      const b = el(i);
      if (!b) return;
      b.classList.toggle('up', !!v);
      b.classList.remove('hit', 'miss');
      b.querySelector('span').textContent = v ? v.text : '';
    };
    const spawn = () => {
      if (api.st.done) return;
      const free = holes.map((h, i) => h ? -1 : i).filter(i => i >= 0);
      if (free.length) {
        const i = pick(free);
        const g = Math.random() < 0.45;
        const v = { text: g ? pick(GOROKU).w : pick(DECOY), g, id: Math.random() };
        set(i, v);
        setTimeout(() => { if (holes[i] && holes[i].id === v.id) set(i, null); }, 1500);
      }
      gap = Math.max(450, gap - 8);
      timer = setTimeout(spawn, gap);
    };
    spawn();
    return {
      key(k) {
        if (typeof k !== 'string' || k[0] !== 'h') return;
        const i = +k.slice(1);
        const v = holes[i];
        if (!v) return;
        holes[i] = null;
        const b = el(i);
        b.classList.add(v.g ? 'hit' : 'miss');
        api.add(v.g ? 1 : -1); api.flash(v.g);
        setTimeout(() => { if (!holes[i]) set(i, null); }, 250);
      },
      stop() { clearTimeout(timer); },
    };
  },
  /* 3.1 何切る */
  nani(api) {
    let hand, best, reveal = '';
    const complete = (oneSuit) => {
      for (let tries = 0; tries < 200; tries++) {
        const c = new Array(34).fill(0);
        const base = oneSuit ? rnd(3) * 9 : -1;
        const kindOk = k => c[k] < 4;
        const melds = [];
        let ok = true;
        for (let m = 0; m < 4 && ok; m++) {
          let placed = false;
          for (let t = 0; t < 20 && !placed; t++) {
            const suit = base >= 0 ? base : rnd(3) * 9;
            if (Math.random() < 0.7) {
              const k = suit + rnd(7);
              if (kindOk(k) && kindOk(k + 1) && kindOk(k + 2)) { c[k]++; c[k + 1]++; c[k + 2]++; melds.push(k, k + 1, k + 2); placed = true; }
            } else {
              const k = (base < 0 && Math.random() < 0.3) ? 27 + rnd(7) : suit + rnd(9);
              if (c[k] <= 1) { c[k] += 3; melds.push(k, k, k); placed = true; }
            }
          }
          if (!placed) ok = false;
        }
        const pk = base >= 0 ? base + rnd(9) : rnd(34);
        if (!ok || c[pk] > 2) continue;
        c[pk] += 2;
        melds.push(pk, pk);
        return melds;
      }
      return null;
    };
    const next = () => {
      for (;;) {
        const ks = complete(Math.random() < 0.4);
        if (!ks) continue;
        // 2枚を入れ替えて1〜2向聴に
        for (let j = 0; j < 2; j++) ks[rnd(14)] = rnd(34);
        const c = MJ.counts(ks);
        if (c.some(v => v > 4)) continue;
        const s = MJ.shanten(c);
        if (s < 1 || s > 2) continue;
        hand = MJ.sortTiles(ks.map((k, i) => ({ k, id: i, red: false })));
        const vis = new Array(34).fill(0);
        const res = [...new Set(ks)].map(k => { c[k]--; const r = { k, s: MJ.shanten(c), u: MJ.ukeire(c, vis) }; c[k]++; return r; });
        const ms = Math.min(...res.map(r => r.s));
        const mu = Math.max(...res.filter(r => r.s === ms).map(r => r.u));
        best = { ks: res.filter(r => r.s === ms && r.u === mu).map(r => r.k), s: ms, u: mu };
        break;
      }
      draw();
    };
    const draw = () => {
      api.body.innerHTML = `<p>何を切る？</p><div class="dh">${miniTiles(hand, t => `data-key="t${t.k}" tabindex="0"`)}</div><p class="rv">${reveal}</p>`;
    };
    next();
    return {
      key(k) {
        if (typeof k !== 'string' || k[0] !== 't') return;
        const kind = +k.slice(1);
        const ok = best.ks.includes(kind);
        if (ok) api.add(1);
        api.flash(ok);
        reveal = `${ok ? '正解！' : 'ざんねん。'}最善は ${best.ks.map(MJ.kindName).join('・')}（${best.s}向聴・受け入れ${best.u}枚）`;
        next();
      },
    };
  },
  /* 3.2 待ち当て */
  machi(api) {
    let hand, waits, pal, sel, reveal = '';
    const next = () => {
      for (;;) {
        const oneSuit = Math.random() < 0.7;
        const base = rnd(3) * 9;
        const c = new Array(34).fill(0);
        const ks = [];
        let fail = false;
        for (let m = 0; m < 4 && !fail; m++) {
          let placed = false;
          for (let t = 0; t < 30 && !placed; t++) {
            const s = oneSuit ? base : rnd(3) * 9;
            if (Math.random() < 0.65) { const k = s + rnd(7); if (c[k] < 4 && c[k + 1] < 4 && c[k + 2] < 4) { c[k]++; c[k + 1]++; c[k + 2]++; ks.push(k, k + 1, k + 2); placed = true; } }
            else { const k = s + rnd(9); if (c[k] <= 1) { c[k] += 3; ks.push(k, k, k); placed = true; } }
          }
          if (!placed) fail = true;
        }
        const pk = (oneSuit ? base : rnd(3) * 9) + rnd(9);
        if (fail || c[pk] > 2) continue;
        ks.push(pk, pk);
        ks.splice(rnd(14), 1);
        const c13 = MJ.counts(ks);
        waits = MJ.waits(c13);
        if (!waits.length) continue;
        hand = MJ.sortTiles(ks.map((k, i) => ({ k, id: i, red: false })));
        const suits = new Set(ks.map(k => Math.floor(k / 9)));
        pal = [];
        for (const s of suits) for (let n = 0; n < 9; n++) pal.push(s * 9 + n);
        sel = new Set();
        break;
      }
      draw();
    };
    const draw = () => {
      api.body.innerHTML = `<p>待ちはどれ？（全部選んで決定）</p><div class="dh">${miniTiles(hand)}</div>
        <div class="pal">${pal.map(k => TILE.html({ k, red: false }, sel.has(k) ? 'on' : '', `data-key="p${k}" tabindex="0"`)).join('')}</div>
        <div class="row2"><button class="btn main" data-key="ok">決定</button></div><p class="rv">${reveal}</p>`;
    };
    next();
    return {
      key(k) {
        if (typeof k === 'string' && k[0] === 'p') { const kind = +k.slice(1); sel.has(kind) ? sel.delete(kind) : sel.add(kind); draw(); return; }
        if (k === 'ok') {
          const ok = sel.size === waits.length && waits.every(w => sel.has(w));
          if (ok) api.add(1);
          api.flash(ok);
          reveal = `${ok ? '正解！' : 'ざんねん。'}待ちは ${waits.map(MJ.kindName).join('・')}`;
          next();
        }
      },
    };
  },
};

function bindMini() {
  $('#scr-mini').addEventListener('click', e => {
    if (!MG) return;
    if (e.target.closest('#mg-quit')) { MG.st.quit = true; MG.st.finish(); return; }
    const b = e.target.closest('[data-key]');
    if (!b) return;
    const k = b.dataset.key;
    MG.game.key(/^\d$/.test(k) ? +k : k);
  });
  document.addEventListener('keydown', e => {
    if (!MG || !$('#scr-mini').classList.contains('on') || $('#modal').classList.contains('on')) return;
    let k = null;
    if (/^\d$/.test(e.key)) k = +e.key;
    else if (e.key === 'Backspace') k = '⌫';
    else if (e.key === 'Enter') k = MG.game === undefined ? null : 'OK';
    else if (e.key === 'ArrowLeft') k = 'same';
    else if (e.key === 'ArrowRight') k = 'diff';
    if (k === null) return;
    e.preventDefault();
    if (k === 'OK' && document.querySelector('#mg-body [data-key="ok"]')) k = 'ok';
    MG.game.key(k);
  });
}

/* ---------- ブースト（ポイント消費） ---------- */
const BOOSTS = {
  draw: [{ v: 0, t: 'なし', c: 0 }, { v: 0.1, t: 'ツモ運アップ 小（有効牌を引く確率+10%）', c: 150 }, { v: 0.2, t: 'ツモ運アップ 中（+20%）', c: 300 }, { v: 0.35, t: 'ツモ運アップ 大（+35%）', c: 500 }],
  deal: { t: '好配牌（毎局、配牌を3回引いて一番良いものを使う）', c: 200 },
};
function boostHtml() {
  return `<div class="boost"><p style="margin:0"><b>ポイントを使う</b>（所持 <span class="ptv">${G.points.toLocaleString()}pt</span>）</p>
    ${BOOSTS.draw.map((b, i) => `<label class="ck"><input type="radio" name="bd" value="${i}" ${i === 0 ? 'checked' : ''}>${b.t}${b.c ? `<span class="cost">${b.c}pt</span>` : ''}</label>`).join('')}
    <label class="ck"><input type="checkbox" id="b-deal">${BOOSTS.deal.t}<span class="cost">${BOOSTS.deal.c}pt</span></label>
    <p class="warn" id="b-warn"></p><small>ポイントは対局開始時に消費され、その対局のあいだ有効です。</small></div>`;
}
function readBoost() {
  const d = BOOSTS.draw[+($('input[name=bd]:checked') || { value: 0 }).value];
  const deal = $('#b-deal') && $('#b-deal').checked;
  const cost = d.c + (deal ? BOOSTS.deal.c : 0);
  if (cost > G.points) { $('#b-warn').textContent = 'ポイントが足りません。ミニゲームでためよう！'; return 'keep'; }
  return { draw: d.v, deal, cost };
}
