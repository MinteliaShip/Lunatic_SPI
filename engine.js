/* ===== 麻雀エンジン（門前のみ・2〜3人打ち） ===== */
const MJ = (() => {
  const SUITS = ['m', 'p', 's'];
  const HONOR_NAMES = ['東', '南', '西', '北', '白', '發', '中'];
  const isHonor = k => k >= 27;
  const isTerm = k => k < 27 && (k % 9 === 0 || k % 9 === 8);
  const isYaochu = k => isHonor(k) || isTerm(k);
  const isDragon = k => k >= 31;
  const isWind = k => k >= 27 && k <= 30;
  const GREEN = new Set([19, 20, 21, 23, 25, 32]);

  function kindName(k) {
    if (k >= 27) return HONOR_NAMES[k - 27];
    const n = (k % 9) + 1;
    const kan = ['一', '二', '三', '四', '五', '六', '七', '八', '九'][n - 1];
    return ['m', 'p', 's'][Math.floor(k / 9)] === 'm' ? kan + '萬' : (k < 18 ? n + '筒' : n + '索');
  }

  function makeWall(aka = true) {
    const w = [];
    let id = 0;
    for (let k = 0; k < 34; k++) {
      for (let i = 0; i < 4; i++) {
        const red = aka && k < 27 && k % 9 === 4 && i === 0;
        w.push({ id: id++, k, red });
      }
    }
    for (let i = w.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [w[i], w[j]] = [w[j], w[i]];
    }
    return w;
  }

  function counts(tiles) {
    const c = new Array(34).fill(0);
    for (const t of tiles) c[typeof t === 'number' ? t : t.k]++;
    return c;
  }

  function sortTiles(ts) {
    return ts.sort((a, b) => a.k - b.k || (b.red ? 1 : 0) - (a.red ? 1 : 0) || a.id - b.id);
  }

  function doraFromIndicator(k) {
    if (k < 27) return Math.floor(k / 9) * 9 + ((k % 9) + 1) % 9;
    if (k <= 30) return 27 + ((k - 27 + 1) % 4);
    return 31 + ((k - 31 + 1) % 3);
  }

  /* ---- シャンテン ---- */
  function shantenStd(c) {
    let best = 8;
    let total = 0;
    for (let i = 0; i < 34; i++) total += c[i];
    const need = Math.floor(total / 3); // 面子数（13/14枚なら4）
    const dfs = (i, m, t, p) => {
      while (i < 34 && c[i] === 0) i++;
      if (i >= 34) {
        const tt = Math.min(t, need - m);
        const s = need * 2 - 2 * m - tt - p;
        if (s < best) best = s;
        return;
      }
      // 上界による枝刈り
      if (c[i] >= 3) { c[i] -= 3; dfs(i, m + 1, t, p); c[i] += 3; }
      if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) {
        c[i]--; c[i + 1]--; c[i + 2]--; dfs(i, m + 1, t, p); c[i]++; c[i + 1]++; c[i + 2]++;
      }
      if (c[i] >= 2) {
        c[i] -= 2;
        if (p === 0) dfs(i, m, t, 1);
        if (m + t < need) dfs(i, m, t + 1, p);
        c[i] += 2;
      }
      if (m + t < need && i < 27) {
        if (i % 9 <= 7 && c[i + 1]) { c[i]--; c[i + 1]--; dfs(i, m, t + 1, p); c[i]++; c[i + 1]++; }
        if (i % 9 <= 6 && c[i + 2]) { c[i]--; c[i + 2]--; dfs(i, m, t + 1, p); c[i]++; c[i + 2]++; }
      }
      c[i]--; dfs(i, m, t, p); c[i]++;
    };
    dfs(0, 0, 0, 0);
    return best;
  }
  function shantenChiitoi(c) {
    let pairs = 0, kinds = 0;
    for (let i = 0; i < 34; i++) { if (c[i] >= 1) kinds++; if (c[i] >= 2) pairs++; }
    return 6 - pairs + Math.max(0, 7 - kinds);
  }
  function shantenKokushi(c) {
    let u = 0, pair = 0;
    for (let i = 0; i < 34; i++) if (isYaochu(i) && c[i] > 0) { u++; if (c[i] >= 2) pair = 1; }
    return 13 - u - pair;
  }
  const total = c => { let t = 0; for (let i = 0; i < 34; i++) t += c[i]; return t; };
  // 副露があると手牌が13枚未満になるので、そのときは通常形のみ
  function shanten(c) {
    const s = shantenStd(c);
    if (total(c) < 13) return s;
    return Math.min(s, shantenChiitoi(c), shantenKokushi(c));
  }
  function isAgari(c) { return shanten(c) === -1; }
  function waits(c13) {
    const r = [];
    for (let k = 0; k < 34; k++) {
      if (c13[k] >= 4) continue;
      c13[k]++;
      if (isAgari(c13)) r.push(k);
      c13[k]--;
    }
    return r;
  }

  /* ---- 面子分解（手牌部分） ---- */
  function decompose(c) {
    const need = (total(c) - 2) / 3;
    const res = [];
    const melds = [];
    const rec = (i) => {
      while (i < 34 && c[i] === 0) i++;
      if (i >= 34) { if (melds.length === need) res.push(melds.slice()); return; }
      if (c[i] >= 3) { c[i] -= 3; melds.push({ t: 'k', k: i }); rec(i); melds.pop(); c[i] += 3; }
      if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) {
        c[i]--; c[i + 1]--; c[i + 2]--; melds.push({ t: 's', k: i }); rec(i); melds.pop(); c[i]++; c[i + 1]++; c[i + 2]++;
      }
    };
    const out = [];
    for (let p = 0; p < 34; p++) {
      if (c[p] < 2) continue;
      c[p] -= 2;
      res.length = 0;
      rec(0);
      for (const m of res) out.push({ pair: p, melds: m });
      c[p] += 2;
    }
    return out;
  }

  /* ---- 役判定・点数 ---- */
  function ceil100(x) { return Math.ceil(x / 100) * 100; }
  function limitInfo(han, fu, yakumanCount) {
    if (yakumanCount > 0) return { base: 8000 * yakumanCount, label: yakumanCount > 1 ? (yakumanCount + '倍役満') : '役満' };
    if (han >= 13) return { base: 8000, label: '数え役満' };
    if (han >= 11) return { base: 6000, label: '三倍満' };
    if (han >= 8) return { base: 4000, label: '倍満' };
    if (han >= 6) return { base: 3000, label: '跳満' };
    const base = fu * Math.pow(2, han + 2);
    if (han >= 5 || base >= 2000) return { base: 2000, label: '満貫' };
    return { base, label: '' };
  }

  /*
   ctx: { c: 手牌（和了牌込み）のcounts, melds: [{t:'s'|'k', k, open, kan}],
          allC: 副露込み全牌のcounts（槓子は4枚）, winKind, tsumo,
          riichi, doubleRiichi, ippatsu, haitei, houtei, rinshan, chankan, tenhou, chiihou,
          seatWind, roundWind, dora:[kinds], ura:[kinds], red:n }
  */
  function evaluate(ctx) {
    const c = ctx.c;
    const fixed = ctx.melds || [];
    const menzen = !fixed.some(m => m.open);
    const allC = ctx.allC || c;
    const K = (a, b) => menzen ? a : b; // 食い下がり
    const situ = [];
    if (ctx.doubleRiichi) situ.push(['ダブル立直', 2]);
    else if (ctx.riichi) situ.push(['立直', 1]);
    if (ctx.ippatsu) situ.push(['一発', 1]);
    if (ctx.tsumo && menzen) situ.push(['門前清自摸和', 1]);
    if (ctx.rinshan) situ.push(['嶺上開花', 1]);
    if (ctx.chankan) situ.push(['槍槓', 1]);
    if (ctx.haitei && ctx.tsumo && !ctx.rinshan) situ.push(['海底摸月', 1]);
    if (ctx.houtei && !ctx.tsumo) situ.push(['河底撈魚', 1]);

    const all = [];
    for (let i = 0; i < 34; i++) for (let j = 0; j < allC[i]; j++) all.push(i);
    const allYaochu = all.every(isYaochu);
    const allHonor = all.every(isHonor);
    const allSimple = all.every(k => !isYaochu(k));
    const suitsUsed = new Set(all.filter(k => k < 27).map(k => Math.floor(k / 9)));
    const hasHonor = all.some(isHonor);
    const allGreen = all.every(k => GREEN.has(k));
    const allTerm = all.every(isTerm);

    const commonYakuman = [];
    if (ctx.tenhou) commonYakuman.push(['天和', 1]);
    if (ctx.chiihou) commonYakuman.push(['地和', 1]);
    if (allHonor) commonYakuman.push(['字一色', 1]);
    if (allGreen) commonYakuman.push(['緑一色', 1]);
    if (allTerm) commonYakuman.push(['清老頭', 1]);

    const flushYaku = () => {
      if (suitsUsed.size === 1 && !hasHonor) return [['清一色', K(6, 5)]];
      if (suitsUsed.size === 1 && hasHonor) return [['混一色', K(3, 2)]];
      return [];
    };
    const doraCount = () => {
      let d = 0; for (const k of ctx.dora) d += allC[k];
      let u = 0; if (ctx.riichi || ctx.doubleRiichi) for (const k of ctx.ura) u += allC[k];
      return { d, u, r: ctx.red || 0 };
    };
    const finalize = (yaku, yakuman, fu) => {
      if (yakuman.length) {
        const n = yakuman.reduce((a, b) => a + b[1], 0);
        return { yaku: yakuman.map(([n2, v]) => ({ name: n2, han: v > 1 ? 'ダブル役満' : '役満' })), han: 13 * n, fu, yakuman: n, ...limitInfo(13 * n, fu, n) };
      }
      if (!yaku.length) return null;
      const dc = doraCount();
      const list = yaku.map(([n2, h]) => ({ name: n2, han: h }));
      if (dc.d) list.push({ name: 'ドラ', han: dc.d });
      if (dc.u) list.push({ name: '裏ドラ', han: dc.u });
      if (dc.r) list.push({ name: '赤ドラ', han: dc.r });
      const han = list.reduce((a, b) => a + b.han, 0);
      return { yaku: list, han, fu, yakuman: 0, ...limitInfo(han, fu, 0) };
    };

    const cands = [];
    if (fixed.length === 0) {
      if (total(c) === 14 && shantenKokushi(c) === -1) {
        cands.push(finalize([], [['国士無双', c[ctx.winKind] === 2 ? 2 : 1], ...commonYakuman.filter(v => v[0] === '天和' || v[0] === '地和')], 0));
      }
      let pairCount = 0;
      for (let i = 0; i < 34; i++) if (c[i] === 2) pairCount++;
      if (pairCount === 7) {
        const y = situ.slice();
        y.push(['七対子', 2]);
        if (allSimple) y.push(['断么九', 1]);
        if (allYaochu) y.push(['混老頭', 2]);
        y.push(...flushYaku());
        cands.push(finalize(y, commonYakuman.slice(), 25));
      }
    }

    for (const d of decompose(c.slice())) {
      const positions = [];
      d.melds.forEach((m, i) => {
        if (m.t === 'k' && m.k === ctx.winKind) positions.push({ i, w: 'shanpon' });
        if (m.t === 's' && ctx.winKind >= m.k && ctx.winKind <= m.k + 2) {
          const pos = ctx.winKind - m.k;
          let w = 'ryanmen';
          if (pos === 1) w = 'kanchan';
          else if (pos === 0 && m.k % 9 === 6) w = 'penchan';
          else if (pos === 2 && m.k % 9 === 0) w = 'penchan';
          positions.push({ i, w });
        }
      });
      if (d.pair === ctx.winKind) positions.push({ i: -1, w: 'tanki' });
      for (const pos of positions) {
        // 手牌の面子 + 副露面子
        const ms = d.melds.map((m, i) => ({ t: m.t, k: m.k, open: !ctx.tsumo && pos.w === 'shanpon' && i === pos.i, kan: false }))
          .concat(fixed.map(m => ({ t: m.t, k: m.k, open: !!m.open, kan: !!m.kan })));
        const shun = ms.filter(m => m.t === 's');
        const kou = ms.filter(m => m.t === 'k');
        const ankou = kou.filter(m => !m.open).length;
        const kans = kou.filter(m => m.kan).length;
        const yakuhaiPair = isDragon(d.pair) || d.pair === ctx.roundWind || d.pair === ctx.seatWind;
        const y = situ.slice();
        const ym = commonYakuman.slice();
        const dragonKou = kou.filter(m => isDragon(m.k)).length;
        const windKou = kou.filter(m => isWind(m.k)).length;
        if (ankou === 4) ym.push(['四暗刻', pos.w === 'tanki' ? 2 : 1]);
        if (kans === 4) ym.push(['四槓子', 1]);
        if (dragonKou === 3) ym.push(['大三元', 1]);
        if (windKou === 4) ym.push(['大四喜', 2]);
        else if (windKou === 3 && isWind(d.pair)) ym.push(['小四喜', 1]);
        if (fixed.length === 0 && suitsUsed.size === 1 && !hasHonor) {
          const s = [...suitsUsed][0] * 9;
          const base = [3, 1, 1, 1, 1, 1, 1, 1, 3];
          let ok = true;
          for (let n = 0; n < 9; n++) if (c[s + n] < base[n]) ok = false;
          if (ok) ym.push(['九蓮宝燈', c[ctx.winKind] === 2 || c[ctx.winKind] === 4 ? 2 : 1]);
        }
        const pinfu = menzen && shun.length === 4 && !yakuhaiPair && pos.w === 'ryanmen';
        if (pinfu) y.push(['平和', 1]);
        if (allSimple) y.push(['断么九', 1]);
        if (menzen) {
          const sc = {};
          shun.forEach(m => { sc[m.k] = (sc[m.k] || 0) + 1; });
          let peiko = 0;
          Object.values(sc).forEach(v => { peiko += Math.floor(v / 2); });
          if (peiko === 2) y.push(['二盃口', 3]);
          else if (peiko === 1) y.push(['一盃口', 1]);
        }
        kou.forEach(m => {
          if (m.k === 31) y.push(['役牌 白', 1]);
          if (m.k === 32) y.push(['役牌 發', 1]);
          if (m.k === 33) y.push(['役牌 中', 1]);
          if (m.k === ctx.roundWind) y.push(['場風 ' + HONOR_NAMES[m.k - 27], 1]);
          if (m.k === ctx.seatWind) y.push(['自風 ' + HONOR_NAMES[m.k - 27], 1]);
        });
        for (let n = 0; n < 7; n++) {
          if (shun.some(m => m.k === n) && shun.some(m => m.k === n + 9) && shun.some(m => m.k === n + 18)) { y.push(['三色同順', K(2, 1)]); break; }
        }
        for (let s = 0; s < 3; s++) {
          if ([0, 3, 6].every(o => shun.some(m => m.k === s * 9 + o))) { y.push(['一気通貫', K(2, 1)]); break; }
        }
        for (let n = 0; n < 9; n++) {
          if ([0, 9, 18].every(o => kou.some(m => m.k === n + o))) { y.push(['三色同刻', 2]); break; }
        }
        const meldYao = m => m.t === 'k' ? isYaochu(m.k) : (m.k % 9 === 0 || m.k % 9 === 6);
        if (shun.length > 0 && ms.every(meldYao) && isYaochu(d.pair)) {
          if (hasHonor) y.push(['混全帯么九', K(2, 1)]); else y.push(['純全帯么九', K(3, 2)]);
        }
        if (kou.length === 4) y.push(['対々和', 2]);
        if (ankou === 3) y.push(['三暗刻', 2]);
        if (kans === 3) y.push(['三槓子', 2]);
        if (allYaochu && !allHonor && !allTerm) y.push(['混老頭', 2]);
        if (dragonKou === 2 && isDragon(d.pair)) y.push(['小三元', 2]);
        y.push(...flushYaku());

        let fu;
        if (pinfu) fu = ctx.tsumo ? 20 : 30;
        else {
          fu = 20;
          if (menzen && !ctx.tsumo) fu += 10;
          if (ctx.tsumo) fu += 2;
          kou.forEach(m => {
            let v = isYaochu(m.k) ? 4 : 2;
            if (!m.open) v *= 2;
            if (m.kan) v *= 4;
            fu += v;
          });
          if (isDragon(d.pair)) fu += 2;
          if (d.pair === ctx.roundWind) fu += 2;
          if (d.pair === ctx.seatWind) fu += 2;
          if (pos.w === 'kanchan' || pos.w === 'penchan' || pos.w === 'tanki') fu += 2;
          fu = Math.ceil(fu / 10) * 10;
          if (fu < 30) fu = 30; // 鳴き平和形のロン・ツモ
        }
        cands.push(finalize(y, ym, fu));
      }
    }
    let best = null;
    for (const r of cands) {
      if (!r) continue;
      if (!best || r.base > best.base || (r.base === best.base && r.han > best.han)) best = r;
    }
    return best;
  }
  function ronPoints(base, dealer) { return ceil100(base * (dealer ? 6 : 4)); }

  /* ---- AI ---- */
  const isYakuhaiK = (k, ctx) => isDragon(k) || k === ctx.seatWind || k === ctx.roundWind;
  function ukeire(c13, visible) {
    const s0 = shanten(c13);
    let n = 0;
    for (let k = 0; k < 34; k++) {
      const rem = Math.max(0, 4 - visible[k] - c13[k]);
      if (!rem) continue;
      c13[k]++;
      if (shanten(c13) < s0) n += rem;
      c13[k]--;
    }
    return n;
  }
  function tileValue(k, ctx, c) {
    let v;
    if (isHonor(k)) {
      v = isYakuhaiK(k, ctx) ? (c && c[k] >= 2 ? 9 : 3) : 1;
    } else {
      const n = k % 9;
      v = (n === 0 || n === 8) ? 2 : (n === 1 || n === 7) ? 4 : 5;
    }
    if (ctx.dora && ctx.dora.includes(k)) v += 4;
    return v;
  }
  function safety(k, riichiDiscards, visible) {
    if (riichiDiscards.has(k)) return 100;
    if (isHonor(k)) return 60 + visible[k] * 10;
    const n = k % 9, b = k - n;
    const suji = (x) => x >= 0 && x <= 8 && riichiDiscards.has(b + x);
    if (n <= 2) { if (suji(n + 3)) return 55; }
    else if (n >= 6) { if (suji(n - 3)) return 55; }
    else if (suji(n - 3) && suji(n + 3)) return 50;
    else if (suji(n - 3) || suji(n + 3)) return 30;
    return isTerm(k) ? 25 : 5;
  }
  /* 副露手の役の見込み。melds: [{t,k}] */
  function planOf(c, melds, ctx) {
    if (melds.some(m => m.t === 'k' && isYakuhaiK(m.k, ctx))) return 'yakuhai';
    for (let k = 27; k < 34; k++) if (isYakuhaiK(k, ctx) && c[k] >= 3) return 'yakuhai';
    const meldSimple = m => m.t === 'k' ? !isYaochu(m.k) : (m.k % 9 >= 1 && m.k % 9 <= 5);
    if (melds.every(meldSimple)) {
      let yao = 0; for (let k = 0; k < 34; k++) if (isYaochu(k)) yao += c[k];
      if (yao <= 2) return 'tanyao';
    }
    for (let s = 0; s < 3; s++) {
      const inSuit = k => k >= 27 || Math.floor(k / 9) === s;
      if (!melds.every(m => inSuit(m.k))) continue;
      let off = 0; for (let k = 0; k < 27; k++) if (!inSuit(k)) off += c[k];
      if (off <= 3) return 'honitsu' + s;
    }
    if (melds.every(m => m.t === 'k')) {
      let pairs = 0; for (let k = 0; k < 34; k++) if (c[k] >= 2) pairs++;
      if (pairs >= 4) return 'toitoi';
    }
    return null;
  }
  /*
   鳴くかどうか。hand: 手牌タイル, melds: 既存副露[{t,k}], call: {type:'pon'|'chi', k, use:[k1,k2], t:'k'|'s', mk}
   戻り値：{plan, s0, s1} もしくは null
  */
  function callAdvice(hand, melds, call, style, ctx) {
    if (style === 'weak') return null;
    const c = counts(hand);
    const s0 = shanten(c);
    for (const u of call.use) c[u]--;
    const nm = melds.concat([{ t: call.t, k: call.mk }]);
    const plan = planOf(c, nm, ctx);
    if (!plan) return null;
    let s1 = 9;
    for (let k = 0; k < 34; k++) {
      if (!c[k] || k === call.k) continue;
      c[k]--; s1 = Math.min(s1, shanten(c)); c[k]++;
    }
    const yakuhaiPon = call.type === 'pon' && isYakuhaiK(call.k, ctx);
    if (yakuhaiPon && s1 <= s0) return { plan, s0, s1 };
    if (style === 'easy') return null;
    const lim = (style === 'aggro' || style === 'strong' || style === 'lunatic') ? 3 : 2;
    if (s1 < s0 && s1 <= lim) return { plan, s0, s1 };
    return null;
  }
  /* 副露手のテンパイで、どれかの待ちに役があるか */
  function openTenpaiHasYaku(c13, melds, ctx) {
    const meldC = new Array(34).fill(0);
    for (const m of melds) { if (m.t === 's') { meldC[m.k]++; meldC[m.k + 1]++; meldC[m.k + 2]++; } else meldC[m.k] += 3; }
    const ms = melds.map(m => ({ t: m.t, k: m.k, open: m.open !== false, kan: !!m.kan }));
    for (const w of waits(c13)) {
      c13[w]++;
      const allC = c13.map((v, i) => v + meldC[i]);
      const r = evaluate({ c: c13, allC, melds: ms, winKind: w, tsumo: false, seatWind: ctx.seatWind, roundWind: ctx.roundWind, dora: [], ura: [], red: 0 });
      c13[w]--;
      if (r) return true;
    }
    return false;
  }
  /*
   opts: { style, visible, threats:[Set], ctx:{seatWind,roundWind,dora}, melds:[{t,k}], forbid:Set }
  */
  function chooseDiscard(hand, opts) {
    const c = counts(hand);
    let kinds = [...new Set(hand.map(t => t.k))];
    if (opts.forbid && kinds.some(k => !opts.forbid.has(k))) kinds = kinds.filter(k => !opts.forbid.has(k));
    if (opts.style === 'weak' && Math.random() < 0.45) return kinds[Math.floor(Math.random() * kinds.length)];
    if (opts.style === 'easy' && Math.random() < 0.18) return kinds[Math.floor(Math.random() * kinds.length)];
    const s14 = shanten(c);
    const threat = opts.threats && opts.threats.length > 0;
    const defLine = { weak: 99, easy: 99, aggro: 3, normal: 2, strong: 1, lunatic: 1 }[opts.style] ?? 2;
    const melds = opts.melds || [];
    const plan = melds.length ? planOf(c, melds, opts.ctx) : null;
    let best = null;
    for (const k of kinds) {
      c[k]--;
      const s = shanten(c);
      const u = (s <= 3) ? ukeire(c, opts.visible) : 0;
      c[k]++;
      let score = -s * 1000 + u * 3 - tileValue(k, opts.ctx, c) * 2;
      if (s === 0 && melds.length && melds.some(m => m.open !== false)) {
        c[k]--;
        if (!openTenpaiHasYaku(c, melds, opts.ctx)) score -= 950;
        c[k]++;
      }
      if (plan === 'tanyao' && isYaochu(k)) score += 700;
      if (plan && plan.startsWith('honitsu') && k < 27 && Math.floor(k / 9) !== +plan[7]) score += 700;
      if (threat && s14 >= defLine) {
        let sf = 100;
        for (const th of opts.threats) sf = Math.min(sf, safety(k, th, opts.visible));
        score = sf * 100 - s * 10 + u * 0.1;
      } else if (threat && opts.style !== 'aggro' && opts.style !== 'easy') {
        let sf = 100;
        for (const th of opts.threats) sf = Math.min(sf, safety(k, th, opts.visible));
        score += sf * 2;
      }
      if (!best || score > best.score) best = { k, score };
    }
    return best.k;
  }

  /*
   ナビ用の詳しい解析。候補ごとに 向聴・受け入れ・好形度・危険度 を出す。
   opts: { visible, threats:[Set], ctx, melds, forbid }
  */
  function analyze(hand, opts) {
    const c = counts(hand);
    let kinds = [...new Set(hand.map(t => t.k))];
    if (opts.forbid && kinds.some(k => !opts.forbid.has(k))) kinds = kinds.filter(k => !opts.forbid.has(k));
    const vis = opts.visible;
    const melds = opts.melds || [];
    const open = melds.some(m => m.open !== false);
    const rem = (cc, k) => Math.max(0, 4 - vis[k] - cc[k]);
    const res = kinds.map(k => {
      c[k]--;
      let s = shanten(c);
      const u = ukeire(c, vis);
      let noYaku = false;
      if (s === 0 && open && !openTenpaiHasYaku(c, melds, opts.ctx)) noYaku = true;
      let danger = 0;
      if (opts.threats && opts.threats.length) {
        let sf = 100;
        for (const th of opts.threats) sf = Math.min(sf, safety(k, th, vis));
        danger = 100 - sf;
      }
      c[k]++;
      return { k, s, u, shape: 0, danger, noYaku, value: tileValue(k, opts.ctx, c) };
    });
    const minS = Math.min(...res.map(r => r.s + (r.noYaku ? 1 : 0)));
    // 1向聴の候補は、テンパイしたときの待ちの広さ（好形度）まで読む
    const top = res.filter(r => r.s + (r.noYaku ? 1 : 0) === minS).sort((a, b) => b.u - a.u).slice(0, 4);
    for (const r of top) {
      c[r.k]--;
      if (r.s === 1) {
        let tot = 0, wsum = 0;
        for (let d = 0; d < 34; d++) {
          const n = rem(c, d);
          if (!n) continue;
          c[d]++;
          if (shanten(c) === 0) {
            let best = 0;
            for (let x = 0; x < 34; x++) {
              if (!c[x]) continue;
              c[x]--;
              if (shanten(c) === 0) best = Math.max(best, waits(c).reduce((a, w) => a + rem(c, w), 0));
              c[x]++;
            }
            tot += n; wsum += n * best;
          }
          c[d]--;
        }
        r.shape = tot ? Math.round(wsum / tot * 10) / 10 : 0;
      } else if (r.s === 0) r.shape = waits(c).reduce((a, w) => a + rem(c, w), 0);
      c[r.k]++;
    }
    for (const r of res) {
      const effS = r.s + (r.noYaku ? 1 : 0);
      r.score = -effS * 1000 + r.u * 3 + r.shape * 4 - r.value * 2;
    }
    res.sort((a, b) => b.score - a.score);
    return res;
  }

  return {
    analyze,
    makeWall, counts, sortTiles, shanten, shantenStd, isAgari, waits, evaluate, ronPoints, ceil100,
    chooseDiscard, callAdvice, planOf, openTenpaiHasYaku, doraFromIndicator, kindName, isHonor, isYaochu, isTerm, isYakuhaiK, limitInfo, ukeire,
  };
})();
if (typeof module !== 'undefined') module.exports = MJ;
