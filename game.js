/* ===== 進行：マップ・ステージ・タイトル・設定 ===== */
/* ---------- 進行 ---------- */
let VIEW = 0; // 0=現在のステージ。1〜(現在-1)=振り返り中のステージ
const stage = () => (VIEW && VIEW < G.save.stage) ? STAGES[VIEW - 1] : (G.save.stage === 4 && kanaActive()) ? KANA_STAGE : STAGES[G.save.stage - 1];
const viewNo = () => (VIEW && VIEW < G.save.stage) ? VIEW : G.save.stage;
const isOpen = (st, id) => !G.save.cleared[id] && st.edges.some(([a, b]) => b === id && G.save.cleared[a]);

function renderMap() {
  const st = stage();
  show('scr-map');
  const vn = viewNo(), past = vn < G.save.stage;
  $('#mp-title').textContent = st.title;
  $('#mp-stg').innerHTML = G.save.stage > 1 ? `<button class="btn sm" data-stg="${vn - 1}" ${vn <= 1 ? 'disabled' : ''} aria-label="前のステージ">◀ 前</button>${past ? '<span class="chip past">振り返り中</span>' : ''}<button class="btn sm" data-stg="${vn + 1}" ${past ? '' : 'disabled'} aria-label="次のステージ">次 ▶</button>` : '';
  $('#mp-name').textContent = pname();
  $('#mp-shard').textContent = `月のかけら ${G.save.shards.length}/2`;
  $('#mp-stat').textContent = `カリスマ ${TALK_VARS.cha()}・好感 ${TALK_VARS.aff()}・淫夢 ${TALK_VARS.inm()}`;
  $('#mp-pt').textContent = `${G.points.toLocaleString()}pt`;
  $('#mp-snd').innerHTML = soundToggleHtml();
  const rows = Math.max(...st.nodes.map(nd => nd.y)) + 1;
  const board = $('#board');
  board.style.gridTemplateRows = `repeat(${rows},auto)`;
  board.innerHTML = '<svg class="lines" id="lines"></svg>' + st.nodes.map(nd => {
    const done = !!G.save.cleared[nd.id];
    const open = isOpen(st, nd.id);
    const state = done ? 'done' : open ? 'open' : 'lock';
    const pos = `grid-column:${nd.x + 1};grid-row:${nd.y + 1}`;
    if (nd.type === 'start' || nd.type === 'goal') {
      return `<button class="node cap ${state}" style="${pos}" data-id="${nd.id}" ${open ? '' : 'tabindex="-1"'}><b>${nd.type === 'start' ? 'スタート' : nd.final ? '最終クリア' : 'ゴール'}</b>${open ? '<span class="st">すすむ</span>' : done && nd.type === 'goal' ? '<span class="st">到達</span>' : ''}</button>`;
    }
    const faces = nd.type === 'crash' ? `<svg viewBox="0 0 60 60"><rect x="14" y="10" width="32" height="40" rx="4" fill="#5a4fa0"/><rect x="19" y="15" width="22" height="16" fill="#0a2a8f"/><circle cx="30" cy="40" r="5" fill="#ff3b5c"/></svg>`
      : nd.who.map(w => face(w, done ? 'h' : 'n', nd.variant || '')).join('');
    const badge = done ? (nd.type === 'crash' ? '済' : 'クリア') + (nd.side && G.save.shards.includes(nd.id) ? '・かけら入手' : '') : open ? '挑戦できる' : 'ロック';
    return `<button class="node ${state} ${nd.side ? 'side' : ''}" style="${pos}" data-id="${nd.id}" ${state === 'lock' ? 'tabindex="-1"' : ''}>
      <span class="faces">${faces}</span><b>「${esc(nd.title)}」</b><small>${esc(nd.label)}</small><span class="st">${badge}</span></button>`;
  }).join('');
  drawLines();
}
function drawLines() {
  const board = $('#board'), svg = $('#lines');
  if (!board || !svg || !$('#scr-map').classList.contains('on')) return;
  const st = stage();
  const br = board.getBoundingClientRect();
  const ctr = id => {
    const el = board.querySelector(`[data-id="${id}"]`);
    const r = el.getBoundingClientRect();
    return [r.left - br.left + r.width / 2, r.top - br.top + r.height / 2];
  };
  svg.innerHTML = st.edges.map(([a, b]) => {
    const [x1, y1] = ctr(a), [x2, y2] = ctr(b);
    const on = G.save.cleared[a];
    const both = on && G.save.cleared[b];
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${both ? '#ffd86b' : on ? '#ff5c8a' : '#5a4fa0'}" stroke-width="${on ? 6 : 4}" stroke-linecap="round" ${both ? '' : 'stroke-dasharray="2 12"'}/>`;
  }).join('');
}

async function playNode(id) {
  const st = stage();
  const nd = st.nodes.find(x => x.id === id);
  if (!nd) return;
  const done = !!G.save.cleared[id];
  if (!done && !isOpen(st, id)) return;
  if (nd.type === 'start') return;
  if (nd.type === 'goal') {
    if (done) {
      const k = nd.final ? 'ending' : `s${viewNo()}goal`;
      if (SCRIPTS[k] && await modal(`<h3>${nd.final ? '最終クリア' : 'ゴール'}</h3><p>このときの会話をもう一度見ますか？</p>`, [{ t: 'やめる', v: false }, { t: 'ストーリーを見る', v: true, main: true }])) { await talk(SCRIPTS[k]); renderMap(); }
      return;
    }
    if (nd.final) { await talk('ending'); G.save.cleared[id] = true; G.save.done = true; store(); showEnding(); return; }
    await talk(SCRIPTS[`s${G.save.stage}goal`] || []);
    G.save.cleared[id] = true;
    G.save.stage++;
    VIEW = 0;
    const next = STAGES[G.save.stage - 1];
    G.save.cleared[next.nodes[0].id] = true;
    store();
    await modal(`<h3>${st.title} クリア！</h3><p>${next.title}へ進みます。</p>`, [{ t: 'すすむ', v: true, main: true }]);
    renderMap();
    return;
  }
  if (nd.type === 'shogi') { await playShogi(nd, done); return; }
  if (nd.type === 'crash') {
    await talk(SCRIPTS.s1svc);
    G.save.cleared[id] = true;
    store();
    await crash();
    return;
  }
  if (done) {
    const again = await modal(`<h3>「${esc(nd.title)}」</h3><p>クリア済みです。ストーリーの見直しや再戦ができます（進行やかけらには影響しません）。</p>`,
      [{ t: 'やめる', v: false }, { t: 'ストーリーを見る', v: 'view' }, { t: '再戦だけ', v: 'battle' }, { t: 'ストーリー含め再戦', v: 'story', main: true }]);
    if (!again) return;
    if (again === 'view') {
      if (SCRIPTS[id]) await talk(SCRIPTS[id]);
      if (SCRIPTS[id + '_win'] && await modal('<h3>続きを見ますか？</h3><p>勝利後の会話を見られます。</p>', [{ t: 'マップへ', v: false }, { t: '続きを見る', v: true, main: true }])) await talk(SCRIPTS[id + '_win']);
      renderMap();
      return;
    }
    if (again === 'story' && SCRIPTS[id]) await talk(SCRIPTS[id]);
  } else {
    await talk(SCRIPTS[id]);
  }
  while (true) {
    const b = nd.battle;
    const len = b.oneHand ? '一局勝負' : ({ ultra: '極短', short: '短め', normal: 'ふつう', long: '長め' }[G.settings.len] || '') + `（${ROUNDS[G.settings.len][b.opps.length + 1]}局）`;
    const go = await modal(`<h3>対局：「${esc(nd.title)}」</h3>
      <p>相手：${b.opps.map(o => esc(CHARS[o].name)).join('・')}　／　${b.opps.length === 1 ? '二人打ち' : '三人打ち'}　／　${len}</p>
      ${b.rule ? `<p>特別ルール：${esc(b.rule)}</p>` : ''}<p>${b.opps.length === 1 ? '終了時に相手より点数が多ければクリア。' : '最下位でなければクリア。'}</p>${boostHtml()}`,
    [{ t: 'マップへ', v: false }, { t: '対局開始', v: readBoost, main: true }]);
    if (!go) { renderMap(); return; }
    if (go.cost) { G.points -= go.cost; store(); }
    const scale = id === 'final' ? [1, 0.66, 0.33][Math.min(2, G.save.shards.length)] : undefined;
    M = new Match(nd, { cheatScale: scale, boost: go });
    const res = await M.run();
    M = null;
    if (!res) { renderMap(); return; }
    if (res.clear) {
      await talk(SCRIPTS[id + '_win'] || []);
      G.save.cleared[id] = true;
      if (nd.side && !G.save.shards.includes(id)) {
        G.save.shards.push(id);
        store();
        await modal(`<h3>月のかけらを手に入れた！</h3><p>かけら ${G.save.shards.length}/2。最終決戦で樋乃の「月の力」が弱まります。</p>`);
      }
      store();
      renderMap();
      return;
    }
    await talk(SCRIPTS[id + '_lose'] || []);
    const retry = await modal('<h3>アウト……</h3><p>もう一度挑戦しますか？</p>', [{ t: 'マップへ', v: false }, { t: 'リトライ', v: true, main: true }]);
    if (!retry) { renderMap(); return; }
  }
}

async function crash() {
  show('scr-crash');
  SND.se('error');
  const bar = $('#crash-bar');
  bar.style.width = '0';
  $('#crash-save').textContent = 'セーブしています……';
  await sleep(60);
  bar.style.width = '100%';
  await sleep(2600);
  $('#crash-save').textContent = 'セーブ完了。ゲームを終了します。';
  await sleep(1600);
  renderTitle();
}

function showEnding() {
  show('scr-end');
  $('#end-row').innerHTML = ['harumi', 'narumi', 'P', 'hiino', 'chikako', 'aiko'].map(c => CharArt.svg(c, 'h')).join('');
  const e = ENDINGS.find(x => x.id === G.lastEnding) || ENDINGS[0];
  const got = (G.settings.endings || []).length;
  const shard = G.save.shards.length >= 2 && (e.id === 'normal' || e.id === 'friend');
  $('#end-msg').innerHTML = `<b class="end-name">${esc(e.name)}</b>${shard ? '<br>月のかけらを二つ集め、樋乃の本当の気持ちを知った。' : ''}<br><small>エンド回収 ${got} / ${ENDINGS.length}　会話の選択肢しだいで、別の結末があるかも……？</small>`;
}
/* キャラの声：端末にある日本語の女性の声から、キャラごとに選ぶ（▶で試し聞き） */
const VOICE_SAMPLE = { P: 'わたしが、新入りの{P}です。', N: '月見ヶ丘大学、旧サークル棟の三階。', harumi: 'ちょっと聞いてよ！　インドが山田になってんだよ！', narumi: 'ごきげんよう。夏じゃない、春の陽だった。', chikako: 'トヨタのヴィッツ、2008年式。とても可愛いんです。', aiko: '……ふぁ。夢の中で、十万局打った。', hiino: 'いい？　牌は、やさしく握ること。', kanatarou: '次はこの牌を切るといいよ！' };
async function voiceMenu() {
  const vs = VOICE.female();
  const ids = ['harumi', 'narumi', 'chikako', 'aiko', 'hiino', 'kanatarou', 'P', 'N'];
  const map = { ...(G.settings.voiceMap || {}) };
  const label = id => (id === 'P' ? `${esc(pname())}（主人公）` : id === 'N' ? 'ナレーション' : esc(CHARS[id].name));
  const auto = id => (VOICE.voiceFor(id) || {}).name || '';
  const html = `<h3>キャラの声</h3>
    ${vs.length ? `<p><small>この端末の日本語の女性の声：${vs.length}種類。「自動」はキャラごとに別の声を順番に割り振ります。声が少ない端末では、声の高さと速さで話し分けます。</small></p>
    <div class="vc-list">${ids.map(id => `<div class="vc-row"><b>${label(id)}</b>
      <select data-vc="${id}" aria-label="${label(id)}の声"><option value="">自動（${esc(auto(id))}）</option>${vs.map(v => `<option value="${esc(v.name)}" ${map[id] === v.name ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
      <button class="btn sm" data-vt="${id}" aria-label="${label(id)}の声を試す">▶</button></div>`).join('')}</div>`
    : '<p>この端末には日本語の声が見つかりませんでした。端末の設定で日本語の音声を追加すると使えます。</p>'}`;
  const p = modal(html, [{ t: '戻る', v: false }, { t: '保存', v: () => { $('#modal-box').querySelectorAll('[data-vc]').forEach(s => { if (s.value) map[s.dataset.vc] = s.value; else delete map[s.dataset.vc]; }); return true; }, main: true }]);
  const box = $('#modal-box');
  box.querySelectorAll('[data-vt]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.vt;
    const sel = box.querySelector(`[data-vc="${id}"]`).value;
    const keep = G.settings.voiceMap;
    G.settings.voiceMap = { ...(keep || {}), [id]: sel || undefined };
    if (!sel) delete G.settings.voiceMap[id];
    VOICE.speak(fill(VOICE_SAMPLE[id] || 'テストです。'), id, null, true);
    G.settings.voiceMap = keep;
  }));
  const ok = await p;
  VOICE.stop();
  if (ok) { G.settings.voiceMap = map; store(); }
}
/* エンド回収：見たエンドの名前と、まだのエンドのヒント */
function endingList() {
  const got = G.settings.endings || [];
  const st = G.save ? `<p><small>いまの度合い：カリスマ度 ${TALK_VARS.cha()}・好感度 ${TALK_VARS.aff()}・淫夢度 ${TALK_VARS.inm()}（5以上で「高い」）</small></p>` : '';
  return modal(`<h3>エンド回収 ${got.length} / ${ENDINGS.length}</h3>${st}<ul class="end-list">${ENDINGS.map(e => got.includes(e.id)
    ? `<li class="got"><b>${esc(e.name)}</b><small>${esc(e.hint)}</small></li>`
    : `<li><b>？？？</b><small>ヒント：${esc(e.hint)}</small></li>`).join('')}</ul>
    <p><small>会話の途中の選択肢で、カリスマ度・好感度・淫夢度が上がります。クリア済みのマスは「ストーリー含め再戦」で選び直せます。</small></p>`);
}

/* ---------- タイトル ---------- */
function renderTitle() {
  VIEW = 0;
  setMode('game');
  show('scr-title');
  $('#ti-snd').innerHTML = soundToggleHtml();
  $('#btn-cont').disabled = !G.save;
  $('#ti-boss').innerHTML = CharArt.svg('hiino', 'g');
  $('#ti-girls').innerHTML = ['harumi', 'narumi', 'chikako', 'aiko'].map(c => CharArt.svg(c, 'n')).join('');
}
async function newGame() {
  if (G.save) {
    const ok = await modal('<h3>はじめから</h3><p>今のセーブデータは消えます。よろしいですか？</p>', [{ t: 'やめる', v: false }, { t: 'はじめる', v: true, main: true }]);
    if (!ok) return;
  }
  const name = await modal(`<h3>あなたの名前</h3><div class="field"><label for="nm">プレイヤー名（8文字まで）</label><input id="nm" maxlength="8" value="${esc(pname())}" autocomplete="off"></div>`,
    [{ t: '決定', v: () => ($('#nm').value.trim() || 'みつき').slice(0, 8), main: true }]);
  G.save = newSave(String(name).replace(/[<>&"']/g, '') || 'みつき');
  CHARS.P.name = G.save.name;
  store();
  await talk(SCRIPTS.prologue);
  renderMap();
}
function cast() {
  return modal(`<h3>キャラクター</h3><div class="cast">${['P', 'harumi', 'narumi', 'chikako', 'aiko', 'hiino', 'kanatarou'].map(id => {
    const c = CHARS[id];
    return `<div>${CharArt.svg(id, 'h')}<b>${id === 'P' ? esc(pname()) : c.name}${c.kana ? `<span style="font-size:13px;color:var(--muted)">（${c.kana}）</span>` : ''}</b><small>${esc(c.prof)}</small></div>`;
  }).join('')}</div><p style="font-size:13px;color:var(--muted)">登場人物は全員20〜21歳です（かなたろうちゃんはAIナビ、見た目20歳設定）。</p>`, [{ t: '閉じる', v: true, main: true }]);
}
function rules() {
  return modal(`<div class="rules"><h3>ルール</h3>
    <h4>基本</h4><ul><li>一般的なリーチ麻雀です。ポン・カン（暗槓・加槓・大明槓）あり。チーは二人打ちのみ（三人打ちはサンマ同様チーなし）。</li><li>喰いタンあり、喰い下がりあり。鳴くと立直・平和・一盃口・門前ツモは付きません。役がないとアガれません。</li><li>赤ドラ各色1枚。一発・裏ドラ・カンドラ・嶺上開花・槍槓あり。喰い替えは禁止。</li><li>二人打ちは相手より点数が多ければクリア。三人打ち（チームマウンテン編）は最下位でなければクリア。</li><li>持ち点25000点。誰かが0点未満で終了。</li></ul>
    <h4>操作</h4><ul><li>手牌をクリック（タップ）して捨てます。右端が今ツモった牌です。</li><li>アシストONのとき、捨てるとテンパイになる牌に●が付きます。</li><li>AIナビONのとき、かなたろうちゃんが次に切るべき牌（ピンクの枠と「推」マーク）、上位3候補の比較（向聴・受け入れ・テンパイ時の待ち枚数・危険度）、リーチされたときの押し引き、リーチ・鳴き・ツモ・ロンのタイミングを教えてくれます。リーチ者がいるときは手牌の下に危険度の色（緑＝安全〜赤＝危険）が付きます。対局画面の「AIナビ」ボタンでいつでもON／OFFできます。</li><li>テンパイ時は画面右に「待ち」が表示されます。自分の捨て牌に待ち牌があるとフリテンでロンできません。役がないときは「役なし」と表示されます（門前ならリーチかツモでアガれます）。</li></ul>
    <h4>ポイントとミニゲーム</h4><ul><li>ミニゲームの「適性検査 1.5 言語・非言語」では、言語7分野・非言語14分野の問題を分野別練習・模擬テスト・苦手克服で解けます。解説つきで、分野ごとの正答率も記録されます。</li><li>ミニゲームで遊ぶとポイントがたまります（最初は300pt）。</li><li>対局前にポイントを使うと「ツモ運アップ」（有効牌を引きやすくなる）や「好配牌」が使えます。</li></ul><h4>マップ</h4><ul><li>光っているマスに進めます。分かれ道は寄り道です。</li><li>手抜き樋乃対戦に勝つと「月のかけら」。集めると最終決戦が楽になり、エンディングも変わります。</li><li>「サービスコール」は……押すと分かります（セーブはされます）。</li></ul>
    <h4>役</h4><p>1翻：立直・一発・門前清自摸和・平和・断么九・一盃口・役牌・海底・河底・嶺上開花・槍槓<br>2翻：ダブル立直・三色同順※・一気通貫※・混全帯么九※・七対子・対々和・三暗刻・三槓子・三色同刻・混老頭・小三元<br>3翻：純全帯么九※・二盃口・混一色※　6翻：清一色※<br>役満：国士無双・四暗刻・大三元・字一色・緑一色・清老頭・九蓮宝燈・小四喜・大四喜・四槓子・天和・地和<br>※鳴くと1翻下がります</p></div>`,
  [{ t: '閉じる', v: true, main: true }]);
}
async function settings() {
  const s = G.settings;
  const opt = (v, cur, t) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${t}</option>`;
  const ok = await modal(`<h3>設定</h3>
    <div class="field"><label for="set-speed">進行スピード</label><select id="set-speed">${opt(0.6, s.speed, 'ゆっくり')}${opt(1, s.speed, 'ふつう')}${opt(1.8, s.speed, 'はやい')}</select></div>
    <div class="field"><label for="set-len">対局の長さ</label><select id="set-len">${opt('ultra', s.len, '極短（1局）')}${opt('short', s.len, '短め（二人打ち2局・三人打ち3局）')}${opt('normal', s.len, 'ふつう（二人打ち4局・三人打ち3局）')}${opt('long', s.len, '長め（二人打ち8局・三人打ち6局）')}</select></div>
    <div class="field"><label class="ck"><input type="checkbox" id="set-assist" ${s.assist ? 'checked' : ''}>テンパイ打牌アシスト（●印）</label></div>
    <div class="field"><label class="ck"><input type="checkbox" id="set-navi" ${s.navi ? 'checked' : ''}>AIナビ（かなたろうちゃんが次に切る牌を教えてくれる）</label></div>
    <div class="field"><label class="ck"><input type="checkbox" id="set-tap2" ${s.tap2 ? 'checked' : ''}>2回タップで打牌（スマホでの誤タップ防止）</label></div>
    <div class="field"><label class="ck"><input type="checkbox" id="set-voice" ${s.voice ? 'checked' : ''} ${VOICE.ok ? '' : 'disabled'}>会話の読み上げ（フルボイス・端末の音声合成）${VOICE.ok ? '' : '<small>　この端末では使えません</small>'}</label></div>`,
  [{ t: '復活の呪文', v: 'spell' }, ...(VOICE.ok ? [{ t: 'キャラの声', v: 'voices' }] : []), { t: 'データ消去', v: () => {
    const box = $('#modal-box');
    if (!box.dataset.confirm) { box.dataset.confirm = '1'; box.querySelectorAll('.row .btn')[1].textContent = '本当に消す？'; return 'keep'; }
    delete box.dataset.confirm;
    G.save = null; store(); return 'wiped';
  } }, { t: '保存', v: () => ({ speed: +$('#set-speed').value, len: $('#set-len').value, assist: $('#set-assist').checked, navi: $('#set-navi').checked, tap2: $('#set-tap2').checked, voice: $('#set-voice').checked }), main: true }]);
  const res = ok;
  if (res === 'wiped') { renderTitle(); return; }
  if (res === 'spell') { await spellMenu(); return; }
  if (res === 'voices') { await voiceMenu(); return settings(); }
  if (res && typeof res === 'object') { Object.assign(G.settings, res); store(); }
}

