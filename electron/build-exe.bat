@echo off
echo ============================================
echo   AnkaOS X - Tek Dosya Windows EXE Derleyici
echo ============================================
echo.
echo [1/3] Bagimliliklar kontrol ediliyor...
call npm install --legacy-peer-deps
call npm install --save-dev --legacy-peer-deps electron electron-builder
echo.
echo [2/3] Arayuz derleniyor (Vite)...
call npm run build
echo.
echo [3/3] Portable .EXE olusturuluyor...
call npx electron-builder --win portable --config electron/electron-builder.json
echo.
echo Tamamlandi! Cikti dosyasi: release\AnkaOS-X-Portable.exe
pause
