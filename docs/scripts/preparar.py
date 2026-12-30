"""Processa exclusivamente o lote autorizado em docs/privado/originais."""
from pathlib import Path
import csv, hashlib, re, shutil, statistics, subprocess, sys

docs = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(docs/'.tools'))
ff = shutil.which('ffmpeg')
if not ff:
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()

def executar(*args):
    r = subprocess.run([ff, '-nostdin', '-hide_banner', '-xerror', *args],
                       capture_output=True, encoding='utf8', errors='replace')
    if r.returncode:
        raise ValueError(r.stderr[-500:])
    return r.stderr

def analisar(path):
    log = executar('-i', path, '-map', '0:a:0', '-af', 'volumedetect', '-f', 'null', '-')
    h,m,s = re.search(r'Duration: (\d+):(\d+):([\d.]+)', log).groups()
    volume = float(re.search(r'mean_volume: ([-\d.]+)', log)[1])
    pico = float(re.search(r'max_volume: ([-\d.]+)', log)[1])
    return int(h)*3600+int(m)*60+float(s), volume, pico, log

raiz = docs/'privado'
saida = raiz/'publico'/'audios'
saida.mkdir(parents=True, exist_ok=True)
ok = raiz/'lote.txt'
ok.write_text('')
vistos = {}
dados = []
for n in range(1,151):
    id = f'salmo-{n:03}'
    arquivos = list((raiz/'originais').glob(id+'.*'))
    if len(arquivos)!=1:
        print(id, 'ausente ou ambíguo')
        continue
    try:
        original = arquivos[0]
        destino = saida/f'salmo{n:03}.mp3'
        dur, _, _, info = analisar(original)
        if dur < 2:
            raise ValueError('curto demais')
        if re.search(r'Audio: mp3.*44100 Hz, mono, .* (64|96) kb/s', info):
            shutil.copyfile(original, destino)
        else:
            executar('-y','-i',original,'-map','0:a:0','-map_metadata','-1',
                     '-ac','1','-ar','44100','-codec:a','libmp3lame','-b:a','64k',destino)
        tempo, media, pico, _ = analisar(destino)
        tamanho = destino.stat().st_size
        if abs(tempo-dur) > .3 or tamanho > 25*1024**2 or media < -60:
            raise ValueError('duração, tamanho ou silêncio')
        chave = hashlib.sha256(destino.read_bytes()).hexdigest()
        if chave in vistos:
            raise ValueError('duplicado de '+vistos[chave])
        vistos[chave] = id
        dados.append((id,tamanho,tempo,media,pico,chave))
    except (OSError, ValueError, AttributeError) as erro:
        print(id, erro)
with (raiz/'controle.csv').open('w',newline='') as f:
    w = csv.writer(f)
    w.writerow(['id','bytes','segundos','media_db','pico_db','sha256'])
    w.writerows(dados)
print(len(dados), 'arquivos válidos, bytes:', sum(d[1] for d in dados))
if len(dados)!=150:
    sys.exit(1)
mediana = statistics.median(d[3] for d in dados)
for id,_,_,media,pico,_ in dados:
    if abs(media-mediana)>6 or pico>=0:
        print('Revisar volume ou pico:', id)
ok.write_text(hashlib.sha256((raiz/'controle.csv').read_bytes()).hexdigest())
