"""Importação de links diretos previamente autorizados."""
import csv
import hashlib
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urlsplit

privado = Path(__file__).resolve().parents[1]/'privado'
destino = privado/'originais'
destino.mkdir(parents=True,exist_ok=True)
with (privado/'licencas.csv').open(encoding='utf-8-sig',newline='') as f:
    registros = list(csv.DictReader(f))
ids = {f'salmo-{n:03}' for n in range(1,151)}
for r in registros:
    if r['id'] not in ids or r['autorizado'] != 'sim':
        raise ValueError(r['id'])
    ids.remove(r['id'])
    if not all(r[c].strip() for c in ['traducao','licenca_texto','narrador','licenca_gravacao','fonte']):
        raise ValueError('Licença incompleta')
    url = r['url']
    if urlsplit(url).scheme != 'https':
        raise ValueError('Use HTTPS')
    path = destino/(r['id']+'.original')
    if path.exists():
        if hashlib.sha256(path.read_bytes()).hexdigest() != r['sha256']:
            raise ValueError('Original diferente, arquive a versão anterior')
        continue
    with urlopen(url,timeout=90) as resposta:
        if not resposta.url.startswith('https://'):
            raise ValueError('Redirecionamento inseguro')
        dados = resposta.read()
    if hashlib.sha256(dados).hexdigest()!=r['sha256']:
        raise ValueError(r['id']+' divergente')
    with path.open('xb') as f:
        f.write(dados)
print('IDs fora do manifesto:',len(ids))
