@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
if exist "Yang.exe" goto run
echo Preparing Xiao Yang for Windows...
set "CSC=%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" goto compiler
if not exist "pet\Yang.cs" goto missing
if not exist "pet\Yang.ico" goto missing
if exist "pet\dist\Yang.pak" goto build
if not exist "pet\bake.mjs" goto missing
where.exe node.exe >nul 2>nul
if errorlevel 1 goto node
echo Rendering the source animation. This may take a few minutes.
node.exe "pet\bake.mjs"
if errorlevel 1 goto failed
:build
echo Building the offline desktop pet...
"%CSC%" /nologo /target:winexe /optimize+ /codepage:65001 /r:System.Windows.Forms.dll /r:System.Drawing.dll /win32icon:pet\Yang.ico /resource:pet\dist\Yang.pak,Yang.pak /out:pet\dist\Yang-check.exe pet\Yang.cs
if errorlevel 1 goto failed
echo Checking all embedded frames...
start "" /wait "pet\dist\Yang-check.exe" --self-test
if errorlevel 1 goto failed
move /y "pet\dist\Yang-check.exe" "Yang.exe" >nul
if errorlevel 1 goto failed
:run
start "" ".\Yang.exe"
if errorlevel 1 goto failed
popd
exit /b 0
:compiler
echo The Windows .NET Framework 4.x C# compiler was not found.
goto failed
:node
echo Source builds use Node.js 24. Use Yang-Windows.zip for pre-rendered art.
goto failed
:missing
echo Please extract the entire Yang-Windows.zip before launching.
:failed
echo Could not start Xiao Yang. Check the message above.
popd
pause
exit /b 1
