/* ---------- 表の顔：適性検査トレーニングアプリ ---------- */
let MODE = 'skin';
// 合言葉は正規化してハッシュで照合（ソースに文字列を残さない）
const UNLOCK = new Set(['lcdxvk', '128ot9x', '1br8ux5', 'mqhb2w', '1f3xd21', '1sfdu8j', 'yrkdcn', '1o65zjo', '1od6in', '56n374', 'z4a5ru', 'oe1u2e', 'p8vdyb', '1no0vlt', '1dm5m50']);
const normCode = s => s.normalize('NFKC').replace(/[\s・･　_\-]/g, '').toLowerCase();
const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
function setMode(m) {
  MODE = m;
  document.body.classList.toggle('skin', m === 'skin');
  document.title = m === 'skin' ? 'AZUL 適性検査トレーニング' : 'ルナティックリアル麻雀';
}
function goHome() { if (MODE === 'skin') renderSkin(); else renderTitle(); }

let skinView = 'home';
const AREA_DESC = { '言語': '語彙・文法・読解', '非言語': '計算・推論・資料の読み取り' };
function skinStats() {
  const cats = [];
  for (const area of Object.keys(SPI.CATS)) for (const k of Object.keys(SPI.CATS[area])) cats.push({ area, k, r: spiRate(k), n: SPISTAT[k] ? SPISTAT[k][1] : 0 });
  const sumOf = list => list.reduce((a, c) => { const s = SPISTAT[c.k] || [0, 0]; return [a[0] + s[0], a[1] + s[1]]; }, [0, 0]);
  const pct = t => t[1] ? Math.round(t[0] / t[1] * 100) : null;
  return { cats, all: sumOf(cats), pct, sumOf };
}
const ring = (v, label, cls = '') => `<div class="ring ${cls}"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9" class="bg"/>${v ? `<circle cx="18" cy="18" r="15.9" class="fg" stroke-dasharray="${v} 100"/>` : ''}</svg><b>${v === null ? '—' : v + '%'}</b>${label ? `<span>${label}</span>` : ''}</div>`;

function renderSkin(view) {
  if (view) skinView = view;
  setMode('skin');
  show('scr-skin');
  const { cats, all, pct, sumOf } = skinStats();
  const back = `<button class="sk-back" data-sk-go="home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>トップへ</button>`;
  const pts = `<span class="sk-pt">学習ポイント <b>${G.points.toLocaleString()}</b></span>`;
  let html = '';
  if (skinView === 'home') {
    const areaCard = area => {
      const list = cats.filter(c => c.area === area);
      return `<button class="sk-big" data-sk-go="area:${area}">${ring(pct(sumOf(list)), '', 'dark')}<div><b>${area}</b><span>${AREA_DESC[area]}・${list.length}分野</span></div><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg></button>`;
    };
    html = `
      <section class="sk-top">
        <div><h1>今日はどれを<br>トレーニングする？</h1><p>問題は毎回自動で作成。正解すると難しく、まちがえると易しくなります。</p></div>
        <div class="sk-sum">${ring(pct(all), '全体の正答率')}<p>${all[1]}問を解答</p>${pts}</div>
      </section>
      <section class="sk-bigs">
        ${areaCard('言語')}${areaCard('非言語')}
        <button class="sk-big other brain" data-sk-go="brain"><span class="sk-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a4 4 0 0 0-4 2.5A3.5 3.5 0 0 0 5 9a3.5 3.5 0 0 0 .6 6A3.5 3.5 0 0 0 9 20a3 3 0 0 0 3-1.5A3 3 0 0 0 15 20a3.5 3.5 0 0 0 3.4-5A3.5 3.5 0 0 0 19 9a3.5 3.5 0 0 0-3-3.5A4 4 0 0 0 12 3zM12 4v15" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg></span><div><b>脳トレ</b><span>100ます計算・フラッシュ暗算</span></div><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg></button>
        <button class="sk-big other" data-sk-go="other"><span class="sk-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h6v6H5zM13 5h6v6h-6zM5 13h6v6H5zM13 13h6v6h-6z" fill="currentColor"/></svg></span><div><b>その他</b><span>模擬テスト・苦手克服・学習記録・データ引き継ぎ</span></div><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg></button>
      </section>
      <section class="sk-foot">
        ${G.settings.unlocked ? '<button class="sk-btn mj" id="sk-mj">麻雀</button>' : ''}
        <form class="sk-code" id="sk-code" autocomplete="off">
          <label for="sk-code-in">ルナ・アズール？</label>
          <div><input id="sk-code-in" type="text" maxlength="24"><button class="sk-btn" type="submit">送信</button></div>
          <p id="sk-code-msg" aria-live="polite"></p>
        </form>
        <p class="sk-small">AZUL 適性検査トレーニング　ver ${APP_VERSION}</p>
      </section>`;
  } else if (skinView.startsWith('area:')) {
    const area = skinView.slice(5);
    const list = cats.filter(c => c.area === area);
    html = `${back}
      <section class="sk-head2"><div><h1>${area}</h1><p>${AREA_DESC[area]}　${list.length}分野</p></div>${ring(pct(sumOf(list)), '正答率')}</section>
      <button class="sk-mix" data-sk-opt="mix|${area}"><b>${area}ミックス</b><span>全分野からまんべんなく出題</span></button>
      <section class="sk-list">${list.map(c => `<button class="sk-row" data-sk-opt="cat|${area}|${c.k}"><div><b>${c.k}</b><i class="skbar"><i style="width:${c.r ?? 0}%"></i></i></div><small>${c.r === null ? '未学習' : `${c.r}%<br>${c.n}問`}</small></button>`).join('')}</section>`;
  } else if (skinView === 'brain') {
    const best = (G.save && G.save.best) || G.settings.best || {};
    const card = id => { const m = MINIS.find(x => x.id === id); return `<button class="sk-card wide" data-sk-brain="${id}"><b>${esc(m.name.replace(/^[\d.]+\s*/, ''))}</b><span>${esc(m.how)}</span><span>${m.time}秒・1点＝${m.rate}pt・ベスト ${best[id] ?? '—'}</span></button>`; };
    html = `${back}
      <section class="sk-head2"><div><h1>脳トレ</h1><p>計算力と集中力のトレーニング。得点は学習ポイントになります。</p></div>${pts}</section>
      <section class="sk-sec"><h2>計算トレーニング</h2><div class="sk-brains">${card('hyaku')}${card('flash')}</div></section>`;
  } else {
    const tried = cats.filter(c => c.n > 0).sort((a, b) => a.r - b.r);
    html = `${back}
      <section class="sk-head2"><div><h1>その他</h1><p>模擬テスト・苦手克服・学習記録</p></div>${pts}</section>
      <section class="sk-sec"><h2>模擬テスト <small>時間制限あり・最後に全問解説</small></h2><div class="sk-mocks">
        <button class="sk-card" data-sk-mock="言語"><b>言語</b><span>20問・15分</span></button>
        <button class="sk-card" data-sk-mock="非言語"><b>非言語</b><span>20問・30分</span></button>
        <button class="sk-card" data-sk-mock="総合"><b>総合</b><span>40問・45分</span></button></div></section>
      <section class="sk-sec"><h2>苦手克服</h2><button class="sk-card wide" data-sk-weak="1"><b>苦手な分野から10問</b><span>${tried.length ? '苦手：' + tried.slice(0, 3).map(c => `${c.k}（${c.r}%）`).join('・') : 'まだ記録がありません。いろいろな分野を解いてみましょう'}</span></button></section>
      <section class="sk-sec"><h2>学習記録</h2><div class="sk-table">${cats.map(c => `<div><span>${c.area === '言語' ? '言' : '非'}</span><b>${c.k}</b><i class="skbar"><i style="width:${c.r ?? 0}%"></i></i><em>${c.r === null ? '—' : c.r + '%'}</em><small>${c.n}問</small></div>`).join('')}</div></section>
      <section class="sk-sec"><h2>設定・データ</h2><div class="sk-tools">
        <button class="sk-btn" id="sk-spell">データ引き継ぎ</button><button class="sk-btn" data-snd="1">サウンド</button><button class="sk-btn" id="sk-reset">記録をリセット</button></div>
        <p class="sk-small">学習ポイントは正解するとたまります（難しい問題ほど高得点）。</p></section>`;
  }
  $('#sk-main').innerHTML = html;
  $('#scr-skin').scrollTop = 0;
}
async function skinOptions(kind, area, key) {
  const title = kind === 'mix' ? `${area}ミックス` : key;
  const r = await modal(`<h3>${esc(title)}</h3>
    <div class="field"><span class="lbl">問題数</span><div class="seg" id="op-n">${[5, 10, 20].map(n => `<button type="button" data-v="${n}" class="${n === 10 ? 'on' : ''}">${n}問</button>`).join('')}</div></div>
    <div class="field"><span class="lbl">難易度</span><div class="seg" id="op-lv">${[['auto', '自動'], ['1', '★1'], ['2', '★2'], ['3', '★3']].map(([v, t]) => `<button type="button" data-v="${v}" class="${v === 'auto' ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="field"><span class="lbl">時間制限</span><div class="seg" id="op-tm"><button type="button" data-v="1" class="on">あり（目安時間）</button><button type="button" data-v="0">なし</button></div></div>
    <small class="hint">自動：★2から始まり、正解で難しく・不正解で易しくなります。★を選ぶとその難易度に固定します。</small></div>`,
  [{ t: 'やめる', v: null }, { t: '開始', v: () => ({ n: +$('#op-n .on').dataset.v, lv: $('#op-lv .on').dataset.v, tm: $('#op-tm .on').dataset.v === '1' }), main: true }]);
  if (!r) return;
  const fixed = r.lv !== 'auto';
  const choice = { n: r.n, lv: fixed ? +r.lv : 2, fixed, timed: r.tm };
  if (kind === 'mix') choice.mix = area; else choice.cat = `${area}|${key}`;
  spiStart(choice);
}
document.addEventListener('click', e => {
  const b = e.target.closest('#op-n button, #op-lv button, #op-tm button');
  if (!b) return;
  b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
});

async function unlockFx() {
  SND.se('unlock');
  const ov = document.createElement('div');
  ov.className = 'unlock-ov';
  ov.innerHTML = '<div class="u-moon"></div><p>ルナティック……</p>';
  document.body.appendChild(ov);
  await sleep(1600);
  ov.classList.add('out');
  renderTitle();
  await sleep(500);
  ov.remove();
}

function bindSkin() {
  $('#scr-skin').addEventListener('click', async e => {
    const go = e.target.closest('[data-sk-go]');
    if (go) { SND.se('click'); renderSkin(go.dataset.skGo); return; }
    const op = e.target.closest('[data-sk-opt]');
    if (op) { SND.se('click'); const [k, a, key] = op.dataset.skOpt.split('|'); skinOptions(k, a, key); return; }
    const m = e.target.closest('[data-sk-mock]');
    if (m) { SND.se('click'); spiStart({ mock: m.dataset.skMock }); return; }
    const br = e.target.closest('[data-sk-brain]');
    if (br) { SND.se('click'); playMini(br.dataset.skBrain); return; }
    if (e.target.closest('[data-sk-weak]')) { SND.se('click'); spiStart({ weak: true }); return; }
    if (e.target.closest('#sk-mj')) { SND.se('unlock'); renderTitle(); return; }
    if (e.target.closest('#sk-spell')) { await spellMenu(); return; }
    if (e.target.closest('#sk-reset')) {
      const ok = await modal('<h3>記録をリセット</h3><p>分野ごとの正答率の記録をすべて消します。</p>', [{ t: 'やめる', v: false }, { t: '消す', v: true, main: true }]);
      if (ok) { SPISTAT = {}; spiSave(); renderSkin(); }
    }
  });
  $('#scr-skin').addEventListener('submit', async e => {
    e.preventDefault();
    const inp = $('#sk-code-in');
    const v = normCode(inp.value || '');
    if (!v) return;
    if (UNLOCK.has(fnv(v))) {
      G.settings.unlocked = true;
      store();
      inp.value = '';
      await unlockFx();
    } else {
      SND.se('ng');
      $('#sk-code-msg').textContent = '一致するコードはありません。';
      inp.select();
    }
  });
}
