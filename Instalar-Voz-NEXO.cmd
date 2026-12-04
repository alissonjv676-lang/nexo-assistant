@echo off
setlocal
cd /d "%~dp0"
echo NEXO - Instalacao opcional do reconhecimento de voz offline.
echo Usa Python local, PyPI e o modelo de portugues do site oficial Vosk.
echo Nao usa microfone, nao ativa IA generativa e nao exige administrador.
echo.
choice /C SN /M "Instalar agora"
if errorlevel 2 exit /b 0
where py.exe >nul 2>nul
if errorlevel 1 goto missing
py -3.11 -c "import sys;assert sys.maxsize > 2**32" >nul 2>nul
if not errorlevel 1 goto py311
py -3.12 -c "import sys;assert sys.maxsize > 2**32" >nul 2>nul
if not errorlevel 1 goto py312
goto missing
:py311
py -3.11 "%~dp0setup-voice.py"
goto result
:py312
py -3.12 "%~dp0setup-voice.py"
goto result
:missing
echo Instale Python 3.11 ou 3.12 de 64 bits com o Python Launcher (py).
echo https://www.python.org/downloads/windows/
echo Depois abra este arquivo novamente.
pause
exit /b 1
:result
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" echo A instalacao falhou. Copie a mensagem acima para diagnostico.
pause
exit /b %RESULT%
