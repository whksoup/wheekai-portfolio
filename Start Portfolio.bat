@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "PORTFOLIO_ROOT=%~dp0"
if exist "%PORTFOLIO_ROOT%site\present\intro\index.html" if exist "%PORTFOLIO_ROOT%runtime\node.exe" goto run

rem A Git checkout contains the launcher. Cache the matching release on first use.
set "PORTFOLIO_DIGEST="
if exist "%~dp0localhost\snapshot.sha256" set /p PORTFOLIO_DIGEST=<"%~dp0localhost\snapshot.sha256"
if not defined PORTFOLIO_DIGEST goto help
set "PORTFOLIO_CACHE=%LOCALAPPDATA%\WheekaiPortfolio\%PORTFOLIO_DIGEST%"
set "PORTFOLIO_ROOT=%PORTFOLIO_CACHE%\"
if exist "%PORTFOLIO_ROOT%site\present\intro\index.html" if exist "%PORTFOLIO_ROOT%runtime\node.exe" goto run

set "PORTFOLIO_WORK=%LOCALAPPDATA%\WheekaiPortfolio\download-%RANDOM%-%RANDOM%"
if exist "%PORTFOLIO_WORK%" goto help
mkdir "%PORTFOLIO_WORK%\files" || goto help
set "PORTFOLIO_ZIP=%PORTFOLIO_WORK%\release.zip"
set "PORTFOLIO_STAGE=%PORTFOLIO_WORK%\files"
echo Downloading the 2 December 2026 portfolio for first use...
curl.exe --fail --location --retry 2 --output "%PORTFOLIO_ZIP%" "https://github.com/whksoup/wheekai-portfolio/releases/download/localhost-2026-12-02.1/portfolio-localhost-windows-x64.zip" || goto help
powershell.exe -NoLogo -NoProfile -NonInteractive -Command "$sha = [Security.Cryptography.SHA256]::Create(); $stream = [IO.File]::OpenRead($env:PORTFOLIO_ZIP); try { $actual = [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-',''); if ($actual -ne $env:PORTFOLIO_DIGEST) { throw 'The download checksum does not match this release.' } } finally { $stream.Dispose(); $sha.Dispose() }" || goto help
tar.exe -xf "%PORTFOLIO_ZIP%" -C "%PORTFOLIO_STAGE%" || goto help
if not exist "%PORTFOLIO_STAGE%\site\present\intro\index.html" goto help
if not exist "%PORTFOLIO_STAGE%\runtime\node.exe" goto help
powershell.exe -NoLogo -NoProfile -NonInteractive -Command "try { [IO.Directory]::Move($env:PORTFOLIO_STAGE,$env:PORTFOLIO_CACHE) } catch { if (-not [IO.File]::Exists([IO.Path]::Combine($env:PORTFOLIO_CACHE,'runtime','node.exe'))) { throw } }" || goto help
del /q "%PORTFOLIO_ZIP%"
if not exist "%PORTFOLIO_STAGE%" rmdir "%PORTFOLIO_WORK%"

:run
"%PORTFOLIO_ROOT%runtime\node.exe" "%~dp0localhost\serve.cjs" "%PORTFOLIO_ROOT%site"
if errorlevel 1 goto help
exit /b 0

:help
echo Download portfolio-localhost-windows-x64.zip from the release below.
echo Extract All, then double-click Start Portfolio.bat in the extracted folder.
echo https://github.com/whksoup/wheekai-portfolio/releases/tag/localhost-2026-12-02.1
pause
exit /b 1
