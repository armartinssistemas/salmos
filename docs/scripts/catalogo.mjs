import {readFileSync, writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../../', import.meta.url)));
const site = 'https://armartinssistemas.github.io/salmos/';
const {audioBaseUrl, salmos} = runInNewContext(readFileSync('pages/salmos.js','utf8')+'\n;({audioBaseUrl,salmos})');
const verificar = process.argv.includes('--verificar');
const previa = process.argv.includes('--previa');
const base = audioBaseUrl.replace(/\/?$/, '/');
if ((verificar || previa || audioBaseUrl) && !base.startsWith('https://')) throw Error('Configure HTTPS em salmos.js');
const linhas = ['numero,id,url_nfc,url_mp3,status,salmo_reproduzido,temporario'];
const hash = data => createHash('sha256').update(data).digest('hex');
async function baixar(url, headers={}) {
  const r = await fetch(url,{headers,signal:AbortSignal.timeout(30000)});
  if (!r.ok || !r.url.startsWith('https:')) throw Error(url+' '+r.status);
  return r;
}
if (verificar) {
  for (const path of ['salmos.js','dia.js']) {
    const r = await baixar(site+path);
    if (hash(await r.text().then(t=>t.replaceAll('\r',''))) !== hash(readFileSync('pages/'+path,'utf8').replaceAll('\r',''))) throw Error('Site desatualizado: '+path);
  }
}
for (const {numero,id,arquivo,gravacao} of salmos) {
  const nfc = site+'?id='+id;
  const mp3 = audioBaseUrl ? new URL(arquivo,base).href : '';
  let status = 'pendente';
  if (verificar || previa) {
    try {
      const local = readFileSync((process.argv.includes('--processados') ? 'docs/privado/publico/audios/' : 'docs/medias/')+arquivo);
      const r = await baixar(mp3);
      if (!/^audio\/mpeg\b/i.test(r.headers.get('content-type')) || hash(Buffer.from(await r.arrayBuffer())) !== hash(local)) throw Error('MIME ou conteúdo');
      const trecho = await baixar(mp3,{Range:'bytes=10-99'});
      if (trecho.status!==206 || trecho.headers.get('content-range')!=='bytes 10-99/'+local.length ||
          !local.subarray(10,100).equals(Buffer.from(await trecho.arrayBuffer()))) throw Error('Range');
      console.log(id,r.headers.get('cache-control'),trecho.headers.get('cf-cache-status'));
      if (verificar) {
        const html = await (await baixar(nfc)).text();
        if (!html.includes('<audio controls')) throw Error('Player ausente');
        status = 'HTTP verificado';
      }
    } catch(e) {
      console.error(id,e.message);
      status = 'falha';
      process.exitCode = 1;
    }
  }
  linhas.push([numero,id,nfc,mp3,status,gravacao,numero === gravacao ? 'não' : 'sim'].join(','));
}
if (!previa) writeFileSync('docs/nfc.csv','\uFEFF'+linhas.join('\r\n')+'\r\n');
