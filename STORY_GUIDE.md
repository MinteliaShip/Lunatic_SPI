# 台本の書き方（会話エンジン）

会話は `story.js` の `SCRIPTS` に書きます。1つの台本は「行」の並びで、行は **セリフ** と **命令** の2種類です。
ウディタのコモンイベントのように、別の台本を呼び出して使い回せます。

## セリフ

```js
['話す人ID', '表情', '本文', '衣装（省略可）']
```

- 話す人ID：`P`＝主人公、`N`＝ナレーション、`harumi` `narumi` `chikako` `aiko` `hiino` `kanatarou`、または `assets.js` に登録した新しい人物
- 表情：`n` 通常／`h` 笑顔／`s` 驚き／`a` 怒り／`d` 落ち込み／`g` 得意げ
- 本文の `{P}` は主人公の名前に置き換わります
- 立ち位置は自動です。すでに出ている人はその場所、いなければ主人公は左、ほかの人は右に立ちます

## 命令

| 命令 | 書き方 | 内容 |
|---|---|---|
| 背景 | `{ bg: 'rooftop' }` | 背景を切り替える（`assets.js` の `ASSETS.bg`） |
| BGM | `{ bgm: 'tense' }` ／ `{ bgm: null }` | 曲を変える／止める |
| 効果音 | `{ se: 'error' }` | 効果音を鳴らす |
| 一枚絵 | `{ cg: 'kotatsu' }` ／ `{ cg: null }` | 画面いっぱいの絵を出す／消す |
| 待つ | `{ wait: 800 }` | ミリ秒だけ待つ |
| 揺れ | `{ shake: 2 }` | 画面を揺らす（1〜3） |
| フラッシュ | `{ flash: '#fff' }` | 画面を一瞬光らせる（色を指定） |
| 立たせる | `{ char: 'aiko', at: 'l', ex: 'h' }` | 左（`l`）か右（`r`）に人物を出す |
| 下げる | `{ hide: 'r' }` ／ `{ hide: 'all' }` | 人物を消す |
| フラグ | `{ set: 'met_kana' }` ／ `{ set: 'route', v: 'help' }` | 値を記録する（セーブと引き継ぎコードにも残る） |
| 足す | `{ add: 'kindness', v: 1 }` | 数を足す |
| 呼び出し | `{ call: '台本名' }` | 別の台本を再生して、終わったら戻る |
| 条件 | `{ if: 'shards>=2', then: [...], else: [...] }` | 条件で分ける。`then` の代わりに `call: '台本名'` も可 |
| 選択肢 | `{ choice: [['助ける','help'], ['逃げる','run']], to: 'route' }` | 選んだ値をフラグに入れる |
| 振り分け | `{ branch: [['cha>=5 && aff>=5','end_leader'], ['aff>=5','end_friend']], else: 'end_normal' }` | 上から順に条件を調べ、最初に合った台本を再生する |
| エンド回収 | `{ ending: 'leader' }` | そのエンドを回収済みにする（`story.js` の `ENDINGS` に一覧） |
| 処理 | `{ run: 'crash' }` | プログラム側に登録した処理を呼ぶ（`TALK_HOOKS`） |
| 終了 | `{ end: true }` | その場で会話を終える |

`then` と `else` には「台本名」「行の配列」「命令1つ」のどれでも書けます。
選択肢の項目は `{ t: '助ける', then: [...] }` や `{ t: '逃げる', call: '台本名' }` の形でも書けます。

### 条件の書き方

- `shards>=2`：月のかけらの数。ほかに `stage`、`navi`（ナビを使った対局数）、`points`、`cleared` が使えます
- `cha` `aff` `inm`：カリスマ度・好感度・淫夢度。フラグ名が `ch_` で始まる選択肢の値（A・B・C）を数えたものです
  - 本編の選択肢は `{ choice: [{ t: '…', v: 'A', then: [...] }, …], to: 'ch_マスID' }` の形です
  - A＝カリスマ度、B＝好感度、C＝淫夢度が上がります。同じマスで選び直すと上書きされます
- `route==help`：フラグの値を比べる。比較には `== != >= <= > <` が使えます
- `met_kana`／`!met_kana`：フラグがある／ない
- `stage>=3 && navi>=5`、`a || b`：かつ／または

## 例

```js
s1svc: [
  { bg: 'corridor' },
  ['N', '', '日美に止められた右の扉を、そっと開けてみた。'],
  { bg: 'arcade' }, { bgm: 'tense' },
  ['P', 'g', 'こういうの、押すなって言われると押したくなるよね。ぽちっ。'],
  { se: 'error' }, { flash: '#fff' }, { shake: 2 }, { wait: 400 },
],
final: [
  { bg: 'rooftop' }, { bgm: 'tense' },
  ['N', '', '屋上。満月。なぜか、こたつ。'],
  { if: 'shards>=2', call: 'final_shards', else: { if: 'shards==1', call: 'final_shard1' } },
],
```

## 素材を足す（assets.js）

```js
ASSETS.bg.cafe      = { src: 'assets/bg/cafe.webp' };            // 背景（画像ファイル）
ASSETS.bg.sunset    = { css: 'linear-gradient(#f80,#424)' };     // 背景（CSSで描く）
ASSETS.cg.kotatsu   = { src: 'assets/cg/kotatsu.webp' };         // 一枚絵
ASSETS.bgm.theme    = { src: 'assets/bgm/theme.mp3', vol: 0.6 }; // BGM（音声ファイル）
ASSETS.se.door      = { src: 'assets/se/door.mp3' };             // 効果音
ASSETS.chara.harumi_h = { src: 'assets/chara/harumi_h.webp' };   // 既存の立ち絵の差し替え
ASSETS.chara.master = { src: 'assets/chara/master.webp', name: 'マスター' }; // 新しい人物
```

- 画像・音声ファイルは `assets/` の下に置きます（例：`assets/bg/cafe.webp`）。
- `python3 build.py` を実行すると、`assets/…` を指す素材は自動で `index.html` の中に埋め込まれます。ファイル1枚で配れます。
  - 画像は長辺と容量の上限まで自動で縮め、WebP に変換します。透過は保たれます。

    | フォルダ | 長辺の上限 | 1枚の上限 |
    |---|---|---|
    | `assets/bg/` | 1600px | 350KB |
    | `assets/cg/` | 1600px | 450KB |
    | `assets/chara/` | 768px | 160KB |
    | そのほか | 1280px | 300KB |

    上限は `build.py` の `LIMITS` で変えられます。容量に収まらなければ、まず画質を下げ、次に寸法を縮めます。
  - 音声はそのまま埋め込みます。1つ2MBを超えると、ビルドを止めて知らせます。
  - 変換結果は `.build_cache/` に残るので、2回目からはすぐ終わります。
  - `index.html` 全体が12MBを超えると注意が出ます。16MBを超えると公開できないため、ビルドを止めます。
  - 説明文（コメント）の中に書いたパスは無視します。
- `python3 build.py --no-embed` とすると埋め込まずに作ります。このときは `assets/` フォルダを `index.html` と一緒に置いてください。
- `data:` で始まる埋め込み文字列を直接書くこともできます。
- 立ち絵は正方形・背景透過・上半身の絵を想定しています。
- 音声ファイルのBGMや効果音が登録されていない名前は、合成音源（`audio.js`）から探します。
- 合成BGMは `study` `title` `map` `talk` `battle` `mini` `tense` `calm` の8曲です。
- 合成効果音は `click` `tile` `select` `riichi` `call` `win` `lose` `draw` `ok` `ng` `unlock` `error` `page` です。

## 読み上げ（フルボイス）

- 会話画面の VOICE ボタン、または設定の「会話の読み上げ」でオン・オフします。
- 端末の音声合成（日本語の声）で読み上げます。声の種類は、端末やブラウザによって変わります。
- 男性の声（Otoya・Hattori・Ichiro・Keita など）は使わず、女性の声をキャラごとに順番に割り振ります。
- 設定の「キャラの声」で、キャラごとに声を選んで ▶ で試し聞きできます。
- キャラごとの声の高さ・速さは `assets.js` の `ASSETS.voice` で変えます。
  - `pitch`：声の高さ（0〜2）
  - `rate`：速さ
  - `name`：端末の声の名前の一部（例 `'Kyoko'`、`'Haruka'`）
  - `pick`：何番目の日本語の声を使うか
- 読み間違える言葉は、`ASSETS.yomi` に「表記: 読み」で足します。
