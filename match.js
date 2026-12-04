/* ---------- 対局 ---------- */
class Match {
  constructor(node, opt = {}) {
    const b = node.battle;
    this.node = node; this.b = b;
    const ids = ['P', ...b.opps];
    this.n = ids.length;
    this.pl = ids.map((id, i) => ({
      id, i, human: id === 'P', name: id === 'P' ? pname() : CHARS[id].name,
      style: (b.styles && b.styles[id]) || 'normal', points: 25000,
      tsumoOnly: (b.tsumoOnly || []).includes(id), cheat: (b.cheat || {})[id] || 0,
      variant: id === 'narumi' && node.variant ? node.variant : '', poker: node.id === 'final' && id === 'hiino',
      expr: 'n', hand: [], melds: [], disc: [], bubble: null,
    }));
    if (opt.cheatScale !== undefined) this.pl.forEach(p => { p.cheat *= opt.cheatScale; });
    this.boost = opt.boost && typeof opt.boost === 'object' ? opt.boost : { draw: 0, deal: false };
    this.naviUsed = !!G.settings.navi;
    this.pl[0].cheat = this.boost.draw || 0;
    this.rounds = b.oneHand ? 1 : ROUNDS[G.settings.len][this.n];
    this.drawCap = b.drawCap || (this.n === 2 ? 18 : 16);
    this.doraN = b.doraInd || 1;
    this.round = 0; this.honba = 0; this.kyotaku = 0;
    this.dealer = Math.floor(Math.random() * this.n);
    this.ui = { mode: 'idle' };
    this.resolver = null;
    this.aborted = false;
    this.msg = '';
  }
  delay(f) { return Math.round(f * 1000 / G.settings.speed); }
  check() { if (this.aborted) throw ABORT; }
  async wait(ms) { await sleep(ms); while (this.paused && !this.aborted) await sleep(120); this.check(); }
  seatWind(i) { return 27 + ((i - this.dealer + this.n) % this.n); }
  get perWind() { return this.n === 2 ? 4 : 3; }
  get roundWind() { return 27 + Math.min(3, Math.floor(this.round / this.perWind)); }
  roundLabel() {
    if (this.b.oneHand) return '一局勝負';
    return WIND[this.roundWind - 27] + ((this.round % this.perWind) + 1) + '局';
  }
  doraKinds() { return this.doraInds.map(t => MJ.doraFromIndicator(t.k)); }
  ctxOf(p) { return { seatWind: this.seatWind(p.i), roundWind: this.roundWind, dora: this.doraKinds() }; }
  setExpr(p, ex) { p.expr = p.poker ? 'g' : ex; }
  say(p, key) {
    if (p.human) return;
    const c = CHARS[p.id];
    if (!c.q || !c.q[key]) return;
    const v = c.q[key]; // 文字列、または候補の配列（ランダムに1つ）
    this.shout(p, Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v);
  }
  shout(p, text) {
    if (p.human) { this.msg = text; this.render(); return; }
    p.bubble = { text, until: Date.now() + 2000, fresh: true };
    this.render();
    setTimeout(() => { if (p.bubble && Date.now() >= p.bubble.until) { p.bubble = null; if (!this.aborted) this.render(); } }, 2100);
  }
  abort() {
    this.aborted = true;
    if (this.resolver) { const r = this.resolver; this.resolver = null; r(ABORT); }
  }
  isMenzen(p) { return p.melds.every(m => m.type === 'ankan'); }
  meldShapes(p) {
    return p.melds.map(m => {
      const ks = m.tiles.map(x => x.k);
      return { t: m.type === 'chi' ? 's' : 'k', k: Math.min(...ks), open: m.type !== 'ankan', kan: m.type.endsWith('kan') };
    });
  }

  async run() {
    show('scr-battle');
    try {
      for (const p of this.pl) if (!p.human) this.say(p, 'start');
      while (true) {
        const res = await this.playHand();
        if (this.b.oneHand) { if (res.win) break; continue; }
        if (this.pl.some(p => p.points < 0)) break;
        if (res.renchan && this.round === this.rounds - 1 && this.ranking()[0] === this.dealer) break;
        if (!res.renchan) { this.round++; this.dealer = (this.dealer + 1) % this.n; }
        if (this.round >= this.rounds) break;
      }
      return await this.finish();
    } catch (e) {
      if (e === ABORT) return null;
      throw e;
    }
  }
  ranking() {
    return this.pl.map(p => p.i).sort((a, b) => this.pl[b].points - this.pl[a].points || (a === 0 ? -1 : b === 0 ? 1 : a - b));
  }
  addDora() {
    this.doraInds.push(this.dead[this.indPtr * 2]);
    this.uraInds.push(this.dead[this.indPtr * 2 + 1]);
    this.indPtr++;
  }

  async playHand() {
    const n = this.n;
    const wall = MJ.makeWall();
    this.dead = wall.splice(0, 18);
    this.indPtr = 0;
    this.doraInds = []; this.uraInds = [];
    this.addDora();
    if (this.doraN >= 2) this.addDora();
    this.rinshanWall = this.dead.slice(14);
    this.kans = 0;
    this.wall = wall;
    for (const p of this.pl) {
      p.hand = MJ.sortTiles(wall.splice(0, 13));
      Object.assign(p, { melds: [], disc: [], riichi: false, dRiichi: false, ippatsu: false, rFuri: false, tFuri: false, drawnId: null, first: true, reveal: false, forbid: null });
      this.setExpr(p, 'n');
    }
    if (this.boost.deal) {
      const me = this.pl[0];
      for (let i = 0; i < 2; i++) {
        const alt = wall.splice(0, 13);
        if (MJ.shanten(MJ.counts(alt)) < MJ.shanten(MJ.counts(me.hand))) { wall.push(...me.hand); me.hand = MJ.sortTiles(alt); }
        else wall.push(...alt);
      }
      for (let i = wall.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [wall[i], wall[j]] = [wall[j], wall[i]]; }
    }
    this.drawsLeft = Math.min(this.drawCap * n, wall.length);
    this.turn = this.dealer;
    this.lastDiscard = null;
    this.msg = this.roundLabel() + '　開始';
    this.ui = { mode: 'idle' };
    this.render();
    await this.wait(this.delay(0.7));
    this.msg = '';
    let needDraw = true, rinshan = false;
    while (true) {
      const p = this.pl[this.turn];
      let t = null;
      if (needDraw) {
        if (rinshan) t = this.drawRinshan(p);
        else {
          if (this.drawsLeft <= 0) return await this.ryukyoku();
          t = this.draw(p);
          this.drawsLeft--;
        }
        p.tFuri = false;
      }
      this.render();
      const tctx = { rinshan, afterCall: !needDraw };
      const act = p.human ? await this.humanTurn(p, t, tctx) : await this.aiTurn(p, t, tctx);
      this.check();
      if (act.tsumo) return await this.win(p.i, null, t, { rinshan });
      if (act.kan !== undefined) {
        const res = await this.selfKan(p, act.kan);
        if (res) return res;
        needDraw = true; rinshan = true;
        continue;
      }
      // 打牌
      const idx = p.hand.findIndex(x => x.id === act.id);
      const dt = p.hand.splice(idx, 1)[0];
      MJ.sortTiles(p.hand);
      p.drawnId = null;
      p.forbid = null;
      rinshan = false;
      const declaring = act.riichi && !p.riichi;
      if (p.riichi && !declaring) p.ippatsu = false;
      if (declaring) {
        p.riichi = true; p.dRiichi = p.first; p.ippatsu = true;
        p.points -= 1000; this.kyotaku++;
        this.setExpr(p, 'g');
        if (p.human) this.msg = 'リーチ！'; else this.say(p, 'riichi');
      }
      p.disc.push({ t: dt, r: declaring });
      SND.se(declaring ? 'riichi' : 'tile');
      p.first = false;
      this.lastDiscard = { p: p.i, id: dt.id };
      this.ui = { mode: 'idle' };
      this.render();
      // ロン判定
      for (let o = 1; o < n; o++) {
        const q = this.pl[(p.i + o) % n];
        if (!this.canRon(q, dt)) continue;
        if (q.human) {
          const ok = await this.askRon(q, dt);
          this.check();
          if (ok) return await this.win(q.i, p.i, dt);
          q.tFuri = true;
          if (q.riichi) q.rFuri = true;
        } else if (!q.tsumoOnly) {
          await this.wait(this.delay(0.3));
          return await this.win(q.i, p.i, dt);
        }
      }
      // 鳴き判定
      const call = await this.checkCalls(p, dt);
      this.check();
      if (call) {
        this.turn = call.q.i;
        needDraw = call.type === 'minkan';
        rinshan = needDraw;
        continue;
      }
      if (p.human && this.msg === 'リーチ！') this.msg = '';
      this.turn = (this.turn + 1) % n;
      needDraw = true;
    }
  }

  draw(p) {
    const W = this.wall;
    if (p.cheat && Math.random() < p.cheat) {
      const c = MJ.counts(p.hand);
      const s0 = MJ.shanten(c);
      let best = -1, bs = s0;
      const look = Math.min(10, this.drawsLeft, W.length);
      for (let j = 0; j < look; j++) {
        const t = W[W.length - 1 - j];
        c[t.k]++;
        const s = MJ.shanten(c);
        c[t.k]--;
        if (s < bs) { bs = s; best = W.length - 1 - j; }
      }
      if (best >= 0) { const L = W.length - 1; [W[L], W[best]] = [W[best], W[L]]; }
    }
    const t = W.pop();
    p.hand.push(t);
    p.drawnId = t.id;
    return t;
  }
  drawRinshan(p) {
    const t = this.rinshanWall.pop();
    this.drawsLeft = Math.max(0, this.drawsLeft - 1);
    p.hand.push(t);
    p.drawnId = t.id;
    return t;
  }

  /* ---- 和了判定 ---- */
  evalWin(p, t, tsumo, f = {}) {
    const tiles = tsumo ? p.hand : [...p.hand, t];
    const c = MJ.counts(tiles);
    if (!MJ.isAgari(c)) return null;
    const allTiles = tiles.concat(...p.melds.map(m => m.tiles));
    const anyCall = this.pl.some(o => o.melds.length);
    return MJ.evaluate({
      c, allC: MJ.counts(allTiles), melds: this.meldShapes(p), winKind: t.k, tsumo,
      riichi: p.riichi && !p.dRiichi, doubleRiichi: p.dRiichi, ippatsu: p.ippatsu,
      haitei: tsumo && this.drawsLeft === 0 && !f.rinshan, houtei: !tsumo && this.drawsLeft === 0 && !f.chankan,
      rinshan: !!f.rinshan, chankan: !!f.chankan,
      tenhou: tsumo && p.first && !anyCall && p.i === this.dealer, chiihou: tsumo && p.first && !anyCall && p.i !== this.dealer,
      seatWind: this.seatWind(p.i), roundWind: this.roundWind,
      dora: this.doraKinds(), ura: this.uraInds.map(x => MJ.doraFromIndicator(x.k)),
      red: allTiles.filter(x => x.red).length,
    });
  }
  furiten(q) {
    const w = MJ.waits(MJ.counts(q.hand));
    return q.tFuri || q.rFuri || q.disc.some(d => w.includes(d.t.k));
  }
  canRon(q, t, f = {}) {
    const c = MJ.counts(q.hand);
    c[t.k]++;
    if (!MJ.isAgari(c)) return false;
    if (this.furiten(q)) return false;
    return !!this.evalWin(q, t, false, f);
  }
  // テンパイ時、どの待ちでもロン役が無いか
  yakuless(p) {
    const c = MJ.counts(p.hand);
    const w = MJ.waits(c);
    if (!w.length) return false;
    return w.every(k => !this.evalWin(p, { k, id: -1, red: false }, false));
  }
  tenpaiKinds(p) {
    const c = MJ.counts(p.hand);
    const out = new Set();
    for (const k of new Set(p.hand.map(x => x.k))) {
      c[k]--;
      if (MJ.shanten(c) === 0 && MJ.waits(c).length) out.add(k);
      c[k]++;
    }
    return out;
  }
  visible() {
    const v = new Array(34).fill(0);
    for (const p of this.pl) {
      for (const d of p.disc) if (!d.c) v[d.t.k]++;
      for (const m of p.melds) for (const t of m.tiles) v[t.k]++;
    }
    for (const t of this.doraInds) v[t.k]++;
    return v;
  }
  threatsFor(p) { return this.pl.filter(o => o !== p && o.riichi).map(o => new Set(o.disc.map(d => d.t.k))); }

  /* ---- カン ---- */
  selfKanKinds(p) {
    const c = MJ.counts(p.hand);
    const out = [];
    for (let k = 0; k < 34; k++) {
      if (c[k] === 4) out.push(k);
      else if (c[k] >= 1 && p.melds.some(m => m.type === 'pon' && m.tiles[0].k === k)) out.push(k);
    }
    return out;
  }
  afterKan(p) {
    SND.se('call');
    this.kans++;
    this.addDora();
    this.pl.forEach(o => { o.ippatsu = false; o.first = false; });
    p.drawnId = null;
    MJ.sortTiles(p.hand);
    this.shout(p, 'カン！');
  }
  async selfKan(p, k) {
    const pon = p.melds.find(m => m.type === 'pon' && m.tiles[0].k === k);
    if (pon) {
      const t = p.hand.splice(p.hand.findIndex(x => x.k === k), 1)[0];
      pon.tiles.push(t);
      pon.type = 'kakan';
      pon.added = t.id;
      this.afterKan(p);
      await this.wait(this.delay(0.4));
      // 槍槓
      for (let o = 1; o < this.n; o++) {
        const q = this.pl[(p.i + o) % this.n];
        if (!this.canRon(q, t, { chankan: true })) continue;
        if (q.human) {
          const ok = await this.askRon(q, t, true);
          this.check();
          if (ok) return await this.win(q.i, p.i, t, { chankan: true });
          q.tFuri = true;
          if (q.riichi) q.rFuri = true;
        } else if (!q.tsumoOnly) {
          return await this.win(q.i, p.i, t, { chankan: true });
        }
      }
    } else {
      const ts = p.hand.filter(x => x.k === k);
      p.hand = p.hand.filter(x => x.k !== k);
      p.melds.push({ type: 'ankan', tiles: ts, from: p.i });
      this.afterKan(p);
      await this.wait(this.delay(0.4));
    }
    return null;
  }

  /* ---- ポン・チー・大明槓 ---- */
  callOptions(q, dt, isNext) {
    const k = dt.k;
    const cnt = q.hand.filter(x => x.k === k).length;
    const opts = [];
    if (cnt >= 2) opts.push({ type: 'pon', k, use: [k, k], t: 'k', mk: k });
    if (cnt >= 3 && this.kans < 4) opts.push({ type: 'minkan', k, use: [k, k, k], t: 'k', mk: k });
    if (this.n === 2 && isNext && k < 27) {
      const n9 = k % 9, has = x => q.hand.some(t => t.k === x);
      if (n9 >= 2 && has(k - 2) && has(k - 1)) opts.push({ type: 'chi', k, use: [k - 2, k - 1], t: 's', mk: k - 2 });
      if (n9 >= 1 && n9 <= 7 && has(k - 1) && has(k + 1)) opts.push({ type: 'chi', k, use: [k - 1, k + 1], t: 's', mk: k - 1 });
      if (n9 <= 6 && has(k + 1) && has(k + 2)) opts.push({ type: 'chi', k, use: [k + 1, k + 2], t: 's', mk: k });
    }
    return opts;
  }
  async checkCalls(p, dt) {
    if (this.drawsLeft <= 0) return null;
    for (let o = 1; o < this.n; o++) {
      const q = this.pl[(p.i + o) % this.n];
      if (q.riichi) continue;
      const opts = this.callOptions(q, dt, o === 1);
      if (!opts.length) continue;
      const choice = q.human ? await this.askCall(q, dt, opts) : this.aiCall(q, opts);
      this.check();
      if (choice) { await this.doCall(q, p, dt, choice); return { q, type: choice.type }; }
    }
    return null;
  }
  bestCall(q, opts, style) {
    let best = null;
    for (const op of opts) {
      if (op.type === 'minkan') continue;
      const a = MJ.callAdvice(q.hand, this.meldShapes(q), op, style, this.ctxOf(q));
      if (a && (!best || a.s1 < best.a.s1)) best = { op, a };
    }
    return best;
  }
  aiCall(q, opts) {
    if (this.threatsFor(q).length && q.style !== 'aggro') return null;
    const b = this.bestCall(q, opts, q.style);
    return b ? b.op : null;
  }
  async doCall(q, p, dt, ch) {
    p.disc[p.disc.length - 1].c = true;
    const used = [];
    for (const u of ch.use) {
      const i = q.hand.findIndex(x => x.k === u && !used.includes(x));
      used.push(q.hand.splice(i, 1)[0]);
    }
    q.melds.push({ type: ch.type, tiles: MJ.sortTiles([...used, dt]), called: dt.id, from: p.i });
    const f = new Set([dt.k]);
    if (ch.type === 'chi') {
      if (ch.mk === dt.k && dt.k % 9 <= 5) f.add(dt.k + 3);
      if (ch.mk === dt.k - 2 && dt.k % 9 >= 3) f.add(dt.k - 3);
    }
    q.forbid = ch.type === 'minkan' ? null : f;
    this.pl.forEach(o => { o.ippatsu = false; o.first = false; });
    this.lastDiscard = null;
    MJ.sortTiles(q.hand);
    q.drawnId = null;
    if (ch.type === 'minkan') { this.kans++; this.addDora(); }
    this.shout(q, { pon: 'ポン！', chi: 'チー！', minkan: 'カン！' }[ch.type]);
    SND.se('call');
    this.ui = { mode: 'idle' };
    this.render();
    await this.wait(this.delay(0.45));
  }

  /* ---- 人間の手番 ---- */
  humanTurn(p, t, tc) {
    const canTsumo = !!(t && this.evalWin(p, t, true, { rinshan: tc.rinshan }));
    if (p.riichi && !canTsumo) {
      this.ui = { mode: 'auto' };
      this.render();
      return this.wait(this.delay(0.55)).then(() => ({ id: t.id }));
    }
    const canRiichi = !!t && !p.riichi && this.isMenzen(p) && p.points >= 1000 && this.drawsLeft >= this.n;
    const kanKinds = (!p.riichi && t && this.kans < 4 && this.drawsLeft > 0) ? this.selfKanKinds(p) : [];
    const forbid = p.forbid && p.hand.some(x => p.forbid.has(x.k)) && p.hand.some(x => !p.forbid.has(x.k)) ? p.forbid : null;
    this.ui = {
      mode: 'turn', canTsumo, kanKinds, forbid,
      riichiKinds: canRiichi ? this.tenpaiKinds(p) : new Set(), riichiMode: false,
      tp: G.settings.assist ? this.tenpaiKinds(p) : new Set(),
    };
    this.ui.adv = this.advise(p);
    this.render();
    return new Promise(res => { this.resolver = res; });
  }
  advise(p) {
    const ui = this.ui;
    if (ui.canTsumo) return { text: 'アガれるよ！　「ツモ」を押して！', act: 'tsumo' };
    if (p.riichi) return null;
    const visible = this.visible();
    const threats = this.threatsFor(p);
    const ctx = this.ctxOf(p);
    const shapes = this.meldShapes(p);
    const list = MJ.analyze(p.hand, { visible, threats, ctx, melds: shapes, forbid: ui.forbid });
    const cur = MJ.shanten(MJ.counts(p.hand));
    const name = k => MJ.kindName(k);
    const dl = d => d <= 0 ? '現物' : d <= 45 ? '比較的安全' : d <= 75 ? '注意' : '危険';
    const desc = r => r.s === 0 ? `テンパイ・待ち残り${r.shape}枚${r.noYaku ? '（役なし）' : ''}` : `${r.s}向聴・受け入れ${r.u}枚${r.s === 1 && r.shape ? `・テンパイ時の待ち平均${r.shape}枚` : ''}`;
    const dmap = {};
    list.forEach(r => { dmap[r.k] = r.danger; });
    const cands = list.slice(0, 3);
    // 手の打点の目安：ドラ・赤・役牌
    const all = p.hand.concat(...p.melds.map(m => m.tiles));
    const dora = ctx.dora.reduce((a, k) => a + all.filter(t => t.k === k).length, 0) + all.filter(t => t.red).length;
    const c = MJ.counts(p.hand);
    const yakuhai = [27, 28, 29, 30, 31, 32, 33].filter(k => MJ.isYakuhaiK(k, ctx) && (c[k] >= 3 || shapes.some(m => m.t === 'k' && m.k === k))).length;
    const value = dora + yakuhai;
    let best = list[0], verdict = null, text, act;
    if (threats.length) {
      const who = this.pl.filter(o => o !== p && o.riichi).map(o => o.name).join('・');
      const safest = [...list].sort((a, b) => a.danger - b.danger || b.score - a.score)[0];
      const push = (best.s === 0 && !best.noYaku && (best.danger <= 60 || best.shape >= 4 || value >= 2)) || (best.s === 1 && value >= 3 && best.danger <= 30);
      if (push) {
        verdict = '押し';
        text = `${who}のリーチ。でもこっちも${best.s === 0 ? 'テンパイ' : '打点のある1向聴'}だから勝負！　${name(best.k)}は${dl(best.danger)}。${desc(best)}。`;
      } else {
        verdict = 'オリ';
        best = safest;
        text = `${who}のリーチ。${cur >= 1 ? `こっちは${cur}向聴で` : '待ちが悪く'}勝負は分が悪いからオリよう。${name(best.k)}は${dl(best.danger)}。`;
      }
    }
    if (verdict !== 'オリ' && ui.riichiKinds.size) {
      const rc = list.filter(r => ui.riichiKinds.has(r.k)).sort((a, b) => b.shape - a.shape)[0];
      if (rc && rc.shape > 0) {
        const tmp = { ...p, hand: p.hand.filter(x => x.id !== p.hand.find(y => y.k === rc.k).id) };
        const noYaku = this.yakuless(tmp);
        best = rc; act = 'riichi';
        text = `${verdict === '押し' ? '押し！　' : ''}${name(rc.k)}を切ってリーチしよう。待ちは残り${rc.shape}枚。${noYaku ? '役がないからリーチは必須だよ。' : '役があるからダマでもアガれるけど、リーチで打点アップ！'}`;
      }
    }
    if (!text) {
      text = `${name(best.k)}切りがおすすめ。${desc(best)}。`;
      if (best.s === 0 && best.noYaku) text += this.isMenzen(p) ? 'ツモかリーチでアガろう。' : '役がないから作り直そう。';
      const plan = shapes.length ? MJ.planOf(MJ.counts(p.hand), shapes, ctx) : null;
      if (plan) text += `（狙い：${{ yakuhai: '役牌', tanyao: 'タンヤオ', toitoi: '対々和' }[plan] || '混一色'}）`;
      if (best.s === 0 && !ui.riichiKinds.size && p.points < 1000 && this.isMenzen(p)) text += '（点棒が足りないのでリーチはできない）';
    }
    return { k: best.k, act, text, verdict, dmap: threats.length ? dmap : null, cands: cands.map(r => ({ k: r.k, s: r.s, u: r.u, shape: r.shape, danger: r.danger })), threat: threats.length > 0 };
  }
  askRon(q, t, chankan) {
    this.ui = { mode: 'ron', tile: t, adv: { text: chankan ? '槍槓でロンできるよ！' : 'ロンできるよ！　逃さないで！', act: 'ron' } };
    this.msg = chankan ? '槍槓！　ロンできます' : 'ロンできます！';
    this.render();
    return new Promise(res => { this.resolver = v => { this.msg = ''; res(v === ABORT ? false : v); }; });
  }
  askCall(q, dt, opts) {
    const b = this.bestCall(q, opts, 'strong');
    let adv;
    const names = { pon: 'ポン', chi: 'チー', minkan: 'カン' };
    if (b) {
      const pn = { yakuhai: '役牌', tanyao: 'タンヤオ', toitoi: '対々和' }[b.a.plan] || '混一色';
      adv = { act: 'call', pick: opts.indexOf(b.op), text: `${names[b.op.type]}しよう！　${pn}で役ができて、${b.a.s1 === 0 ? 'テンパイ' : b.a.s1 + '向聴'}になるよ。` };
    } else {
      const anyPlan = opts.some(op => op.type !== 'minkan' && MJ.planOf((() => { const c = MJ.counts(q.hand); op.use.forEach(u => c[u]--); return c; })(), this.meldShapes(q).concat([{ t: op.t, k: op.mk }]), this.ctxOf(q)));
      adv = { text: anyPlan ? '鳴いても手があまり進まないよ。スルーしよう。' : '鳴くと役がなくなっちゃう。スルーして門前で行こう！' };
    }
    this.ui = { mode: 'call', opts, tile: dt, adv };
    this.msg = `${MJ.kindName(dt.k)}を鳴けます`;
    this.render();
    return new Promise(res => { this.resolver = v => { this.msg = ''; res(v === ABORT || v === false ? null : opts[v]); }; });
  }
  answer(v) {
    if (!this.resolver) return;
    const r = this.resolver;
    this.resolver = null;
    this.ui = { mode: 'idle' };
    r(v);
  }
  clickTile(id) {
    const me = this.pl[0];
    if (this.ui.mode !== 'turn') return;
    const t = me.hand.find(x => x.id === id);
    if (!t) return;
    if (me.riichi && id !== me.drawnId) return;
    if (this.ui.riichiMode && !this.ui.riichiKinds.has(t.k)) return;
    if (this.ui.forbid && this.ui.forbid.has(t.k)) return;
    // スマホ向け：1回目のタップで選択、同じ牌をもう一度タップで打牌
    if (G.settings.tap2 && this.ui.sel !== id) { this.ui.sel = id; SND.se('select'); this.render(); return; }
    this.answer({ id, riichi: this.ui.riichiMode });
  }

  /* ---- AIの手番 ---- */
  async aiTurn(p, t, tc) {
    await this.wait(this.delay(p.style === 'lunatic' ? 0.7 : 0.55));
    if (t && this.evalWin(p, t, true, { rinshan: tc.rinshan })) return { tsumo: true };
    if (p.riichi) return { id: t.id };
    if (t && this.kans < 4 && this.drawsLeft > 0 && p.style !== 'weak') {
      for (const k of this.selfKanKinds(p)) {
        const c = MJ.counts(p.hand);
        const isKakan = p.melds.some(m => m.type === 'pon' && m.tiles[0].k === k);
        if (isKakan) return { kan: k };
        let sNow = 9;
        for (let d = 0; d < 34; d++) if (c[d]) { c[d]--; sNow = Math.min(sNow, MJ.shanten(c)); c[d]++; }
        c[k] -= 4;
        if (MJ.shanten(c) <= sNow) return { kan: k };
      }
    }
    const threats = this.threatsFor(p);
    const k = MJ.chooseDiscard(p.hand, {
      style: p.style, visible: this.visible(), threats, ctx: this.ctxOf(p), melds: this.meldShapes(p), forbid: p.forbid,
    });
    const tile = p.hand.find(x => x.k === k && t && x.id === t.id) || p.hand.find(x => x.k === k && !x.red) || p.hand.find(x => x.k === k);
    const c = MJ.counts(p.hand);
    c[k]--;
    let riichi = false;
    if (t && p.style !== 'weak' && this.isMenzen(p) && p.points >= 1000 && this.drawsLeft >= this.n && MJ.shanten(c) === 0 && MJ.waits(c).length) riichi = true;
    if (threats.length && !riichi) this.setExpr(p, 'd'); else if (!p.riichi && !riichi) this.setExpr(p, 'n');
    return { id: tile.id, riichi };
  }

  /* ---- 和了・流局 ---- */
  async win(wi, li, t, f = {}) {
    const w = this.pl[wi];
    const tsumo = li === null;
    const r = this.evalWin(w, t, tsumo, f);
    const tiles = tsumo ? w.hand.filter(x => x.id !== t.id) : w.hand.slice();
    const wd = wi === this.dealer;
    const d = new Array(this.n).fill(0);
    const hb = this.honba;
    if (!tsumo || this.n === 2) {
      const pay = MJ.ronPoints(r.base, wd) + 300 * hb;
      const payer = tsumo ? 1 - wi : li;
      d[payer] -= pay; d[wi] += pay;
    } else {
      for (const o of this.pl) {
        if (o.i === wi) continue;
        const pay = MJ.ceil100(r.base * (wd || o.i === this.dealer ? 2 : 1)) + 100 * hb;
        d[o.i] -= pay; d[wi] += pay;
      }
    }
    const handPts = d[wi];
    d[wi] += this.kyotaku * 1000;
    this.kyotaku = 0;
    this.pl.forEach((p, i) => { p.points += d[i]; });
    this.setExpr(w, 'h');
    for (const p of this.pl) if (p !== w) this.setExpr(p, p.i === li ? 'd' : 's');
    w.reveal = true;
    SND.se(w.human ? 'win' : 'lose');
    this.say(w, 'win');
    if (li !== null) this.say(this.pl[li], 'hit');
    this.ui = { mode: 'idle' };
    this.msg = `${w.name}の${tsumo ? 'ツモ' : 'ロン'}！`;
    this.render();
    await this.wait(this.delay(0.9));
    const ura = w.riichi ? `<span>　裏 </span>${this.uraInds.map(x => TILE.html(x)).join('')}` : '';
    const scoreLine = r.yakuman ? `<span class="big">${r.label}</span>` : `${r.han}翻 ${r.fu}符 ${r.label ? `<b>${r.label}</b>` : ''}`;
    await modal(`
      <h3>${esc(w.name)}の${tsumo ? 'ツモ' : 'ロン'}！</h3>
      <div class="whand">${tiles.map(x => TILE.html(x)).join('')}${TILE.html(t, 'win')}${w.melds.length ? `<span class="wm">${w.melds.map(m => this.meldHtml(m)).join('')}</span>` : ''}</div>
      <div class="whand" style="--tw:clamp(16px,3.8vw,24px)"><span>ドラ表示 </span>${this.doraInds.map(x => TILE.html(x)).join('')}${ura}</div>
      <ul class="yk">${r.yaku.map(y => `<li>${esc(y.name)}<span>${typeof y.han === 'number' ? y.han + '翻' : y.han}</span></li>`).join('')}</ul>
      <p>${scoreLine}　<span class="big">${handPts.toLocaleString()}点</span></p>
      ${this.deltaTable(d)}`, [{ t: '次へ', v: true, main: true }]);
    this.check();
    if (wd) this.honba++; else this.honba = 0;
    return { renchan: wd, win: true };
  }
  deltaTable(d) {
    return `<table class="dl">${this.pl.map((p, i) => `<tr><td>${esc(p.name)}</td><td class="n ${d[i] > 0 ? 'plus' : d[i] < 0 ? 'minus' : ''}">${d[i] > 0 ? '+' : ''}${d[i].toLocaleString()}</td><td class="n">${p.points.toLocaleString()}点</td></tr>`).join('')}</table>`;
  }
  async ryukyoku() {
    const n = this.n;
    const ten = this.pl.map(p => MJ.shanten(MJ.counts(p.hand)) === 0);
    const nt = ten.filter(Boolean).length;
    const d = new Array(n).fill(0);
    if (!this.b.oneHand && nt > 0 && nt < n) {
      const pool = n === 2 ? 1000 : 2000;
      ten.forEach((tp, i) => { d[i] = tp ? pool / nt : -pool / (n - nt); });
    }
    this.pl.forEach((p, i) => { p.points += d[i]; p.reveal = ten[i]; });
    this.msg = '流局';
    SND.se('draw');
    this.ui = { mode: 'idle' };
    this.render();
    await this.wait(this.delay(0.6));
    await modal(`<h3>流局</h3><p>${this.pl.map((p, i) => `${esc(p.name)}：${ten[i] ? 'テンパイ' : 'ノーテン'}`).join('　')}</p>
      ${this.b.oneHand ? '<p>一局勝負なので、やり直します。</p>' : `<p style="font-size:14px;color:var(--muted)">流局時はノーテンの人がテンパイの人に${n === 2 ? '1000' : '計2000'}点を払います。</p>`}${this.deltaTable(d)}`, [{ t: '次へ', v: true, main: true }]);
    this.check();
    this.honba++;
    return { renchan: ten[this.dealer], win: false };
  }
  async finish() {
    const rk = this.ranking();
    const clear = rk.indexOf(0) < this.n - 1;
    SND.se(clear ? 'win' : 'lose');
    // AIナビを使った対局の回数（5回で裏ボス出現）
    if (this.naviUsed && G.save) { G.save.navi = (G.save.navi || 0) + 1; store(); this.kanaNotice = G.save.navi === 5; }
    this.ui = { mode: 'idle' };
    this.msg = '対局終了';
    this.render();
    await modal(`<h3>${clear ? 'クリア！' : 'アウト……'}</h3>
      <p>${this.n === 2 ? (clear ? '勝利しました。' : '点数で負けてしまいました。') : (clear ? '最下位を回避しました。' : '最下位になってしまいました。')}</p>
      <table class="dl">${rk.map((i, r) => { const p = this.pl[i]; return `<tr><td>${r + 1}位</td><td>${esc(p.name)}</td><td class="n">${p.points.toLocaleString()}点</td></tr>`; }).join('')}</table>`,
    [{ t: 'つづける', v: true, main: true }]);
    if (this.kanaNotice) await modal(`<h3>……ピコーン</h3><div class="kn">${face('kanatarou', 'g')}<p>「AIナビ、5回も使ってくれたね。データはそろったよ。<br>最終ステージで待ってるね」</p></div>`);
    return { clear };
  }

  /* ---- 描画 ---- */
  meldHtml(m) {
    let html;
    if (m.type === 'ankan') html = m.tiles.map((t, i) => (i === 0 || i === 3) ? TILE.back() : TILE.html(t)).join('');
    else html = m.tiles.map(t => TILE.html(t, t.id === m.called ? 'rr' : (t.id === m.added ? 'add' : ''))).join('');
    return `<span class="meld">${html}</span>`;
  }
  render() {
    const me = this.pl[0];
    const ui = this.ui;
    const opps = this.pl.slice(1);
    const seat = i => WIND[this.seatWind(i) - 27] + (i === this.dealer ? '親' : '');
    const boost = this.boost.draw || this.boost.deal;
    // ---- 上部（1行・はみ出さない） ----
    $('#bt-top').innerHTML = `<b class="b2-rd">${this.roundLabel()}</b>
      <span class="b2-sub">${this.honba}本場${this.kyotaku ? `・供託${this.kyotaku}` : ''}</span>
      <span class="b2-dora">ドラ${this.doraInds ? this.doraInds.map(x => TILE.html(x)).join('') : ''}</span>
      <span class="b2-left">残${this.drawsLeft ?? 0}</span>${boost ? '<span class="b2-boost">UP</span>' : ''}
      <button class="b2-ib ${G.settings.navi ? 'on' : ''}" id="bt-navi" aria-pressed="${G.settings.navi}" title="AIナビ">ナビ</button>
      <button class="b2-ib" id="bt-quit" aria-label="メニュー"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>`;
    // ---- 相手（コンパクトな札） ----
    const meldsHtml = p => p.melds.length ? `<span class="melds">${p.melds.map(m => this.meldHtml(m)).join('')}</span>` : '';
    $('#bt-opps').innerHTML = opps.map(p => {
      const bub = p.bubble && Date.now() < p.bubble.until ? p.bubble.text : '';
      if (p.bubble) p.bubble.fresh = false;
      return `<div class="b2-opp ${this.turn === p.i ? 'on' : ''}">
        <span class="b2-face">${face(p.id, p.expr, p.variant)}</span>
        <div class="b2-oi"><b>${esc(p.name)}</b><span class="b2-seat">${seat(p.i)}</span><span class="pts">${p.points.toLocaleString()}</span></div>
        <div class="b2-os">${p.riichi ? '<span class="rb">リーチ</span>' : ''}${bub ? `<span class="b2-bub">${esc(bub)}</span>` : p.reveal ? `<span class="b2-rev">${p.hand.map(x => TILE.html(x)).join('')}</span>` : `<span class="b2-hc">手牌${p.hand.length}</span>`}${meldsHtml(p)}</div>
      </div>`;
    }).join('');
    // ---- 卓（捨て牌） ----
    const pond = p => p.disc.filter(d => !d.c).map(d => TILE.html(d.t, (d.r ? 'rr ' : '') + (this.lastDiscard && this.lastDiscard.id === d.t.id ? 'last' : ''))).join('');
    $('#bt-mid').className = `b2-table n${this.n}`;
    $('#bt-mid').innerHTML = `<div class="b2-ponds">${opps.map(p => `<div class="b2-pond opp"><small>${esc(p.name)}</small><div class="pond">${pond(p)}</div></div>`).join('')}</div>
      <div class="b2-center">${this.msg ? `<span class="b2-msg">${esc(this.msg)}</span>` : ''}</div>
      <div class="b2-pond mine"><div class="pond">${pond(me)}</div></div>
      <div class="b2-stand">${opps.map(p => CharArt.svg(p.id, p.expr, p.variant)).join('')}</div>`;
    // ---- 自分 ----
    const drawn = me.hand.find(x => x.id === me.drawnId);
    const rest = me.hand.filter(x => x.id !== me.drawnId);
    let recId = null;
    if (ui.mode === 'turn' && ui.adv && ui.adv.k !== undefined) {
      const cand = me.hand.filter(x => x.k === ui.adv.k);
      const pick = cand.find(x => x.id === me.drawnId) || cand.find(x => !x.red) || cand[0];
      recId = pick && pick.id;
    }
    const tileCls = t => {
      let c = '';
      if (ui.mode === 'turn') {
        if (me.riichi && t.id !== me.drawnId) c += ' dim';
        if (ui.riichiMode && !ui.riichiKinds.has(t.k)) c += ' dim';
        if (ui.forbid && ui.forbid.has(t.k)) c += ' dim';
        if (!me.riichi && ui.tp && ui.tp.has(t.k)) c += ' tp';
        if (G.settings.navi && t.id === recId) c += ' rec';
        if (ui.sel === t.id) c += ' sel';
        if (G.settings.navi && ui.adv && ui.adv.dmap && ui.adv.dmap[t.k] !== undefined) { const d = ui.adv.dmap[t.k]; c += d <= 0 ? ' dg0' : d <= 45 ? ' dg1' : d <= 75 ? ' dg2' : ' dg3'; }
      }
      return c;
    };
    const handHtml = rest.map(t => TILE.html(t, tileCls(t), `data-id="${t.id}" tabindex="0"`)).join('') + (drawn ? TILE.html(drawn, 'drawn' + tileCls(drawn), `data-id="${drawn.id}" tabindex="0"`) : '');
    let info = '';
    if (me.hand.length) {
      const c = MJ.counts(me.hand);
      if (me.hand.length % 3 === 1) {
        const s = MJ.shanten(c);
        if (s === 0) {
          const w = MJ.waits(c);
          info = `待ち${w.map(k => TILE.kindHtml(k)).join('')}`;
          if (this.furiten(me)) info += '<span class="rb">フリテン</span>';
          else if (!me.riichi && this.yakuless(me)) info += `<span class="rb nb2">${this.isMenzen(me) ? 'ロン役なし' : '役なし'}</span>`;
        } else info = `${s}向聴`;
      } else if (G.settings.assist) {
        const s = MJ.shanten(c);
        info = s === -1 ? 'アガリ形' : s === 0 ? '●で聴牌' : `${s}向聴`;
      }
    }
    let acts = '', hint = '';
    const names = { pon: 'ポン', chi: 'チー', minkan: 'カン' };
    if (ui.mode === 'turn') {
      if (ui.canTsumo) acts += `<button class="b2-act go" data-a="tsumo">ツモ</button>`;
      if (ui.riichiKinds && ui.riichiKinds.size && !me.riichi) acts += ui.riichiMode ? `<button class="b2-act" data-a="riichi-off">取消</button>` : `<button class="b2-act go" data-a="riichi">リーチ</button>`;
      for (const k of ui.kanKinds || []) acts += `<button class="b2-act" data-a="kan" data-k="${k}">カン${TILE.kindHtml(k, 'mini')}</button>`;
      if (me.riichi && ui.canTsumo) acts += `<button class="b2-act" data-a="skip">ツモ切り</button>`;
      const selT = ui.sel !== undefined ? me.hand.find(x => x.id === ui.sel) : null;
      hint = ui.riichiMode ? '宣言牌を選ぶ' : selT && G.settings.tap2 ? `${MJ.kindName(selT.k)}：もう一度タップで切る` : ui.forbid ? '喰い替えの牌は切れません' : G.settings.tap2 ? 'タップで選択→もう一度で切る' : '捨てる牌をタップ';
    } else if (ui.mode === 'ron') {
      acts = `<button class="b2-act go" data-a="ron">ロン</button><button class="b2-act" data-a="pass">見逃す</button>`;
    } else if (ui.mode === 'call') {
      acts = ui.opts.map((op, i) => `<button class="b2-act ${G.settings.navi && ui.adv && ui.adv.pick === i ? 'go' : ''}" data-a="call" data-i="${i}">${names[op.type]}${op.use.map(k => TILE.kindHtml(k, 'mini')).join('')}</button>`).join('') + `<button class="b2-act" data-a="nocall">スルー</button>`;
    } else if (ui.mode === 'auto') hint = 'リーチ中：自動でツモ切り';
    else hint = this.turn === 0 || !this.pl[this.turn] ? "" : `${this.pl[this.turn].name}の番`;
    // ナビ：1〜2行の帯。タップで詳細
    const adv = G.settings.navi && ui.adv && (ui.mode === 'turn' || ui.mode === 'ron' || ui.mode === 'call') ? ui.adv : null;
    const navi = adv ? `<button class="b2-navi ${this.naviOpen ? 'open' : ''}" data-a="navi-more"><span class="nf">${face('kanatarou', adv.act ? 'h' : 'n')}</span>${adv.verdict ? `<span class="vd ${adv.verdict === '押し' ? 'push' : 'fold'}">${adv.verdict}</span>` : ''}${adv.k !== undefined ? TILE.kindHtml(adv.k) : ''}<span class="nt">${esc(adv.text)}</span>${this.naviOpen && adv.cands && adv.cands.length > 1 ? `<span class="cands">${adv.cands.map((r, i) => `<span class="cand">${i + 1}. ${TILE.kindHtml(r.k)}${r.s === 0 ? `待${r.shape}` : `${r.s}向 受${r.u}`}${adv.threat ? ` 危${r.danger}` : ''}</span>`).join('')}</span>` : ''}</button>` : '';
    $('#bt-me').className = 'b2-me' + (this.turn === 0 ? ' on' : '');
    $('#bt-me').innerHTML = `<div class="b2-bar"><b>${esc(me.name)}</b><span class="b2-seat">${seat(0)}</span><span class="pts">${me.points.toLocaleString()}</span>${me.riichi ? '<span class="rb">リーチ</span>' : ''}<span class="info">${info}</span></div>
      ${navi}
      <div class="b2-acts">${acts}${hint ? `<span class="b2-hint">${esc(hint)}</span>` : ''}</div>
      ${me.melds.length ? `<div class="mymelds">${meldsHtml(me)}</div>` : ''}
      <div class="hand ${ui.mode === 'turn' ? '' : 'wait'}">${handHtml}</div>`;
  }
}

let M = null;
function bindBattle() {
  $('#scr-battle').addEventListener('click', async e => {
    if (!M) return;
    const tile = e.target.closest('.hand .tile');
    if (tile) { M.clickTile(+tile.dataset.id); return; }
    const a = e.target.closest('[data-a]');
    if (a) {
      const v = a.dataset.a;
      if (v === 'tsumo') M.answer({ tsumo: true });
      else if (v === 'skip') M.answer({ id: M.pl[0].drawnId });
      else if (v === 'riichi') { M.ui.riichiMode = true; M.render(); }
      else if (v === 'riichi-off') { M.ui.riichiMode = false; M.render(); }
      else if (v === 'kan') M.answer({ kan: +a.dataset.k });
      else if (v === 'ron') M.answer(true);
      else if (v === 'pass') M.answer(false);
      else if (v === 'call') M.answer(+a.dataset.i);
      else if (v === 'nocall') M.answer(false);
      else if (v === 'navi-more') { M.naviOpen = !M.naviOpen; M.render(); }
      return;
    }
    if (e.target.closest('#bt-navi')) {
      G.settings.navi = !G.settings.navi;
      if (G.settings.navi) M.naviUsed = true;
      store();
      M.render();
      return;
    }
    if (e.target.closest('#bt-quit')) {
      const m = M;
      m.paused = true;
      const r = await modal(`<h3>メニュー</h3>${m.b.rule ? `<p><b>特別ルール</b><br>${esc(m.b.rule)}</p>` : ''}${m.boost.draw || m.boost.deal ? `<p>使用中：${m.boost.draw ? 'ツモ運アップ' : ''}${m.boost.draw && m.boost.deal ? '・' : ''}${m.boost.deal ? '好配牌' : ''}</p>` : ''}<p><small>「マップに戻る」を選ぶと、この対局の結果は残りません。</small></p>`,
        [{ t: 'マップに戻る', v: 'quit' }, { t: 'サウンド', v: 'snd' }, { t: '対局を続ける', v: false, main: true }]);
      m.paused = false;
      if (r === 'snd') { await soundMenu(); return; }
      if (r === 'quit' && m === M) {
        const ok = await modal('<h3>対局をやめますか？</h3>', [{ t: 'やめない', v: false }, { t: 'マップに戻る', v: true, main: true }]);
        if (ok && m === M) M.abort();
      }
    }
  });
  $('#scr-battle').addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.hand .tile') && M) { e.preventDefault(); M.clickTile(+e.target.dataset.id); }
  });
}

