/* ===== 共通：便利関数・状態(G)・保存・画面切替・モーダル・会話 ===== */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const escBr = s => esc(s).replace(/\n/g, '<br>'); // 改行を<br>にして表示
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ABORT = { abort: true };
const WIND = ['東', '南', '西', '北'];
const ROUNDS = { ultra: { 2: 1, 3: 1 }, short: { 2: 2, 3: 3 }, normal: { 2: 4, 3: 3 }, long: { 2: 8, 3: 6 } };
const SAVE_KEY = 'lunatic-real-mahjong-v1';

const G = {
  points: 300,
  save: null,
  settings: { cfgv: 2, bgm: true, se: true, vol: 0.7, unlocked: false, speed: 1, len: 'ultra', assist: true, navi: false, tap2: (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })() },
};
const newSave = name => ({ name, stage: 1, cleared: { s1start: true }, shards: [], done: false, points: 300, best: {} });

function store() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ save: G.save, settings: G.settings, points: G.points })); } catch (e) { /* 保存できない環境 */ }
}
function loadStore(hot) {
  let d = hot && hot.save !== undefined ? hot : null;
  if (!d) { try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { d = null; } }
  if (d) {
    G.save = d.save || null;
    const old = d.settings || {};
    Object.assign(G.settings, old);
    // 設定の初期値を変えたときの移行（ver1.9.0：対局は極短、AIナビは初期OFF）
    if ((old.cfgv || 1) < 2) { G.settings.len = 'ultra'; G.settings.navi = false; G.settings.cfgv = 2; }
    G.points = d.points ?? (d.save && d.save.points) ?? 300;
  }
  if (G.save) { if (G.save.points === undefined) G.save.points = 300; if (!G.save.best) G.save.best = {}; }
  if (G.save) { G.save.name = String(G.save.name || 'みつき').replace(/[<>&"']/g, ''); CHARS.P.name = G.save.name; }
}
const pname = () => (G.save && G.save.name) || 'みつき';
const fill = s => s.replace(/\{P\}/g, pname());

function show(id) {
  document.querySelectorAll('.scr').forEach(e => e.classList.toggle('on', e.id === id));
  if (id === 'scr-mini') SND.play(MODE === 'skin' ? 'study' : 'mini'); else if (id in BGM_OF) SND.play(BGM_OF[id]);
}
function face(id, ex = 'n', variant = '') {
  const s = CharArt.svg(id, ex, variant);
  if (s.includes('class="chr pic"')) return s.replace('viewBox="0 0 200 240"', 'viewBox="44 22 112 112"');
  return s.replace('viewBox="0 0 200 240"', variant === 'gentleman' ? 'viewBox="34 -8 132 140"' : 'viewBox="40 26 120 120"');
}

/* ---------- モーダル ---------- */
function modal(html, buttons = [{ t: 'OK', v: true, main: true }]) {
  return new Promise(res => {
    const m = $('#modal');
    $('#modal-box').innerHTML = html + `<div class="row">${buttons.map((b, i) => `<button class="btn ${b.main ? 'main' : ''}" data-i="${i}">${esc(b.t)}</button>`).join('')}</div>`;
    m.classList.add('on');
    const btns = $('#modal-box').querySelectorAll('.row .btn[data-i]');
    btns.forEach(b => b.addEventListener('click', () => {
      SND.se('click');
      const v = buttons[+b.dataset.i].v;
      const ret = typeof v === 'function' ? v() : v;
      if (ret === 'keep') return;
      m.classList.remove('on');
      res(ret);
    }));
    setTimeout(() => btns[btns.length - 1] && btns[btns.length - 1].focus(), 30);
  });
}

/* ---------- 会話エンジン ----------
  台本（story.js の SCRIPTS）は「行」の並び。行は2種類。
   セリフ：['話す人ID', '表情', '本文', '衣装など(省略可)']  話す人 'N'=ナレーション、'P'=主人公
   命令　：{ 命令名: 値, ... }  使える命令は TALK_CMDS を参照（STORY_GUIDE.md にも一覧）
  台本は talk(配列) か talk('台本名') で再生する。 */
let talking = null;
let talkAuto = false; // AUTO は会話をまたいで覚えておく
const TALK_HOOKS = {}; // { run: '名前' } で呼べる処理。各ファイルで TALK_HOOKS.名前 = async cmd => {…} と登録する
const flags = () => (G.save ? (G.save.flags = G.save.flags || {}) : (G.tmpFlags = G.tmpFlags || {}));
/* 条件式：'shards>=2'、'flagname'、'!flagname'、'route==help'、'stage>=3 && navi>=5'、'a || b' */
const TALK_VARS = {
  shards: () => (G.save ? G.save.shards.length : 0),
  stage: () => (G.save ? G.save.stage : 0),
  navi: () => (G.save ? G.save.navi || 0 : 0),
  points: () => G.points,
  cleared: () => (G.save ? Object.keys(G.save.cleared).length : 0),
  // 選択肢で上がる度合い：各マスの選択（ch_マスID = A/B/C）を数える。再戦で選び直すと上書き
  cha: () => talkStat('A'), // カリスマ度
  aff: () => talkStat('B'), // 好感度
  inm: () => talkStat('C'), // 淫夢度
};
const talkStat = v => Object.entries(flags()).filter(([k, x]) => k.startsWith('ch_') && x === v).length;

/* ---------- 読み上げ（端末の音声合成。キャラごとの声の高さ・速さは assets.js の ASSETS.voice） ---------- */
const VOICE = {
  ok: typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined',
  list() { return this.ok ? speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang)) : []; },
  // 女性の声だけ（名前で男性の声を除く。Mac/iPhone：Otoya・Hattori、Windows：Ichiro・Keita など）
  female() {
    const male = /otoya|hattori|ichiro|keita|daichi|naoki|takumi|masaru|kenji|shinji|male|男性/i;
    const all = this.list();
    const f = all.filter(v => !male.test(v.name));
    return f.length ? f : all;
  },
  // キャラに割り当てる声：設定で選んだ声 → assets.js の name 指定 → 女性の声をキャラごとに順番に割り振り
  ORDER: ['harumi', 'narumi', 'chikako', 'aiko', 'hiino', 'kanatarou', 'P', 'N'],
  voiceFor(sp) {
    const vs = this.female();
    if (!vs.length) return null;
    const want = (G.settings.voiceMap || {})[sp];
    if (want) { const v = vs.find(x => x.name === want); if (v) return v; }
    const c = ASSETS.voice[sp] || {};
    if (c.name) { const v = vs.find(x => x.name.includes(c.name)); if (v) return v; }
    const i = Math.max(0, this.ORDER.indexOf(sp));
    return vs[i % vs.length];
  },
  stop() { if (this.ok) speechSynthesis.cancel(); },
  // 読み方の辞書を当て、「日美（はるみ）」のような読みがなの重複を消す
  text(t) {
    let s = String(t).replace(/（[ぁ-ゖァ-ヺー・]+）/g, '');
    for (const [k, v] of Object.entries(ASSETS.yomi || {})) s = s.split(k).join(v);
    return s.replace(/[　]+/g, '、');
  },
  speak(t, sp, onend, force) {
    if (!this.ok || (!G.settings.voice && !force)) return false;
    const say = this.text(t);
    if (!/[^\s、。！？!?…―ー（）()「」]/.test(say)) return false;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(say);
    const c = ASSETS.voice[sp] || ASSETS.voice._ || {};
    u.lang = 'ja-JP';
    const v = this.voiceFor(sp);
    if (v) u.voice = v;
    u.pitch = c.pitch ?? 1; u.rate = Math.min(2, (c.rate ?? 1) * Math.max(0.8, Math.min(1.5, G.settings.speed)));
    u.volume = G.settings.vol ?? 0.7;
    u.onend = u.onerror = () => onend && onend();
    speechSynthesis.speak(u);
    return true;
  },
};
if (VOICE.ok) speechSynthesis.getVoices(); // 声の一覧を先に読み込ませる
function talkCond(expr) {
  const val = name => (TALK_VARS[name] ? TALK_VARS[name]() : flags()[name]);
  const atom = a => {
    const m = a.trim().match(/^(!?)([\w.]+)\s*(>=|<=|==|!=|>|<)?\s*(.*)$/);
    if (!m) return false;
    const v = val(m[2]);
    if (!m[3]) return m[1] ? !v : !!v;
    const r = /^-?\d+(\.\d+)?$/.test(m[4]) ? +m[4] : m[4].replace(/^['"]|['"]$/g, '');
    const l = typeof r === 'number' ? +(v ?? 0) : String(v ?? '');
    return { '>=': l >= r, '<=': l <= r, '==': l === r, '!=': l !== r, '>': l > r, '<': l < r }[m[3]];
  };
  return String(expr).split('||').some(or => or.split('&&').every(atom));
}

function talk(script) {
  return new Promise(res => {
    show('scr-talk');
    const lines = typeof script === 'string' ? SCRIPTS[script] || [] : script || [];
    const box = $('#tb-text'), nm = $('#tb-name'), tbox = $('#scr-talk .tbox');
    const log = [];
    const slots = { l: null, r: null }; // { id, ex, variant }
    let typing = null, full = '', autoT = null, waiter = null, skipping = false, ended = false, speaking = false;
    const nameOf = sp => (sp === 'N' ? '' : sp === 'P' ? pname() : (CHARS[sp] && CHARS[sp].name) || (ASSETS.chara[sp] && ASSETS.chara[sp].name) || sp);
    const logOpen = () => !$('#tk-logv').hidden;

    /* ---- 表示 ---- */
    const drawSlots = speaker => {
      for (const k of ['l', 'r']) {
        const el = $(`#slot-${k}`), s = slots[k];
        el.innerHTML = s ? CharArt.svg(s.id, s.ex, s.variant || '') : '';
        el.classList.toggle('dim', !!s && s.id !== speaker);
      }
    };
    const setBg = key => {
      const a = ASSETS.bg[key] || ASSETS.bg.room;
      const bg = $('#tk-bg');
      bg.classList.toggle('room', a.scene === 'room');
      bg.style.background = a.src ? `center / cover no-repeat url("${a.src}")` : a.css || '';
      bg.style.setProperty('--dim', a.dim ?? 0);
    };
    const setCg = key => {
      const el = $('#tk-cg'), a = key && ASSETS.cg[key];
      el.hidden = !a;
      el.style.backgroundImage = a ? `url("${a.src}")` : '';
    };
    /* ---- 進行 ---- */
    const waitAdvance = () => new Promise(r => { waiter = r; });
    const advance = () => { const w = waiter; waiter = null; if (speaking) { speaking = false; VOICE.stop(); } if (w) w(); };
    const queueAuto = () => { clearTimeout(autoT); if (talkAuto && !logOpen() && !typing && !speaking && waiter && $('#tk-choice').hidden) autoT = setTimeout(advance, (1200 + full.length * 40) / G.settings.speed); };
    const finishType = () => { clearInterval(typing); typing = null; box.textContent = full; tbox.classList.remove('typing'); queueAuto(); };
    const sleepT = ms => new Promise(r => setTimeout(r, skipping ? 0 : ms / G.settings.speed));

    async function say([sp, ex, txt, variant]) {
      full = fill(String(txt || ''));
      log.push([sp, full]);
      // 立ち位置：すでに出ている枠に入れる。いなければ 主人公=左、それ以外=右
      if (sp !== 'N') {
        const at = slots.l && slots.l.id === sp ? 'l' : slots.r && slots.r.id === sp ? 'r' : sp === 'P' ? 'l' : 'r';
        slots[at] = { id: sp, ex: ex || 'n', variant: variant || (slots[at] && slots[at].id === sp ? slots[at].variant : '') };
      }
      if (skipping) return;
      drawSlots(sp);
      nm.textContent = nameOf(sp);
      tbox.classList.toggle('nar', sp === 'N');
      tbox.classList.add('typing');
      box.textContent = '';
      let shown = 0;
      clearInterval(typing);
      typing = setInterval(() => { shown++; box.textContent = full.slice(0, shown); if (shown >= full.length) finishType(); }, 26 / G.settings.speed);
      const me = full;
      const doneSpeak = () => { if (full === me && speaking) { speaking = false; queueAuto(); } };
      speaking = VOICE.speak(full, sp, doneSpeak);
      if (speaking) setTimeout(doneSpeak, (2500 + full.length * 220) / G.settings.speed); // 読み上げが終わらない端末の保険
      const p = waitAdvance();
      queueAuto();
      await p;
    }
    function choose(opts) {
      skipping = false; // 選択肢でスキップは止まる
      return new Promise(r => {
        const el = $('#tk-choice');
        const list = opts.map(o => (Array.isArray(o) ? { t: o[0], v: o[1] } : o));
        el.innerHTML = list.map((o, i) => `<button class="tk-ch" data-ch="${i}">${esc(fill(o.t))}</button>`).join('');
        el.hidden = false;
        clearTimeout(autoT);
        el.onclick = e => {
          const b = e.target.closest('[data-ch]');
          if (!b) return;
          e.stopPropagation();
          SND.se('select');
          el.hidden = true; el.innerHTML = '';
          const o = list[+b.dataset.ch];
          log.push(['N', `▶ ${fill(o.t)}`]);
          r(o);
        };
      });
    }

    /* ---- 命令 ---- */
    const toList = b => (typeof b === 'string' ? SCRIPTS[b] || [] : Array.isArray(b) ? b : [b]);
    const TALK_CMDS = {
      bg: c => setBg(c.bg),
      bgm: c => SND.play(c.bgm || null),
      se: c => { if (!skipping) SND.se(c.se); },
      cg: c => setCg(c.cg),
      wait: c => sleepT(+c.wait || 0),
      shake: c => { if (skipping) return; const s = $('#scr-talk'); s.style.setProperty('--shk', `${(+c.shake || 1) * 4}px`); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); },
      flash: c => { if (skipping) return; const f = $('#tk-flash'); f.style.background = c.flash === true ? '#fff' : c.flash; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); },
      char: c => { const at = c.at || 'r'; slots[at] = { id: c.char, ex: c.ex || 'n', variant: c.variant || '' }; if (!skipping) drawSlots(null); },
      hide: c => { for (const k of c.hide === 'all' ? ['l', 'r'] : [c.hide]) slots[k] = null; if (!skipping) drawSlots(null); },
      set: c => { flags()[c.set] = c.v ?? true; if (G.save) store(); },
      add: c => { flags()[c.add] = (+flags()[c.add] || 0) + (+c.v || 1); if (G.save) store(); },
      call: c => run(SCRIPTS[c.call] || []),
      // then / else には「台本名」「行の配列」「命令1つ」のどれでも書ける。then の代わりに call も可
      if: c => { const b = talkCond(c.if) ? c.then ?? (c.call && { call: c.call }) : c.else; return b ? run(toList(b)) : null; },
      choice: async c => {
        const o = await choose(c.choice);
        if (c.to) { flags()[c.to] = o.v ?? o.t; if (G.save) store(); }
        if (o.set) flags()[o.set] = o.sv ?? true;
        if (o.then) await run(toList(o.then));
        if (o.call) await run(SCRIPTS[o.call] || []);
      },
      run: c => (TALK_HOOKS[c.run] ? TALK_HOOKS[c.run](c) : null),
      end: () => { ended = true; },
      // 上から順に条件を調べ、最初に合った台本を再生（どれも合わなければ else）
      branch: c => { const hit = c.branch.find(([cond]) => talkCond(cond)); const b = hit ? hit[1] : c.else; return b ? run(toList(b)) : null; },
      // エンディングを回収済みにする（はじめからやり直しても残る）
      ending: c => { const e = G.settings.endings = G.settings.endings || []; if (!e.includes(c.ending)) e.push(c.ending); G.lastEnding = c.ending; store(); },
    };
    async function run(list) {
      for (const line of list) {
        if (ended) return;
        if (Array.isArray(line)) { await say(line); continue; }
        if (!line || typeof line !== 'object') continue;
        const name = Object.keys(line).find(k => TALK_CMDS[k]);
        if (name) await TALK_CMDS[name](line);
        else console.warn('不明な台本の命令', line);
      }
    }

    /* ---- 操作（boot.js のクリック・キーから呼ばれる） ---- */
    const setVoice = on => { G.settings.voice = on; store(); $('#tk-voice').classList.toggle('on', on); $('#tk-voice').setAttribute('aria-pressed', on); if (!on) { VOICE.stop(); speaking = false; queueAuto(); } };
    $('#tk-voice').hidden = !VOICE.ok;
    $('#tk-voice').classList.toggle('on', !!G.settings.voice);
    const setAuto = on => { talkAuto = on; $('#tk-auto').classList.toggle('on', on); $('#tk-auto').setAttribute('aria-pressed', on); queueAuto(); };
    const showLog = open => {
      $('#tk-logv').hidden = !open;
      if (open) {
        clearTimeout(autoT);
        $('#tk-logl').innerHTML = log.map(([sp, t]) => `<div class="${sp === 'N' ? 'nar' : ''}"><b>${esc(nameOf(sp))}</b><p>${esc(t)}</p></div>`).join('');
        $('#tk-logl').scrollTop = 1e9;
      } else queueAuto();
    };
    talking = {
      next(auto) {
        if (logOpen() || !$('#tk-choice').hidden) return;
        if (!auto) SND.se('page');
        if (typing) { finishType(); return; }
        advance();
      },
      skip() { skipping = true; clearInterval(typing); typing = null; VOICE.stop(); speaking = false; advance(); },
      auto: () => setAuto(!talkAuto),
      voice: () => setVoice(!G.settings.voice),
      log: showLog,
    };

    // 初期状態：部室の背景。最初に話す相手を右に先に立たせておく
    setBg('room'); setCg(null);
    $('#tk-choice').hidden = true;
    const first = lines.find(l => Array.isArray(l) && l[0] !== 'P' && l[0] !== 'N');
    slots.l = { id: 'P', ex: 'n' };
    if (first) slots.r = { id: first[0], ex: 'n', variant: first[3] || '' };
    drawSlots(null);
    box.textContent = ''; nm.textContent = '';
    setAuto(talkAuto);
    run(lines).then(() => {
      clearInterval(typing); clearTimeout(autoT); VOICE.stop();
      showLog(false); setCg(null);
      talking = null; res();
    });
  });
}

window.__talk = talk; // テスト用
