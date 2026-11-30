@echo off
rem Build APK release Galangan Mobile lewat EAS Build (cloud). Lihat docs\BUILD-APK.md.
setlocal
cd /d "%~dp0.."

set "EAS=npx --yes eas-cli@latest"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js tidak ditemukan. Pasang Node.js terlebih dahulu.
  goto :gagal
)

if not exist node_modules (
  echo === Memasang dependensi ===
  call npm ci
  if errorlevel 1 goto :gagal
)

echo === Typecheck ===
call npx tsc --noEmit
if errorlevel 1 goto :gagal

echo === Lint ===
call npx expo lint
if errorlevel 1 goto :gagal

echo === Cek login Expo ===
call %EAS% whoami
if errorlevel 1 (
  call %EAS% login
  if errorlevel 1 goto :gagal
)

rem Alamat default diambil dari .env.local, bisa diganti saat ditanya.
set "API_URL="
if exist .env.local (
  for /f "usebackq tokens=1,* delims==" %%A in (".env.local") do (
    if "%%A"=="EXPO_PUBLIC_API_URL" set "API_URL=%%B"
  )
)

echo.
echo Alamat server default yang ditanam di APK, tanpa /api/v1.
if defined API_URL echo Tekan Enter untuk memakai: "%API_URL%"
set /p "API_URL=Alamat server: "
if not defined API_URL (
  echo Alamat server wajib diisi.
  goto :gagal
)

echo.
echo Alamat server : "%API_URL%"
echo Profil build  : preview ^(APK^)
echo Alamat ini akan disimpan di environment "preview" pada project EAS.
set "LANJUT="
set /p "LANJUT=Lanjutkan build? (y/N): "
if /i not "%LANJUT%"=="y" (
  echo Dibatalkan.
  goto :selesai
)

echo === Menyimpan alamat server di EAS ===
call %EAS% env:set --name EXPO_PUBLIC_API_URL --value "%API_URL%" --environment preview --visibility plaintext
if errorlevel 1 goto :gagal

echo === Build APK ===
call %EAS% build --platform android --profile preview
if errorlevel 1 goto :gagal

echo.
echo Build selesai. Buka link di atas dari HP untuk mengunduh dan memasang APK.

:selesai
pause
exit /b 0

:gagal
echo.
echo Build gagal. Periksa pesan di atas.
pause
exit /b 1
