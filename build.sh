#!/bin/sh
# ルナティックリアル麻雀：index.html を作る（macOS / Linux）
#   ./build.sh              素材を埋め込んで作る
#   ./build.sh --no-embed   素材は外部ファイルのまま作る
cd "$(dirname "$0")" || exit 1

if command -v python3 >/dev/null 2>&1; then PY=python3
elif command -v python >/dev/null 2>&1; then PY=python
else
  echo "Python 3 が見つかりません。https://www.python.org/ から入れてください。"
  exit 1
fi

# assets/ に画像があるときだけ Pillow を確認する
if [ -d assets ] && find assets -type f \( -iname '*.png' -o -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.webp' -o -iname '*.gif' -o -iname '*.bmp' \) | grep -q . ; then
  if ! "$PY" -c "import PIL" >/dev/null 2>&1; then
    echo "画像の縮小に使う Pillow が入っていません。"
    printf "いま入れますか？ [y/N] "
    read -r ans
    case "$ans" in
      y|Y) "$PY" -m pip install --user pillow || exit 1 ;;
      *) echo "中止しました（埋め込まずに作るなら ./build.sh --no-embed）"; exit 1 ;;
    esac
  fi
fi

"$PY" build.py "$@"
status=$?
if [ $status -eq 0 ]; then echo "できあがり：$(pwd)/index.html"; else echo "ビルドに失敗しました（上のメッセージを確認してください）"; fi
exit $status
