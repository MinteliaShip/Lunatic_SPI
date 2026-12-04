/* ===== 素材の登録表（背景・一枚絵・BGM・効果音・立ち絵） =====
  台本（story.js）からはキーの名前で呼び出します。例：{ bg: 'rooftop' } { bgm: 'tense' } { cg: 'kotatsu' }

  ■ 追加のしかた（どれも「キー: { ... }」を1行足すだけ）
    画像は次のどちらでも指定できます。
      src: 'assets/bg/cafe.webp'      … index.html と一緒に置いたファイル（相対パス）
      src: 'data:image/webp;base64,…' … ファイルを埋め込んだ文字列
    背景だけは画像のかわりに CSS でも描けます： css: 'linear-gradient(…)'

    背景   ASSETS.bg.キー    = { src | css, dim: 0〜1（暗くする量・省略可） }
    一枚絵 ASSETS.cg.キー    = { src }                       … 画面いっぱいに表示する絵
    BGM    ASSETS.bgm.キー   = { src, vol: 0〜1 }            … 音声ファイル。無ければ合成BGM（audio.js の曲名）を探す
    効果音 ASSETS.se.キー    = { src, vol: 0〜1 }            … 無ければ合成効果音（audio.js）を探す
    立ち絵 ASSETS.chara.ID_表情 = { src }                    … 例 harumi_h。既存キャラの絵の差し替えにも使える
           ASSETS.chara.ID   = { src, name: '表示名' }       … 新しい登場人物（表情なしの1枚絵）
           表情記号：n=通常 h=笑顔 s=驚き a=怒り d=落ち込み g=得意げ（無い表情は ID だけの絵 → 通常の絵の順に探す）
*/
const ASSETS = {
  bg: {
    room: { scene: 'room' }, // 部室（窓と月。既定の背景）
    night: { css: 'radial-gradient(circle at 78% 18%,#f5e7b8 0 3.5%,rgba(245,231,184,.18) 4%,transparent 10%),radial-gradient(ellipse at 50% 120%,#1b2a55 0,#0b1026 60%,#05060f 100%)' },
    corridor: { css: 'linear-gradient(90deg,rgba(0,0,0,.55),transparent 22% 78%,rgba(0,0,0,.55)),repeating-linear-gradient(90deg,#2c2648 0 120px,#241f3d 120px 124px),linear-gradient(#3a3360,#1a1630)' },
    rooftop: { css: 'radial-gradient(circle at 70% 22%,#fff6d8 0 5%,rgba(255,246,216,.2) 5.6%,transparent 13%),linear-gradient(#0c1433 0,#1d2a5c 62%,#3b3a5e 62.2%,#2a2840 100%)' },
    arcade: { css: 'radial-gradient(ellipse at 50% 40%,rgba(80,160,255,.35),transparent 60%),repeating-linear-gradient(0deg,rgba(0,0,0,.25) 0 2px,transparent 2px 4px),linear-gradient(#141a33,#05070f)' },
    table: { css: 'radial-gradient(ellipse at 50% 60%,#1d8a63 0,#0e5a40 55%,#06261b 100%)' },
    black: { css: '#000' },
    white: { css: '#f4f4f6' },
  },
  cg: {},
  bgm: {},
  se: {},
  chara: {},
  // 読み上げの声：キャラごとの高さ(pitch 0〜2)・速さ(rate)。name で端末の声の名前の一部を指定（例 'Kyoko'）。
  // 声そのものは、設定の「キャラの声」で選んだもの → name → 女性の声を順番に割り振り、の順で決まる
  voice: {
    _: { pitch: 1, rate: 1 },
    N: { pitch: 1.0, rate: 1.0 },
    P: { pitch: 1.15, rate: 1.05 },
    harumi: { pitch: 1.45, rate: 1.2 },
    narumi: { pitch: 1.1, rate: 0.95 },
    chikako: { pitch: 1.05, rate: 0.9 },
    aiko: { pitch: 1.3, rate: 0.82 },
    kanatarou: { pitch: 1.7, rate: 1.1 },
    hiino: { pitch: 0.92, rate: 0.88 },
  },
  // 読み上げの読み方辞書（漢字の名前などを正しく読ませる）
  yomi: { '晟美': 'たいみー', '慎子': 'ちかこ', '藍子': 'あいこ', '日美': 'はるみ', '樋乃': 'ひいの', '金太郎': 'かなたろう', '古林': 'ふるばやし', '田所浩二': 'たどころこうじ', '114514': 'いいよこいよ', '!?': '？', '!!': '！' },
};
