/* ---------- 裏ボス：かなたろうと将棋 ---------- */
const kanaActive = () => !!(G.save && (G.save.navi || 0) >= 5);
const KANA_STAGE = {
  id: 4, title: '最終ステージ',
  nodes: [
    { id: 's4start', x: 0, y: 0, type: 'start' },
    { id: 'kana', x: 1, y: 0, title: 'なぜか将棋', who: ['kanatarou'], label: '裏ボス・かなたろう編', type: 'shogi' },
    { id: 'final', x: 1, y: 1, title: 'チンポーカー', who: ['hiino'], label: '樋乃編', battle: STAGES[3].nodes.find(n => n.id === 'final').battle },
    { id: 's4goal', x: 2, y: 1, type: 'goal', final: true },
  ],
  edges: [['s4start', 'kana'], ['kana', 'final'], ['final', 's4goal']],
};
const KANA_Q = { start: 'よろしくお願いします。', check: '王手だよ！', checked: 'うっ、王手……', take: 'いただきっ！', think: 'うーん……', undo: '待ったは今回だけだよ？' };

class ShogiGame {
  constructor(level, handicap) {
    this.level = level;
    this.st = SHOGI.init(handicap);
    this.sel = null;
    this.dests = [];
    this.last = null;
    this.hist = [];
    this.msg = '';
    this.bub = KANA_Q.start;
    this.busy = false;
    this.expr = 'h';
  }
  run() {
    show('scr-shogi');
    SND.play('battle');
    return new Promise(res => {
      this.done = res;
      this.render();
      if (this.st.turn === 1) this.aiMove();
    });
  }
  pieceHtml(pc) {
    const ch = pc.p ? SHOGI.PNAME[pc.t] : (pc.t === 'K' ? (pc.o === 0 ? '玉' : '王') : SHOGI.NAME[pc.t]);
    return `<span class="sp ${pc.o ? 'gote' : ''} ${pc.p ? 'pro' : ''}">${ch}</span>`;
  }
  render() {
    const st = this.st;
    const handHtml = o => SHOGI.HAND_ORDER.filter(t => st.hand[o][t]).map(t => `<button class="hp ${this.sel && this.sel.drop === t && o === 0 ? 'on' : ''}" ${o === 0 ? `data-hand="${t}"` : 'disabled'}>${this.pieceHtml({ t, p: false, o })}${st.hand[o][t] > 1 ? `<b>${st.hand[o][t]}</b>` : ''}</button>`).join('') || '<span class="none">持ち駒なし</span>';
    const cells = [];
    for (let i = 0; i < 81; i++) {
      const pc = st.b[i];
      const cls = [
        this.sel && this.sel.from === i ? 'sel' : '',
        this.dests.includes(i) ? 'dest' : '',
        this.last && (this.last.to === i || this.last.from === i) ? 'last' : '',
      ].join(' ');
      cells.push(`<button class="sgq ${cls}" data-sq="${i}" aria-label="${'９８７６５４３２１'[i % 9]}${'一二三四五六七八九'[Math.floor(i / 9)]}">${pc ? this.pieceHtml(pc) : ''}</button>`);
    }
    $('#sg-top').innerHTML = `<div class="sg-who"><span class="face">${face('kanatarou', this.expr)}</span><div><b>かなたろう</b><small>後手・${['平手', '飛車落ち', '二枚落ち'][this.hc] || ''}</small></div>${this.bub ? `<div class="bubble pop">${esc(this.bub)}</div>` : ''}</div><div class="hand gote-hand">${handHtml(1)}</div>`;
    $('#sg-board').innerHTML = `<div class="cols">${'９８７６５４３２１'.split('').map(c => `<span>${c}</span>`).join('')}</div><div class="grid">${cells.join('')}</div><div class="rows">${'一二三四五六七八九'.split('').map(c => `<span>${c}</span>`).join('')}</div>`;
    $('#sg-bottom').innerHTML = `<div class="hand">${handHtml(0)}</div><p class="sg-msg">${esc(this.msg || (this.busy ? 'かなたろうが考え中……' : 'あなたの番です。駒をタップして動かしてください。'))}</p>
      <div class="sg-acts"><button class="btn" data-sg="undo" ${this.hist.length < 2 || this.busy ? 'disabled' : ''}>待った</button><button class="btn" data-sg="resign" ${this.busy ? 'disabled' : ''}>投了</button>${soundToggleHtml()}</div>`;
  }
  clickSq(i) {
    if (this.busy || this.st.turn !== 0) return;
    const st = this.st;
    if (this.sel && this.dests.includes(i)) { this.choose(i); return; }
    const pc = st.b[i];
    if (pc && pc.o === 0) {
      this.sel = { from: i };
      this.moves = SHOGI.legal(st).filter(m => m.from === i);
      this.dests = [...new Set(this.moves.map(m => m.to))];
      SND.se('select');
    } else { this.sel = null; this.dests = []; }
    this.render();
  }
  clickHand(t) {
    if (this.busy || this.st.turn !== 0) return;
    this.sel = { drop: t };
    this.moves = SHOGI.legal(this.st).filter(m => m.drop === t);
    this.dests = this.moves.map(m => m.to);
    SND.se('select');
    this.render();
  }
  async choose(to) {
    const cands = this.moves.filter(m => m.to === to);
    let m = cands[0];
    if (cands.length > 1) {
      const pro = await modal('<h3>成りますか？</h3>', [{ t: '成らない', v: false }, { t: '成る', v: true, main: true }]);
      m = cands.find(x => x.promo === !!pro);
    }
    this.play(m, 0);
    if (this.over()) return;
    this.aiMove();
  }
  play(m, who) {
    const big = m.cap && (m.cap.t === 'R' || m.cap.t === 'B' || m.cap.t === 'G');
    const lab = SHOGI.label(m, this.st);
    this.hist.push(SHOGI.make(this.st, m));
    this.last = m;
    this.sel = null; this.dests = [];
    SND.se('tile');
    const check = SHOGI.inCheck(this.st, this.st.turn);
    if (who === 1) {
      this.msg = `かなたろう：${lab}`;
      this.bub = check ? KANA_Q.check : big ? KANA_Q.take : '';
      this.expr = check || big ? 'g' : 'n';
    } else {
      this.msg = `あなた：${lab}`;
      this.bub = check ? KANA_Q.checked : '';
      this.expr = check ? 's' : big ? 'd' : 'n';
    }
    if (check) SND.se('riichi');
    this.render();
  }
  aiMove() {
    this.busy = true;
    this.bub = Math.random() < 0.2 ? KANA_Q.think : this.bub;
    this.render();
    setTimeout(() => {
      const m = SHOGI.bestMove(this.st, this.level);
      this.busy = false;
      if (!m) { this.over(); return; }
      this.play(m, 1);
      this.over();
    }, 350);
  }
  over() {
    const st = this.st;
    if (SHOGI.legal(st).length) {
      if (st.ply >= 400) { this.finish(false, '400手を超えたので引き分け（やり直し）'); return true; }
      return false;
    }
    this.finish(st.turn === 1, st.turn === 1 ? 'かなたろうの玉が詰みました！' : 'あなたの玉が詰みました……');
    return true;
  }
  async finish(win, text) {
    this.busy = true;
    this.expr = win ? 'd' : 'h';
    this.bub = win ? '参りました……' : '詰みだよ！';
    this.msg = text;
    this.render();
    SND.se(win ? 'win' : 'lose');
    await modal(`<h3>${win ? 'あなたの勝ち！' : 'あなたの負け……'}</h3><p>${esc(text)}（${this.st.ply}手）</p>`, [{ t: 'つづける', v: true, main: true }]);
    const r = this.done; this.done = null;
    r && r({ clear: win });
  }
  undo() {
    if (this.hist.length < 2 || this.busy) return;
    SHOGI.unmake(this.st, this.hist.pop());
    SHOGI.unmake(this.st, this.hist.pop());
    this.last = null; this.sel = null; this.dests = [];
    this.bub = KANA_Q.undo; this.expr = 'g';
    this.msg = '1手戻しました。';
    this.render();
  }
  async resign() {
    const ok = await modal('<h3>投了しますか？</h3>', [{ t: 'やめる', v: false }, { t: '投了する', v: true, main: true }]);
    if (ok) this.finish(false, 'あなたが投了しました。');
  }
}
let SG = null;
function bindShogi() {
  $('#scr-shogi').addEventListener('click', e => {
    if (!SG) return;
    const sq = e.target.closest('[data-sq]');
    if (sq) { SG.clickSq(+sq.dataset.sq); return; }
    const h = e.target.closest('[data-hand]');
    if (h) { SG.clickHand(h.dataset.hand); return; }
    const a = e.target.closest('[data-sg]');
    if (a && a.dataset.sg === 'undo') SG.undo();
    if (a && a.dataset.sg === 'resign') SG.resign();
  });
}
async function playShogi(nd, done) {
  if (!done) await talk(SCRIPTS.kana);
  for (;;) {
    const hc = await modal(`<h3>対局：「${esc(nd.title)}」</h3><p>相手：かなたろう（AI）／将棋。どちらかの玉が詰んだら終わり。待ったもできます。</p><p>手合いを選んでください（駒落ちは、かなたろうが駒を減らして先に指します）。</p>`,
      [{ t: 'マップへ', v: null }, { t: '二枚落ち（やさしい）', v: 2 }, { t: '飛車落ち（ふつう）', v: 1 }, { t: '平手（本気）', v: 0, main: true }]);
    if (hc === null || hc === undefined) { renderMap(); return; }
    SG = new ShogiGame(hc === 2 ? 2 : 3, hc);
    SG.hc = hc;
    const res = await SG.run();
    SG = null;
    if (res.clear) {
      await talk(SCRIPTS.kana_win);
      G.save.cleared.kana = true;
      G.save.kana = true;
      store();
      renderMap();
      return;
    }
    await talk(SCRIPTS.kana_lose);
    const again = await modal('<h3>もう一局？</h3>', [{ t: 'マップへ', v: false }, { t: 'もう一局', v: true, main: true }]);
    if (!again) { renderMap(); return; }
  }
}
