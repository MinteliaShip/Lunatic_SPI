@echo off
chcp 65001 >nul
rem ルナティックリアル麻雀：index.html を作る（Windows）
rem   build.bat              素材を埋め込んで作る
rem   build.bat --no-embed   素材は外部ファイルのまま作る
setlocal
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"

set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY (where python >nul 2>nul && set "PY=python")
if not defined PY (
  echo Python 3 が見つかりません。https://www.python.org/ から入れてください。
  echo （インストール時に「Add python.exe to PATH」にチェック）
  goto :end_fail
)

rem assets フォルダに画像があるときだけ Pillow を確認する
set "HASIMG="
if exist assets (
  for /r assets %%F in (*.png *.jpg *.jpeg *.webp *.gif *.bmp) do set "HASIMG=1"
)
if defined HASIMG (
  %PY% -c "import PIL" >nul 2>nul
  if errorlevel 1 (
    echo 画像の縮小に使う Pillow が入っていません。
    choice /m "いま入れますか"
    if errorlevel 2 (
      echo 中止しました（埋め込まずに作るなら build.bat --no-embed）
      goto :end_fail
    )
    %PY% -m pip install --user pillow
    if errorlevel 1 goto :end_fail
  )
)

%PY% build.py %*
if errorlevel 1 goto :end_fail
echo できあがり：%cd%\index.html
goto :end_ok

:end_fail
echo ビルドに失敗しました（上のメッセージを確認してください）
if "%~1"=="" pause
exit /b 1

:end_ok
if "%~1"=="" pause
exit /b 0
