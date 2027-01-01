@echo off
setlocal DisableDelayedExpansion
chcp 65001 >nul
set "QZPY="
if not "%~1"=="" (
  if /i "%~nx1"=="python.exe" set "QZPY=%~f1"
) else (
  if exist "%~dp0..\ComfyUI_windows_portable\python_embeded\python.exe" set "QZPY=%~dp0..\ComfyUI_windows_portable\python_embeded\python.exe"
  if exist "%~dp0..\python_embeded\python.exe" set "QZPY=%~dp0..\python_embeded\python.exe"
)
if not defined QZPY (
  echo Drag your trusted ComfyUI Python executable onto this starter.
  echo 請把已信任的 ComfyUI 所用 python.exe 拖到這個啟動檔上。
  echo 已有執行中的 ComfyUI 時，也可直接開啟 QZ ModelBridge.exe。
  pause
  exit /b 1
)
if not exist "%QZPY%" (
  echo 找不到 Python。請先確認 ComfyUI 已安裝。
  pause
  exit /b 1
)
echo ComfyUI Python
echo "%QZPY%"
echo Only run an installation you trust. 只執行您信任的 Python 與 ComfyUI。
choice /c YN /m "Start now? 確認啟動"
if errorlevel 2 exit /b 0
"%QZPY%" -I -B -X utf8 "%~dp0comfy-start.py"
if errorlevel 1 (
  pause
  exit /b 1
)
exit /b 0
