/* ===== 起動：イベント登録とセーブ読み込み ===== */
function boot(hot) {
  loadStore(hot);
  // タイトルの星
  const stars = Array.from({ length: 60 }, (_, i) => { let s = (i + 1) * 9301 % 233280; const r = () => (s = s * 16807 % 2147483647) / 2147483647; return `<circle cx="${(r() * 100).toFixed(1)}%" cy="${(r() * 70).toFixed(1)}%" r="${(r() * 1.6 + .4).toFixed(1)}" fill="#fff" opacity="${(r() * .6 + .3).toFixed(2)}"/>`; }).join('');
  $('#sky').innerHTML = stars;
  $('#btn-new').addEventListener('click', newGame);
  $('#btn-cont').addEventListener('click', () => { if (G.save) renderMap(); });
  $('#btn-cast').addEventListener('click', cast);
  $('#btn-ends').addEventListener('click', endingList);
  $('#btn-rule').addEventListener('click', rules);
  $('#btn-set').addEventListener('click', settings);
  $('#btn-spell').addEventListener('click', spellMenu);
  $('#btn-skin').addEventListener('click', () => renderSkin('home'));
  $('#sk-snd').innerHTML = soundToggleHtml();
  bindSkin();
  bindShogi();
  $('#ver').textContent = `　ver ${APP_VERSION}`;
  $('#btn-mini').addEventListener('click', () => { miniFrom = 'title'; miniMenu(); });
  $('#mp-mini').addEventListener('click', () => { miniFrom = 'map'; miniMenu(); });
  $('#mp-back').addEventListener('click', renderTitle);
  $('#mp-stg').addEventListener('click', e => {
    const b = e.target.closest('[data-stg]');
    if (!b || b.disabled) return;
    const n = +b.dataset.stg;
    if (n < 1 || n > G.save.stage) return;
    VIEW = n >= G.save.stage ? 0 : n;
    SND.se('page');
    renderMap();
  });
  $('#mp-rule').addEventListener('click', rules);
  $('#mp-set').addEventListener('click', settings);
  $('#board').addEventListener('click', e => { const n = e.target.closest('.node'); if (n && !n.classList.contains('lock')) playNode(n.dataset.id); });
  $('#end-title').addEventListener('click', renderTitle);
  $('#scr-talk').addEventListener('click', e => {
    if (!talking) return;
    if (e.target.closest('#tk-skip')) { talking.skip(); return; }
    if (e.target.closest('#tk-auto')) { SND.se('click'); talking.auto(); return; }
    if (e.target.closest('#tk-voice')) { SND.se('click'); talking.voice(); return; }
    if (e.target.closest('#tk-log')) { SND.se('click'); talking.log(true); return; }
    if (e.target.closest('#tk-logx')) { SND.se('click'); talking.log(false); return; }
    if (e.target.closest('#tk-logv')) return;
    talking.next();
  });
  document.addEventListener('keydown', e => {
    if (talking && $('#scr-talk').classList.contains('on') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); talking.next(); }
  });
  bindBattle();
  bindMini();
  bindSpi();
  const ro = new ResizeObserver(() => drawLines());
  ro.observe($('#board'));
  window.claude?.hot?.snapshot?.(() => ({ save: G.save, settings: G.settings, points: G.points }));
  renderSkin();
}
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
