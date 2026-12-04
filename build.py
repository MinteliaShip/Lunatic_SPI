"""index.html を組み立てる。

GLOBAL：単体でも動く（node でテストできる）データ・エンジン類。
APP   ：画面まわり。1つのブロック { } に入れて、互いの const/let を共有する。順番が依存順。

素材の埋め込み：
  JS・CSS の中に 'assets/…/xxx.png' のような相対パスの文字列があれば、
  そのファイルを読んで data:URI に置き換え、index.html 1枚で動くようにする。
  画像は長辺と容量の上限まで縮めて WebP にする（上限は下の LIMITS で調整）。
  音声はそのまま埋め込む（上限を超えたら止める）。

使い方：
  python3 build.py              … 素材を埋め込んで index.html を作る
  python3 build.py --no-embed   … 素材は外部ファイルのまま（assets/ を index.html と一緒に置く）
"""
import base64
import hashlib
import io
import os
import re
import sys

GLOBAL = ['engine.js', 'shogi.js', 'spi_data.js', 'tiles.js', 'portraits.js', 'assets.js', 'chars.js', 'story.js', 'goroku.js']
APP = ['core.js', 'audio.js', 'match.js', 'game.js', 'minigames.js', 'spi_ui.js', 'spell.js', 'skin.js', 'shogi_ui.js', 'boot.js']

# ---- 素材の上限 ----
# 画像：フォルダ名で種類を決める（assets/bg/… → bg）。max_side=長辺の最大px、max_kb=1枚の最大容量
LIMITS = {
    'bg':    {'max_side': 1600, 'max_kb': 350},
    'cg':    {'max_side': 1600, 'max_kb': 450},
    'chara': {'max_side': 768,  'max_kb': 160},
    '*':     {'max_side': 1280, 'max_kb': 300},
}
AUDIO_MAX_KB = 2048          # 音声1つの上限
TOTAL_WARN_MB = 12           # index.html 全体がこれを超えたら注意（公開の上限は16MB）
IMG_EXT = ('.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp')
AUD_EXT = {'.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.opus': 'audio/ogg'}
CACHE_DIR = '.build_cache'

HERE = os.path.dirname(os.path.abspath(__file__))
ASSET_RE = re.compile(r"""(['"])((?:\./)?assets/[^'"\s]+?\.(?:png|jpe?g|webp|gif|bmp|mp3|ogg|m4a|wav|opus))\1""", re.I)


def read(f):
    # node 用の module.exports 行はブラウザでは不要
    return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\s*$", '',
                  open(os.path.join(HERE, f), encoding='utf-8').read(), flags=re.M)


def kind_of(path):
    parts = path.replace('\\', '/').split('/')
    return parts[1] if len(parts) > 2 and parts[1] in LIMITS else '*'


def shrink_image(path, lim):
    """長辺を max_side 以下、容量を max_kb 以下の WebP にする。透過は保つ。"""
    try:
        from PIL import Image
    except ImportError:
        raise SystemExit('画像の縮小には Pillow が必要です。次のコマンドで入れてください：\n  python -m pip install pillow\n（埋め込まずに作るなら --no-embed を付けて実行）')
    im = Image.open(path)
    im.load()
    has_alpha = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
    im = im.convert('RGBA' if has_alpha else 'RGB')
    side = lim['max_side']
    if max(im.size) > side:
        r = side / max(im.size)
        im = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    cap = lim['max_kb'] * 1024
    q = 85
    while True:
        buf = io.BytesIO()
        im.save(buf, 'WEBP', quality=q, method=6)
        data = buf.getvalue()
        if len(data) <= cap:
            return data, im.size, q
        if q > 50:
            q -= 8           # まず画質を下げる
        else:
            if max(im.size) <= 256:
                return data, im.size, q  # これ以上は縮めない
            im = im.resize((max(1, round(im.width * 0.85)), max(1, round(im.height * 0.85))), Image.LANCZOS)
            q = 80           # それでも重ければ寸法を縮めてやり直す


def embed(path, report):
    full = os.path.join(HERE, path)
    if not os.path.isfile(full):
        raise SystemExit(f'素材が見つかりません：{path}')
    ext = os.path.splitext(path)[1].lower()
    raw_size = os.path.getsize(full)
    if ext in AUD_EXT:
        if raw_size > AUDIO_MAX_KB * 1024:
            raise SystemExit(f'音声が大きすぎます：{path}（{raw_size // 1024}KB > 上限 {AUDIO_MAX_KB}KB）。短くするか、ビットレートを下げてください。')
        data = open(full, 'rb').read()
        report.append((path, raw_size, len(data), '音声'))
        return f'data:{AUD_EXT[ext]};base64,' + base64.b64encode(data).decode()
    lim = LIMITS[kind_of(path)]
    # 変換結果をキャッシュ（元ファイルと上限が同じなら再利用）
    st = os.stat(full)
    key = hashlib.sha1(f'{path}|{st.st_size}|{st.st_mtime_ns}|{lim}'.encode()).hexdigest()
    cache = os.path.join(HERE, CACHE_DIR, key + '.webp')
    if os.path.isfile(cache):
        data = open(cache, 'rb').read()
        note = 'キャッシュ'
    else:
        data, size, q = shrink_image(full, lim)
        os.makedirs(os.path.dirname(cache), exist_ok=True)
        open(cache, 'wb').write(data)
        note = f'{size[0]}×{size[1]} 画質{q}'
    report.append((path, raw_size, len(data), note))
    return 'data:image/webp;base64,' + base64.b64encode(data).decode()


def main():
    try:  # Windows のコンソールでも日本語を表示できるように
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    no_embed = '--no-embed' in sys.argv
    js = '\n'.join(read(f) for f in GLOBAL) + '\n{\n' + '\n'.join(read(f) for f in APP) + '\n}\n'
    css = open(os.path.join(HERE, 'style.css'), encoding='utf-8').read()
    report = []
    if not no_embed:
        memo = {}

        def in_comment(text, i):
            # /* … */ の中、または // で始まる行の中なら説明文なので置き換えない
            if text.rfind('/*', 0, i) > text.rfind('*/', 0, i):
                return True
            line = text[text.rfind('\n', 0, i) + 1:i]
            return line.lstrip().startswith('//') or ' // ' in line

        def subst(text):
            return ASSET_RE.sub(lambda m: m.group(0) if in_comment(text, m.start()) else rep(m), text)

        def rep(m):
            p = re.sub(r'^\./', '', m.group(2))
            if p not in memo:
                memo[p] = embed(p, report)
            return m.group(1) + memo[p] + m.group(1)
        js = subst(js)
        css = subst(css)
    shell = open(os.path.join(HERE, 'shell.html'), encoding='utf-8').read()
    assert '/*CSS*/' in shell and '/*JS*/' in shell
    html = shell.replace('/*CSS*/', css).replace('/*JS*/', js)
    open(os.path.join(HERE, 'index.html'), 'w', encoding='utf-8').write(html)
    total = len(html.encode('utf-8'))
    for p, a, b, note in report:
        print(f'  埋め込み {p}：{a // 1024}KB → {b // 1024}KB（{note}）')
    print(f'index.html {total / 1024 / 1024:.2f}MB' + (f'　素材{len(report)}件' if report else ''))
    if total > TOTAL_WARN_MB * 1024 * 1024:
        print(f'注意：{TOTAL_WARN_MB}MB を超えています。公開できる上限は16MBです。LIMITS を小さくしてください。')
    if total > 16 * 1024 * 1024:
        raise SystemExit('16MB を超えたため公開できません。')


if __name__ == '__main__':
    main()
