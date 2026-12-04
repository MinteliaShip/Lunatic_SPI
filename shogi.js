/* ===== 将棋エンジン（裏ボス用） =====
   盤：b[r*9+c]（r=0が上＝後手側、r=8が下＝先手側）。駒：{t:'P'|'L'|'N'|'S'|'G'|'B'|'R'|'K', p:成, o:0先手(プレイヤー)/1後手(AI)}
   持ち駒：hand[o] = {P:n,L:n,N:n,S:n,G:n,B:n,R:n} */
const SHOGI = (() => {
  const GOLD = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0]];
  const STEP = {
    P: [[-1, 0]], N: [[-2, -1], [-2, 1]], S: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 1]], G: GOLD,
    K: [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]],
  };
  const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const HAND_ORDER = ['R', 'B', 'G', 'S', 'N', 'L', 'P'];
  const VAL = { P: 100, L: 300, N: 320, S: 500, G: 550, B: 800, R: 1000, K: 0 };
  const PVAL = { P: 520, L: 540, N: 540, S: 550, B: 1050, R: 1250 };
  const NAME = { P: '歩', L: '香', N: '桂', S: '銀', G: '金', B: '角', R: '飛', K: '玉' };
  const PNAME = { P: 'と', L: '杏', N: '圭', S: '全', B: '馬', R: '龍' };

  function init(handicap = 0) {
    const b = new Array(81).fill(null);
    const back = ['L', 'N', 'S', 'G', 'K', 'G', 'S', 'N', 'L'];
    back.forEach((t, c) => { b[c] = { t, p: false, o: 1 }; b[72 + c] = { t, p: false, o: 0 }; });
    for (let c = 0; c < 9; c++) { b[18 + c] = { t: 'P', p: false, o: 1 }; b[54 + c] = { t: 'P', p: false, o: 0 }; }
    b[9 + 1] = { t: 'R', p: false, o: 1 }; b[9 + 7] = { t: 'B', p: false, o: 1 };
    b[63 + 1] = { t: 'B', p: false, o: 0 }; b[63 + 7] = { t: 'R', p: false, o: 0 };
    if (handicap >= 1) b[9 + 1] = null; // 後手の飛車落ち
    if (handicap >= 2) b[9 + 7] = null; // 二枚落ち
    const hand = [{}, {}];
    for (const h of hand) for (const t of HAND_ORDER) h[t] = 0;
    return { b, hand, turn: handicap ? 1 : 0, ply: 0 };
  }
  const inB = (r, c) => r >= 0 && r < 9 && c >= 0 && c < 9;
  const zone = (o, r) => o === 0 ? r <= 2 : r >= 6;
  const canPromote = t => t !== 'G' && t !== 'K';
  const mustPromote = (t, o, r) => {
    const last = o === 0 ? r === 0 : r === 8;
    const last2 = o === 0 ? r <= 1 : r >= 7;
    return ((t === 'P' || t === 'L') && last) || (t === 'N' && last2);
  };
  // 駒の動き（steps と slides）
  function moveSet(pc) {
    const s = pc.o === 0 ? 1 : -1;
    const f = d => [d[0] * s, d[1]];
    if (pc.p && (pc.t === 'P' || pc.t === 'L' || pc.t === 'N' || pc.t === 'S')) return { steps: GOLD.map(f), slides: [] };
    if (pc.t === 'B') return { steps: pc.p ? ORTH : [], slides: DIAG };
    if (pc.t === 'R') return { steps: pc.p ? DIAG : [], slides: ORTH };
    if (pc.t === 'L') return { steps: [], slides: [f([-1, 0])] };
    return { steps: STEP[pc.t].map(f), slides: [] };
  }
  function kingSq(st, o) { for (let i = 0; i < 81; i++) { const x = st.b[i]; if (x && x.t === 'K' && x.o === o) return i; } return -1; }
  // sq が o の駒に利かされているか
  function attacked(st, sq, o) {
    const r0 = Math.floor(sq / 9), c0 = sq % 9;
    for (let i = 0; i < 81; i++) {
      const pc = st.b[i];
      if (!pc || pc.o !== o) continue;
      const r = Math.floor(i / 9), c = i % 9;
      const dr = r0 - r, dc = c0 - c;
      if (Math.abs(dr) > 2 && pc.t !== 'B' && pc.t !== 'R' && pc.t !== 'L') continue;
      const ms = moveSet(pc);
      for (const [a, b2] of ms.steps) if (a === dr && b2 === dc) return true;
      for (const [a, b2] of ms.slides) {
        let rr = r + a, cc = c + b2;
        while (inB(rr, cc)) {
          if (rr === r0 && cc === c0) return true;
          if (st.b[rr * 9 + cc]) break;
          rr += a; cc += b2;
        }
      }
    }
    return false;
  }
  const inCheck = (st, o) => { const k = kingSq(st, o); return k >= 0 && attacked(st, k, 1 - o); };

  function pseudo(st, o) {
    const mv = [];
    for (let i = 0; i < 81; i++) {
      const pc = st.b[i];
      if (!pc || pc.o !== o) continue;
      const r = Math.floor(i / 9), c = i % 9;
      const ms = moveSet(pc);
      const add = (rr, cc) => {
        const to = rr * 9 + cc, cap = st.b[to];
        if (cap && cap.o === o) return false;
        const promoOk = !pc.p && canPromote(pc.t) && (zone(o, r) || zone(o, rr));
        if (!mustPromote(pc.t, o, rr) || pc.p) mv.push({ from: i, to, promo: false, cap });
        if (promoOk) mv.push({ from: i, to, promo: true, cap });
        return !cap;
      };
      for (const [a, b2] of ms.steps) { const rr = r + a, cc = c + b2; if (inB(rr, cc)) add(rr, cc); }
      for (const [a, b2] of ms.slides) { let rr = r + a, cc = c + b2; while (inB(rr, cc)) { if (!add(rr, cc)) break; if (st.b[rr * 9 + cc]) break; rr += a; cc += b2; } }
    }
    // 打つ手
    const h = st.hand[o];
    for (const t of HAND_ORDER) {
      if (!h[t]) continue;
      let pawnCols = null;
      if (t === 'P') { pawnCols = new Set(); for (let i = 0; i < 81; i++) { const x = st.b[i]; if (x && x.o === o && x.t === 'P' && !x.p) pawnCols.add(i % 9); } }
      for (let i = 0; i < 81; i++) {
        if (st.b[i]) continue;
        const r = Math.floor(i / 9);
        if (mustPromote(t, o, r)) continue;
        if (t === 'P' && pawnCols.has(i % 9)) continue; // 二歩
        mv.push({ drop: t, to: i, promo: false, cap: null });
      }
    }
    return mv;
  }
  function make(st, m) {
    const o = st.turn;
    const u = { m, prev: null };
    if (m.drop) {
      st.b[m.to] = { t: m.drop, p: false, o };
      st.hand[o][m.drop]--;
    } else {
      const pc = st.b[m.from];
      u.prev = pc;
      if (m.cap) st.hand[o][m.cap.t]++;
      st.b[m.to] = m.promo ? { t: pc.t, p: true, o } : pc;
      st.b[m.from] = null;
    }
    st.turn = 1 - o; st.ply++;
    return u;
  }
  function unmake(st, u) {
    const m = u.m;
    st.turn = 1 - st.turn; st.ply--;
    const o = st.turn;
    if (m.drop) { st.b[m.to] = null; st.hand[o][m.drop]++; }
    else { st.b[m.from] = u.prev; st.b[m.to] = m.cap; if (m.cap) st.hand[o][m.cap.t]--; }
  }
  function legal(st, o = st.turn) {
    const saveTurn = st.turn;
    st.turn = o;
    const out = [];
    for (const m of pseudo(st, o)) {
      const u = make(st, m);
      const ok = !inCheck(st, o);
      let fine = ok;
      // 打ち歩詰めの禁止
      if (ok && m.drop === 'P' && inCheck(st, 1 - o) && !hasLegal(st, 1 - o)) fine = false;
      unmake(st, u);
      if (fine) out.push(m);
    }
    st.turn = saveTurn;
    return out;
  }
  function hasLegal(st, o) {
    const saveTurn = st.turn;
    st.turn = o;
    for (const m of pseudo(st, o)) { const u = make(st, m); const ok = !inCheck(st, o); unmake(st, u); if (ok) { st.turn = saveTurn; return true; } }
    st.turn = saveTurn;
    return false;
  }
  // 評価値（後手=AI から見た点）
  function evaluate(st) {
    let s = 0;
    const kp = [kingSq(st, 0), kingSq(st, 1)];
    for (let i = 0; i < 81; i++) {
      const x = st.b[i];
      if (!x) continue;
      let v = x.p ? PVAL[x.t] : VAL[x.t];
      const r = Math.floor(i / 9);
      if (x.t === 'P' && !x.p) v += (x.o === 1 ? r - 2 : 6 - r) * 6;
      // 相手玉に近い攻め駒・自玉に近い守り駒を少し評価
      if (x.t !== 'K') {
        const ek = kp[1 - x.o], mk = kp[x.o];
        if (ek >= 0) { const d = Math.max(Math.abs(Math.floor(ek / 9) - r), Math.abs(ek % 9 - i % 9)); if (d <= 2) v += 25; }
        if (mk >= 0 && (x.t === 'G' || x.t === 'S')) { const d = Math.max(Math.abs(Math.floor(mk / 9) - r), Math.abs(mk % 9 - i % 9)); if (d <= 1) v += 30; }
      }
      s += x.o === 1 ? v : -v;
    }
    for (const t of HAND_ORDER) { s += st.hand[1][t] * VAL[t] * 1.1; s -= st.hand[0][t] * VAL[t] * 1.1; }
    return s;
  }
  // アルファベータ（negamax）。depth=読みの深さ
  function search(st, depth, alpha, beta, color, stats) {
    stats.n++;
    if (depth === 0) return quiesce(st, alpha, beta, color, 2, stats);
    const ms = legal(st);
    if (!ms.length) return -100000 - depth; // 詰み
    ms.sort((a, b) => (b.cap ? VAL[b.cap.t] : 0) + (b.promo ? 300 : 0) - (a.cap ? VAL[a.cap.t] : 0) - (a.promo ? 300 : 0));
    let best = -Infinity;
    for (const m of ms) {
      const u = make(st, m);
      const v = -search(st, depth - 1, -beta, -alpha, -color, stats);
      unmake(st, u);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
      if (stats.n > stats.limit) break;
    }
    return best;
  }
  function quiesce(st, alpha, beta, color, d, stats) {
    stats.n++;
    const stand = color * evaluate(st);
    if (d === 0 || stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    const caps = pseudo(st, st.turn).filter(m => m.cap).sort((a, b) => VAL[b.cap.t] - VAL[a.cap.t]);
    for (const m of caps) {
      if (m.cap.t === 'K') return 90000;
      const o = st.turn;
      const u = make(st, m);
      if (inCheck(st, o)) { unmake(st, u); continue; }
      const v = -quiesce(st, -beta, -alpha, -color, d - 1, stats);
      unmake(st, u);
      if (v >= beta) return v;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }
  function bestMove(st, level = 2) {
    const ms = legal(st);
    if (!ms.length) return null;
    const color = st.turn === 1 ? 1 : -1;
    const stats = { n: 0, limit: level >= 3 ? 220000 : 60000 };
    let best = null, bestV = -Infinity;
    for (const m of ms) {
      const u = make(st, m);
      let v = -search(st, level - 1, -Infinity, -bestV + 1, -color, stats);
      unmake(st, u);
      v += Math.random() * (level >= 3 ? 8 : 30); // 少しだけ揺らぎ
      if (v > bestV) { bestV = v; best = m; }
    }
    return best;
  }
  function label(m, st) {
    const cols = '９８７６５４３２１', rows = '一二三四五六七八九';
    const sq = cols[m.to % 9] + rows[Math.floor(m.to / 9)];
    if (m.drop) return sq + NAME[m.drop] + '打';
    const pc = st.b[m.from];
    return sq + (pc.p ? PNAME[pc.t] : NAME[pc.t]) + (m.promo ? '成' : '');
  }
  return { init, legal, make, unmake, inCheck, bestMove, label, NAME, PNAME, HAND_ORDER, hasLegal, kingSq, evaluate };
})();
if (typeof module !== 'undefined') module.exports = SHOGI;
