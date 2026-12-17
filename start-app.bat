@echo off
chcp 65001 > nul
setlocal

cd /d "%~dp0"
title Bitcraft素材計算機 — BitCraftMaterialsCalculator (BMC)

echo ==================================================
echo   Bitcraft素材計算機 (BMC)
echo ==================================================
echo.

where node > nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js が見つかりません。Node.js をインストールしてから再実行してください。
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [INFO] 初回起動のため依存パッケージをインストールします...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install に失敗しました。
        pause
        exit /b 1
    )
)

rem すでにポート 5173 で起動しているか高速チェック
powershell -NoProfile -Command "$c = New-Object System.Net.Sockets.TcpClient; try { $ar = $c.BeginConnect('127.0.0.1', 5173, $null, $null); if ($ar.AsyncWaitHandle.WaitOne(200) -and $c.Connected) { $c.Close(); exit 0 } } catch {}; $c.Close(); exit 1"
if %errorlevel% equ 0 (
    echo [INFO] すでに起動中のためブラウザで http://localhost:5173/ を開きます。
    start "" "http://localhost:5173/"
    timeout /t 2 > nul
    exit /b 0
)

echo [INFO] 開発サーバーを起動しています... (終了するにはこのウィンドウを閉じるか Ctrl+C)
echo [INFO] 起動完了後に自動でブラウザが開きます: http://localhost:5173/
echo.

rem サーバー起動完了を検知して自動でブラウザを開く（別プロセス）
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "for ($i=0; $i -lt 40; $i++) { Start-Sleep -Milliseconds 300; $c = New-Object System.Net.Sockets.TcpClient; try { $ar = $c.BeginConnect('127.0.0.1', 5173, $null, $null); if ($ar.AsyncWaitHandle.WaitOne(150) -and $c.Connected) { $c.Close(); Start-Process 'http://localhost:5173/'; break } } catch {}; $c.Close() }"

call npm run dev -- --port 5173

endlocal
