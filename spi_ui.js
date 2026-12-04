/* ---------- 適性検査（言語・非言語）：正誤で難易度が変わる出題 ---------- */
const SPI_KEY = 'lunatic-spi-v1';
let SPISTAT = {};
try { SPISTAT = JSON.parse(localStorage.getItem(SPI_KEY) || '{}') || {}; } catch (e) { SPISTAT = {}; }
const spiSave = () => { try { localStorage.setItem(SPI_KEY, JSON.stringify(SPISTAT)); } catch (e) { /* 保存不可 */ } };
const spiRate = k => { const s = SPISTAT[k]; return s && s[1] ? Math.round(s[0] / s[1] * 100) : null; };
const LV_PT = { 1: 10, 2: 20, 3: 40 };
const qPts = (st, q) => Math.round(LV_PT[q.lv] * (st.mode === 'mock' ? 1.5 : 1)); // 1問の得点（模擬は1.5倍）
const stars = lv => '★'.repeat(lv) + '☆'.repeat(3 - lv);
let SPIRUN = null;

async function spiMenu() {
  const areaHtml = area => `<h4 class="mg-h">${area}（${Object.keys(SPI.CATS[area]).length}分野）</h4><div class="mg-list">${Object.keys(SPI.CATS[area]).map(k => {
    const r = spiRate(k), n = SPISTAT[k] ? SPISTAT[k][1] : 0;
    return `<button class="mg-item" data-spi-cat="${area}|${k}"><b>${k}</b><small>${r === null ? '未挑戦' : `正答率 ${r}%（${n}問）`}</small><span class="meter"><i style="width:${r ?? 0}%"></i></span></button>`;
  }).join('')}</div>`;
  const all = Object.values(SPISTAT).reduce((a, s) => [a[0] + s[0], a[1] + s[1]], [0, 0]);
  const html = `<h3>適性検査（言語・非言語）</h3>
    <p>問題は毎回自動で作られます。<b>正解すると次の問題が難しく、まちがえると易しく</b>なります（難易度 ★1〜3）。難しい問題ほど高得点です。<br>
    <small>ポイント：★1＝${LV_PT[1]}pt・★2＝${LV_PT[2]}pt・★3＝${LV_PT[3]}pt（模擬テストは1.5倍）${G.save ? '' : '　※ゲームを始めるとポイントがたまります'}<br>これまで ${all[1]}問・正答率 ${all[1] ? Math.round(all[0] / all[1] * 100) : 0}%</small></p>
    <h4 class="mg-h">模擬テスト（本番形式・全体の制限時間あり・最後に全問解説）</h4>
    <div class="mg-list">
      <button class="mg-item" data-spi-mock="言語"><b>言語 20問</b><small>制限15分</small></button>
      <button class="mg-item" data-spi-mock="非言語"><b>非言語 20問</b><small>制限30分</small></button>
      <button class="mg-item" data-spi-mock="総合"><b>総合 40問</b><small>制限45分</small></button>
      <button class="mg-item" data-spi-weak="1"><b>苦手克服 10問</b><small>正答率の低い分野から・解説つき</small></button>
    </div>
    <h4 class="mg-h">分野別練習（10問・1問ごとに解説）</h4>${areaHtml('言語')}${areaHtml('非言語')}`;
  const choice = await modalPick(html, [{ t: '成績リセット', v: 'reset' }, { t: 'ミニゲーム一覧へ', v: null, main: true }], '[data-spi-cat],[data-spi-mock],[data-spi-weak]',
    b => (b.dataset.spiCat ? { cat: b.dataset.spiCat } : b.dataset.spiMock ? { mock: b.dataset.spiMock } : { weak: true }));
  if (choice === 'reset') {
    const ok = await modal('<h3>成績リセット</h3><p>言語・非言語の正答率の記録をすべて消します。</p>', [{ t: 'やめる', v: false }, { t: '消す', v: true, main: true }]);
    if (ok) { SPISTAT = {}; spiSave(); }
    return spiMenu();
  }
  if (!choice) { MODE === 'skin' ? renderSkin() : miniMenu(); return; }
  spiStart(choice);
}
function spiStart(choice) {
  // 出題計画：[area, key] の並び。問題そのものは解答のたびにその時の難易度で作る
  let plan, mode, limit = 0, title;
  const n = choice.n || 10;
  if (choice.cat) {
    const [area, k] = choice.cat.split('|');
    plan = Array.from({ length: n }, () => [area, k]);
    mode = 'practice'; title = k;
  } else if (choice.mix) {
    const ks = shuffle(Object.keys(SPI.CATS[choice.mix]));
    plan = Array.from({ length: n }, (_, i) => [choice.mix, ks[i % ks.length]]);
    mode = 'practice'; title = `${choice.mix}ミックス`;
  } else if (choice.weak) {
    const keys = [];
    for (const area of Object.keys(SPI.CATS)) for (const k of Object.keys(SPI.CATS[area])) keys.push([area, k, spiRate(k) ?? 50]);
    keys.sort((a, b) => a[2] - b[2] || Math.random() - 0.5);
    const worst = keys.slice(0, 4);
    plan = Array.from({ length: 10 }, (_, i) => worst[i % 4].slice(0, 2));
    mode = 'practice'; title = '苦手克服';
  } else {
    const m = choice.mock;
    const order = area => { const ks = shuffle(Object.keys(SPI.CATS[area])); return Array.from({ length: 20 }, (_, i) => [area, ks[i % ks.length]]); };
    plan = m === '総合' ? [...order('言語'), ...order('非言語')] : order(m);
    limit = { '言語': 15, '非言語': 30, '総合': 45 }[m] * 60;
    mode = 'mock'; title = `模擬テスト（${m}）`;
  }
  spiRun(plan, mode, limit, title, { lv: choice.lv, fixed: !!choice.fixed, timed: choice.timed });
}

/* 1問ごとの回答時間（秒）。本番の受検画面と同じく、時間が来ると自動で次へ進む */
const SPI_TIME = {
  '言語': { _: 30, '二語関係': 25, '語句の意味': 25, '反意語・同意語': 20, '熟語の成り立ち': 25, '空欄補充': 35, '文の並べ替え': 60, '長文読解': 120 },
  '非言語': { _: 75, '推論': 110, '表の読み取り': 90, '集合': 90, '代金精算': 90 },
};
const spiLimit = q => { const t = SPI_TIME[q.area] || {}; return (t[q.key] || t._ || 60) + (q.lv - 2) * 10; };

function spiRun(plan, mode, limit, title, opt = {}) {
  show('scr-spi');
  SND.play(MODE === 'skin' ? 'study' : 'mini');
  $('#ts-title').textContent = title;
  const timed = mode === 'mock' || opt.timed !== false;
  // 全体の制限時間：模擬テストは固定、練習は分野ごとの目安時間の合計
  const total = limit || plan.reduce((a, [area, key]) => a + spiLimit({ area, key, lv: opt.lv || 2 }), 0);
  const st = { plan, mode, i: 0, ok: 0, pts: 0, qs: [], answers: [], lv: { '言語': opt.lv || 2, '非言語': opt.lv || 2 }, fixed: !!opt.fixed, lvTrail: [], start: Date.now(), shown: false, sel: null, timed, limitMs: total * 1000, elapsed: 0, last: Date.now(), timeUp: false };
  SPIRUN = st;
  st.iv = setInterval(spiTick, 100);
  spiMake();
  spiDraw();
}
function spiMake() {
  const st = SPIRUN;
  const [area, key] = st.plan[st.i];
  st.qs[st.i] = SPI.gen(area, key, st.lv[area]);
  st.sel = null;
}
/* 進捗（内側・オレンジ）と回答時間（外側・緑→黄→赤）の円 */
/* 右上の円：内側オレンジ＝進捗、外側緑＝全体の制限時間に対する経過時間（どちらも0時から時計回り）。
   オレンジが緑より先に進んでいれば、時間に余裕がある */
function spiDonut(progress, used) {
  const RO = 26, WO = 12, RI = 10, CO = 2 * Math.PI * RO, CI = 2 * Math.PI * RI;
  return `<svg viewBox="0 0 70 70" class="ts-donut" role="img" aria-label="進捗${Math.round(progress * 100)}%・経過時間${Math.round(used * 100)}%">
    <circle cx="35" cy="35" r="32" fill="#fff"/>
    ${used > 0 ? `<circle cx="35" cy="35" r="${RO}" fill="none" stroke="#1aa650" stroke-width="${WO}" stroke-dasharray="${(CO * Math.min(1, used)).toFixed(2)} ${CO.toFixed(2)}" transform="rotate(-90 35 35)"/>` : ''}
    ${progress > 0 ? `<circle cx="35" cy="35" r="${RI}" fill="none" stroke="#ffc000" stroke-width="${RI * 2}" stroke-dasharray="${(CI * progress).toFixed(2)} ${CI.toFixed(2)}" transform="rotate(-90 35 35)"/>` : ''}
    <circle cx="35" cy="35" r="20" fill="none" stroke="#222" stroke-width="1.2"/>
    <circle cx="35" cy="35" r="32" fill="none" stroke="#222" stroke-width="1.2"/>
  </svg>`;
}
function spiTick() {
  const st = SPIRUN;
  if (!st) return;
  const now = Date.now();
  // 解説表示中・確認画面の間は時計を止める
  if (!st.shown && !$('#modal').classList.contains('on')) st.elapsed += now - st.last;
  st.last = now;
  const used = st.timed ? st.elapsed / st.limitMs : 0;
  const done = st.i + (st.shown ? 1 : 0);
  $('#ts-ind').innerHTML = spiDonut(done / st.plan.length, used);
  if (st.timed && used >= 1 && !st.shown && !st.timeUp) {
    st.timeUp = true;
    if (st.sel !== null) spiCommit(false, true);
    spiFinish(false, true);
  }
}
function spiDraw() {
  const st = SPIRUN;
  const q = st.qs[st.i];
  const L = 'ABCDEFGH';
  const a = st.answers[st.i];
  const parts = q.q.split('\n\n');
  const passage = parts.length >= 2 && q.q.length > 140 ? parts.slice(0, -1).join('\n\n') : '';
  const stem = passage ? parts[parts.length - 1] : q.q;
  const ask = `<div class="ts-ask">
      <p class="ts-stem">${escBr(stem)}</p>
      <ul class="ts-ch" role="radiogroup">${q.choices.map((c, j) => {
        let cls = st.sel === j ? ' on' : '';
        if (st.shown) cls += j === q.ans ? ' right' : j === a ? ' wrong' : '';
        return `<li><label class="ts-opt${cls}"><input type="radio" name="ts-c" value="${j}" ${st.sel === j ? 'checked' : ''} ${st.shown ? 'disabled' : ''}><span class="k">${L[j]}</span><span class="t">${esc(c)}</span></label></li>`;
      }).join('')}</ul>
      ${st.shown ? `<div class="ts-fb ${a === q.ans ? 'ok' : 'ng'}"><b>${a === q.ans ? `正解　+${qPts(st, q)}pt` : a == null ? `未回答（正解は ${L[q.ans]}）` : `不正解（正解は ${L[q.ans]}）`}</b><span class="lvs">難易度 ${stars(q.lv)}${st.fixed ? '' : `　次は${a === q.ans ? (q.lv < 3 ? '少し難しく' : '★3のまま') : (q.lv > 1 ? '少し易しく' : '★1のまま')}`}</span><p>${escBr(q.exp)}</p></div>` : ''}
    </div>`;
  $('#ts-body').innerHTML = `<div class="ts-card ${passage ? 'two' : ''}">
    ${st.mode === 'mock' ? '' : `<div class="ts-qh">${esc(q.area)}・${esc(q.key)}</div>`}
    ${passage ? `<div class="ts-pass">${escBr(passage)}</div>` : ''}${ask}</div>`;
  $('#ts-body').scrollTop = 0;
  $('#ts-next').textContent = st.mode === 'practice' && !st.shown ? '回答する' : (st.i + 1 >= st.plan.length && (st.shown || st.mode === 'mock') ? '終了' : '次へ');
  $('#ts-count').textContent = st.mode === 'mock' ? '' : `${st.i + 1} / ${st.plan.length}`;
  spiTick();
}
function spiSelect(j) {
  const st = SPIRUN;
  if (!st || st.shown) return;
  st.sel = j;
  SND.se('select');
  document.querySelectorAll('#ts-body .ts-opt').forEach((el, k) => { el.classList.toggle('on', k === j); el.querySelector('input').checked = k === j; });
}
/* 「次へ」：選んだ答えで確定（未選択・時間切れは誤答） */
function spiCommit(timeout, noAdvance) {
  const st = SPIRUN;
  if (!st) return;
  if (st.shown) { spiNext(); return; }
  const q = st.qs[st.i];
  const j = st.sel;
  st.answers[st.i] = j;
  const ok = j === q.ans;
  SND.se(ok ? 'ok' : 'ng');
  st.lvTrail.push({ lv: q.lv, ok });
  if (ok) { st.ok++; st.pts += qPts(st, q); }
  if (!st.fixed) st.lv[q.area] = Math.max(1, Math.min(3, q.lv + (ok ? 1 : -1)));
  SPISTAT[q.key] = SPISTAT[q.key] || [0, 0];
  SPISTAT[q.key][0] += ok ? 1 : 0;
  SPISTAT[q.key][1] += 1;
  spiSave();
  if (noAdvance) return;
  if (st.mode === 'practice') { st.shown = true; spiDraw(); return; }
  st.i++;
  if (st.i >= st.plan.length) spiFinish(); else { spiMake(); spiDraw(); }
}
function spiNext() {
  const st = SPIRUN;
  st.shown = false;
  st.i++;
  if (st.i >= st.plan.length) spiFinish(); else { spiMake(); spiDraw(); }
}
async function spiFinish(quit, timeUp) {
  const st = SPIRUN;
  if (!st) return;
  clearInterval(st.iv);
  SPIRUN = null;
  if (quit && st.answers.length === 0) { MODE === 'skin' ? renderSkin() : spiMenu(); return; }
  const answered = st.answers.length;
  if (st.pts) { G.points += st.pts; store(); }
  const byCat = {};
  st.qs.forEach((q, i) => {
    if (i >= answered) return;
    byCat[q.key] = byCat[q.key] || [0, 0];
    byCat[q.key][1]++;
    if (st.answers[i] === q.ans) byCat[q.key][0]++;
  });
  // 推定評価：解いた難易度と正誤から7段階
  const gained = st.lvTrail.reduce((a, t) => a + (t.ok ? t.lv : 0), 0);
  const grade = Math.max(1, Math.min(7, Math.ceil(gained / (st.plan.length * 3) * 7)));
  const L = 'ABCDE';
  const review = `<details class="rev"><summary>全問の解説を見る</summary>${st.qs.map((q, i) => {
    if (i >= answered) return '';
    const a = st.answers[i];
    return `<div class="rv-i ${a === q.ans ? 'ok' : 'ng'}"><b>第${i + 1}問　${esc(q.key)}　${stars(q.lv)}　${a === q.ans ? '○' : '×'}</b><p>${escBr(q.q)}</p><p>あなた：${a == null ? '未回答' : `${L[a]} ${esc(q.choices[a])}`}　正解：${L[q.ans]} ${esc(q.choices[q.ans])}</p><p class="ex">${escBr(q.exp)}</p></div>`;
  }).join('')}</details>`;
  const sec = Math.round(Math.min(st.elapsed, st.limitMs) / 1000);
  const again = await modal(`<h3>結果</h3><p class="big">${st.ok} / ${st.plan.length}問正解</p>
    <p>推定評価 <b class="grade">${grade}</b> / 7　　かかった時間 ${Math.floor(sec / 60)}分${sec % 60}秒${st.timed ? `（制限 ${Math.round(st.limitMs / 60000)}分）` : ""}${timeUp ? `<br><b>時間切れで終了</b>（${st.plan.length - answered}問 未回答）` : ''}${st.pts ? `<br>ポイント +${st.pts}pt（合計 ${G.points.toLocaleString()}pt）` : ''}</p>
    <p class="trail">難易度の推移：${st.lvTrail.map(t => `<span class="${t.ok ? 'ok' : 'ng'}">${t.lv}</span>`).join('')}</p>
    <table class="dl">${Object.entries(byCat).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${v[0]}/${v[1]}</td><td class="n">累計 ${spiRate(k)}%</td></tr>`).join('')}</table>${review}`,
  MODE === 'skin' ? [{ t: 'ホームへ', v: 'home', main: true }] : [{ t: 'ミニゲーム一覧', v: 'mini' }, { t: '言語・非言語の一覧へ', v: 'menu', main: true }]);
  if (again === 'home') renderSkin(); else if (again === 'mini') miniMenu(); else if (again) spiMenu();
}
async function spiQuit() {
  const st = SPIRUN;
  if (!st) return;
  const ok = await modal('<h3>中断しますか？</h3><p>ここまでの回答で結果を表示します。</p>', [{ t: '続ける', v: false }, { t: '中断する', v: true, main: true }]);
  if (ok && SPIRUN === st) spiFinish(true);
}
function bindSpi() {
  $('#scr-spi').addEventListener('click', e => {
    if (!SPIRUN) return;
    if (e.target.closest('#ts-quit')) { spiQuit(); return; }
    if (e.target.closest('#ts-next')) { spiCommit(false); return; }
    const o = e.target.closest('.ts-opt');
    if (o) { e.preventDefault(); spiSelect(+o.querySelector('input').value); }
  });
  document.addEventListener('keydown', e => {
    if (!SPIRUN || $('#modal').classList.contains('on')) return;
    const m = 'abcdefgh'.indexOf(e.key.toLowerCase());
    if (m >= 0 && m < SPIRUN.qs[SPIRUN.i].choices.length && !SPIRUN.shown) { spiSelect(m); return; }
    if (e.key === 'Enter') { e.preventDefault(); spiCommit(false); }
  });
}
window.__spi = () => SPIRUN; // テスト用
