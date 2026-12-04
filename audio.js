/* ---------- BGM・効果音（WebAudioで合成。音源ファイルなし） ---------- */
const SND = (() => {
  let ctx = null, master = null, bgmGain = null, seGain = null;
  let cur = null, timer = null, nextT = 0, step = 0;
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return true; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain(); master.connect(ctx.destination);
      bgmGain = ctx.createGain(); bgmGain.connect(master);
      seGain = ctx.createGain(); seGain.connect(master);
      applyVol();
      return true;
    } catch (e) { return false; }
  }
  function applyVol() {
    if (!ctx) return;
    const v = G.settings.vol ?? 0.7;
    master.gain.value = v;
    bgmGain.gain.value = G.settings.bgm ? 0.16 : 0;
    seGain.gain.value = G.settings.se ? 0.5 : 0;
  }
  function tone(t, freq, dur, { wave = 'triangle', vol = 0.3, out = bgmGain, attack = 0.01, release = 0.12, detune = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave; o.frequency.value = freq; o.detune.value = detune;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + Math.max(attack, dur - release));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(t, dur, { vol = 0.3, freq = 2000, q = 1, out = seGain, type = 'bandpass' } = {}) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t);
  }

  /* ---- 曲：コード進行から伴奏・ベース・メロディを決まった手順で作る（毎回同じループ） ---- */
  const Q = { M: [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], sus: [0, 5, 7] };
  const TRACKS = {
    study: { bpm: 76, prog: [[60, 'M7'], [57, 'm7'], [62, 'm7'], [55, '7']], lead: 'sine', arp: 'triangle', bass: 'sine', density: 0.25, swing: 0.12, seed: 11 },
    title: { bpm: 80, prog: [[57, 'm'], [53, 'M'], [60, 'M'], [55, 'M']], lead: 'sine', arp: 'triangle', bass: 'triangle', density: 0.35, seed: 3 },
    map: { bpm: 112, prog: [[60, 'M'], [57, 'm'], [53, 'M'], [55, '7']], lead: 'square', arp: 'triangle', bass: 'triangle', density: 0.55, seed: 7 },
    talk: { bpm: 96, prog: [[65, 'M7'], [62, 'm7'], [58, 'M7'], [60, '7']], lead: 'triangle', arp: 'sine', bass: 'sine', density: 0.4, seed: 5 },
    battle: { bpm: 138, prog: [[62, 'm'], [58, 'M'], [60, 'M'], [57, 'M']], lead: 'square', arp: 'sawtooth', bass: 'square', density: 0.6, seed: 9, drive: true },
    tense: { bpm: 120, prog: [[57, 'm'], [57, 'm'], [53, 'M'], [52, '7']], lead: 'sawtooth', arp: 'square', bass: 'square', density: 0.45, seed: 17, drive: true },
    calm: { bpm: 70, prog: [[65, 'M7'], [64, 'm7'], [62, 'm7'], [67, 'sus']], lead: 'sine', arp: 'sine', bass: 'sine', density: 0.3, seed: 19 },
    mini: { bpm: 144, prog: [[60, 'M'], [65, 'M'], [55, 'M'], [60, 'M']], lead: 'square', arp: 'triangle', bass: 'triangle', density: 0.7, seed: 13 },
  };
  function build(tr) {
    let s = tr.seed * 7919;
    const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    const steps = [];
    let last = 72;
    tr.prog.forEach(([root, q]) => {
      const ch = Q[q].map(x => root + x);
      for (let i = 0; i < 8; i++) {
        const st = { arp: ch[i % ch.length] + (i >= 4 ? 12 : 0), bass: i % 4 === 0 ? root - 24 : (tr.drive && i % 2 === 0 ? root - 12 : null), lead: null, kick: tr.drive ? i % 2 === 0 : i % 4 === 0, hat: tr.drive || tr.bpm > 100 };
        if (r() < tr.density) {
          const cands = [...ch.map(x => x + 12), ...ch.map(x => x + 24)].filter(n => Math.abs(n - last) <= 7);
          const n = cands.length ? cands[Math.floor(r() * cands.length)] : ch[0] + 12;
          st.lead = n; last = n;
        }
        steps.push(st);
      }
    });
    return steps;
  }
  const BUILT = {};
  function sched() {
    if (!cur || !ctx) return;
    const tr = TRACKS[cur];
    const seq = BUILT[cur] || (BUILT[cur] = build(tr));
    const dt = 60 / tr.bpm / 2;
    while (nextT < ctx.currentTime + 0.25) {
      const st = seq[step % seq.length];
      const t = nextT + (tr.swing && step % 2 ? dt * tr.swing : 0);
      tone(t, midi(st.arp), dt * 0.95, { wave: tr.arp, vol: 0.12 });
      if (st.bass) tone(t, midi(st.bass), dt * (tr.drive ? 1.6 : 3.6), { wave: tr.bass, vol: 0.32, release: 0.2 });
      if (st.lead) tone(t, midi(st.lead), dt * 1.8, { wave: tr.lead, vol: tr.lead === 'square' ? 0.08 : 0.16, detune: 4 });
      if (st.kick) { tone(t, 120, 0.12, { wave: 'sine', vol: 0.35, release: 0.1 }); }
      if (st.hat) noise(t, 0.04, { vol: 0.05, freq: 8000, out: bgmGain, type: 'highpass' });
      nextT += dt; step++;
    }
  }
  /* 音声ファイルのBGM（assets.js の ASSETS.bgm）。HTMLAudio で繰り返し再生 */
  let fileBgm = null;
  const fileVol = a => (G.settings.vol ?? 0.7) * (a.vol ?? 0.8);
  function stopFile() { if (fileBgm) { fileBgm.pause(); fileBgm = null; } }
  function play(name) {
    if (cur === name) return;
    cur = name;
    clearInterval(timer); timer = null; stopFile();
    if (!name) return;
    const asset = typeof ASSETS !== 'undefined' && ASSETS.bgm[name];
    if (asset && asset.src) {
      if (!G.settings.bgm) return;
      fileBgm = new Audio(asset.src); fileBgm.loop = true; fileBgm.volume = fileVol(asset);
      fileBgm.play().catch(() => { /* 最初のタップ待ち */ });
      return;
    }
    if (!TRACKS[name]) return;
    if (!G.settings.bgm || !ensure()) return;
    step = 0; nextT = ctx.currentTime + 0.08;
    clearInterval(timer);
    timer = setInterval(sched, 40);
  }
  function refresh() {
    applyVol();
    if (fileBgm) { if (!G.settings.bgm) stopFile(); else fileBgm.volume = fileVol(ASSETS.bgm[cur] || {}); }
    if (G.settings.bgm && cur) { const c = cur; cur = null; play(c); }
    if (!G.settings.bgm) { clearInterval(timer); timer = null; }
  }

  /* ---- 効果音 ---- */
  const SE = {
    click: t => tone(t, 1320, 0.05, { wave: 'sine', vol: 0.18, out: seGain, release: 0.04 }),
    tile: t => { noise(t, 0.06, { vol: 0.6, freq: 2600, q: 3 }); tone(t, 1900, 0.04, { wave: 'square', vol: 0.05, out: seGain }); },
    select: t => tone(t, 880, 0.06, { wave: 'triangle', vol: 0.2, out: seGain }),
    riichi: t => [72, 76, 79, 84].forEach((n, i) => tone(t + i * 0.07, midi(n), 0.25, { wave: 'square', vol: 0.12, out: seGain })),
    call: t => [76, 81].forEach((n, i) => tone(t + i * 0.06, midi(n), 0.14, { wave: 'square', vol: 0.12, out: seGain })),
    win: t => [72, 76, 79, 84, 88, 91].forEach((n, i) => tone(t + i * 0.09, midi(n), 0.5, { wave: 'triangle', vol: 0.22, out: seGain })),
    lose: t => [67, 63, 60, 55].forEach((n, i) => tone(t + i * 0.14, midi(n), 0.35, { wave: 'triangle', vol: 0.2, out: seGain })),
    draw: t => [64, 62].forEach((n, i) => tone(t + i * 0.15, midi(n), 0.3, { wave: 'sine', vol: 0.2, out: seGain })),
    ok: t => [79, 84].forEach((n, i) => tone(t + i * 0.08, midi(n), 0.18, { wave: 'sine', vol: 0.25, out: seGain })),
    ng: t => tone(t, 150, 0.22, { wave: 'sawtooth', vol: 0.12, out: seGain }),
    unlock: t => [64, 67, 71, 74, 79, 83, 86, 91].forEach((n, i) => tone(t + i * 0.06, midi(n), 0.6, { wave: 'sine', vol: 0.18, out: seGain })),
    error: t => [0, 0.16, 0.32].forEach(d => tone(t + d, 988, 0.1, { wave: 'square', vol: 0.12, out: seGain })),
    page: t => noise(t, 0.08, { vol: 0.25, freq: 1200, q: 0.7 }),
  };
  function se(name) {
    const asset = typeof ASSETS !== 'undefined' && ASSETS.se[name];
    if (asset && asset.src) {
      if (!G.settings.se) return;
      const a = new Audio(asset.src); a.volume = fileVol(asset); a.play().catch(() => {});
      return;
    }
    if (!G.settings.se || !ensure() || !SE[name]) return;
    try { SE[name](ctx.currentTime + 0.005); } catch (e) { /* 再生不可 */ }
  }
  // 最初のタップで音を使えるようにする（ブラウザの決まり）
  document.addEventListener('pointerdown', () => {
    if (fileBgm && fileBgm.paused && G.settings.bgm) { fileBgm.play().catch(() => {}); return; }
    if ((G.settings.bgm || G.settings.se) && ensure() && G.settings.bgm && cur && !timer && !fileBgm) { const c = cur; cur = null; play(c); }
  }, { capture: true });
  const now = () => cur;
  return { play, se, refresh, now, has: name => !!(TRACKS[name] || (typeof ASSETS !== 'undefined' && ASSETS.bgm[name])) };
})();
const BGM_OF = { 'scr-skin': 'study', 'scr-title': 'title', 'scr-map': 'map', 'scr-talk': 'talk', 'scr-battle': 'battle', 'scr-end': 'title', 'scr-crash': null };
function soundToggleHtml() {
  const on = G.settings.bgm || G.settings.se;
  return `<button class="snd ${on ? 'on' : ''}" data-snd="1" aria-label="音の設定（現在 ${on ? 'オン' : 'オフ'}）" title="音の設定"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>${on ? '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>' : '<path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}</svg></button>`;
}
async function soundMenu() {
  const s = G.settings;
  const r = await modal(`<h3>サウンド</h3>
    <div class="field"><label class="ck"><input type="checkbox" id="snd-bgm" ${s.bgm ? 'checked' : ''}>BGM</label></div>
    <div class="field"><label class="ck"><input type="checkbox" id="snd-se" ${s.se ? 'checked' : ''}>効果音</label></div>
    <div class="field"><label for="snd-vol">音量</label><input type="range" id="snd-vol" min="0" max="1" step="0.05" value="${s.vol ?? 0.7}"></div>`,
  [{ t: 'すべてOFF', v: { bgm: false, se: false } }, { t: '決定', v: () => ({ bgm: $('#snd-bgm').checked, se: $('#snd-se').checked, vol: +$('#snd-vol').value }), main: true }]);
  if (r) { Object.assign(G.settings, r); store(); SND.refresh(); document.querySelectorAll('[data-snd]').forEach(b => { b.outerHTML = soundToggleHtml(); }); if (G.settings.se) SND.se('ok'); }
}
document.addEventListener('click', e => { if (e.target.closest('[data-snd]')) { e.stopPropagation(); soundMenu(); } }, true);
