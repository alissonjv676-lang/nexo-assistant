"""Explicit one-time NEXO Vosk setup for Windows x64. Does not access the microphone."""
from pathlib import Path
import os
import platform
import shutil
import subprocess
import sys
import tempfile
import urllib.request
import zipfile

MODEL = 'vosk-model-small-pt-0.3'
URL = 'https://alphacephei.com/vosk/models/' + MODEL + '.zip'


def valid_model(folder):
    return (folder / 'am' / 'final.mdl').is_file() and (folder / 'conf' / 'model.conf').is_file()


def install_model(root):
    target = root / MODEL
    if valid_model(target):
        print('Modelo de portugues ja instalado.')
        return
    with tempfile.TemporaryDirectory(prefix='download-', dir=root) as temp:
        tmp = Path(temp)
        archive = tmp / 'model.zip'
        print('Baixando modelo oficial (aprox. 31 MB)...', flush=True)
        with urllib.request.urlopen(URL, timeout=45) as response, archive.open('wb') as out:
            total = 0
            while True:
                block = response.read(1024 * 1024)
                if not block:
                    break
                total += len(block)
                if total > 80 * 1024 * 1024:
                    raise ValueError('Arquivo de modelo maior que o esperado.')
                out.write(block)
        with zipfile.ZipFile(archive) as z:
            if sum(i.file_size for i in z.infolist()) > 250 * 1024 * 1024:
                raise ValueError('Modelo descompactado maior que o esperado.')
            for i in z.infolist():
                parts = i.filename.split('/')
                if not parts or parts[0] != MODEL or any(p in ('..', '.') or ':' in p or '\\' in p for p in parts):
                    raise ValueError('Caminho inesperado no modelo.')
                dest = tmp.joinpath(*parts)
                if i.is_dir():
                    dest.mkdir(parents=True, exist_ok=True)
                else:
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    with z.open(i) as src, dest.open('wb') as dst:
                        shutil.copyfileobj(src, dst)
        extracted = tmp / MODEL
        if not valid_model(extracted):
            raise ValueError('Modelo incompleto.')
        if target.exists():
            raise ValueError('Pasta de modelo incompleta ja existe. Renomeie a pasta indicada e tente novamente: ' + str(target))
        extracted.rename(target)


def main():
    if sys.platform != 'win32' or platform.machine().lower() not in ('amd64', 'x86_64') or sys.maxsize <= 2**32:
        raise RuntimeError('Use Python de 64 bits no Windows x64.')
    if not ((3, 9) <= sys.version_info[:2] <= (3, 12)):
        raise RuntimeError('Use Python 3.11 ou 3.12 de 64 bits.')
    local = os.environ.get('LOCALAPPDATA')
    if not local or not Path(local).is_absolute():
        raise RuntimeError('LOCALAPPDATA indisponivel.')
    root = Path(local) / 'NEXO-Recognition'
    root.mkdir(parents=True, exist_ok=True)
    env = root / 'venv'
    exe = env / 'Scripts' / 'python.exe'
    print('Preparando ambiente local em', root, flush=True)
    if not exe.is_file():
        subprocess.run([sys.executable, '-m', 'venv', str(env)], check=True)
    # Use official PyPI; don't use custom pip indexes or user config.
    subprocess.run([str(exe), '-I', '-m', 'pip', '--isolated', 'install', '--index-url', 'https://pypi.org/simple', 'vosk==0.3.45', 'sounddevice==0.5.3'], check=True)
    install_model(root)
    # Smoke-test model load without microphone or sending any audio.
    subprocess.run([str(exe), '-I', '-c', 'import vosk, sounddevice; import sys; vosk.SetLogLevel(-1); model=vosk.Model(sys.argv[1]); print("Modelo carregado.")', str(root / MODEL)], check=True)
    print('\nVosk instalado. Abra NEXO > Configuracoes > Voz local > Diagnosticar reconhecimento.')
    print('O microfone nao foi ligado. O teste da fala e feito no chat do NEXO.')


if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print('ERRO:', e, file=sys.stderr)
        sys.exit(1)
