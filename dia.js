// Todo ano começa com o Salmo 1.
function indiceDoDia(data) {
  // Usar o calendário local e calcular em UTC evita desvios no horário de verão.
  const dia = Date.UTC(data.getFullYear(), data.getMonth(), data.getDate());
  const dias = (dia - Date.UTC(data.getFullYear(), 0, 1)) / 86400000;
  return dias % salmos.length;
}

const audio = document.querySelector('audio');
const lista = document.querySelector('select');
const aviso = document.querySelector('p');
const repetir = document.querySelector('button');
const ids = new URLSearchParams(location.search).getAll('id');
const fixo = ids.length === 1 && salmos.find(s => s.id === ids[0]);
let atual, temporizador;

for (const s of salmos) {
  const texto = s.numero === s.gravacao ? s.titulo : 'Salmo ' + s.numero + ' (ouve-se o ' + s.gravacao + ')';
  lista.add(new Option(texto, s.id));
}
lista.onchange = () => location.search = '?id=' + lista.value;
audio.onerror = () => {
  aviso.textContent = 'Não foi possível ouvir este salmo. Confira sua conexão.';
  repetir.hidden = false;
};
repetir.onclick = () => {
  audio.load();
  audio.play().catch(() => audio.onerror());
};
audio.onplaying = () => {
  repetir.hidden = true;
  aviso.textContent = '';
};

function atualizar() {
  const agora = new Date();
  const s = fixo || salmos[indiceDoDia(agora)];
  document.querySelector('time').textContent = agora.toLocaleDateString('pt-BR', {dateStyle:'full'});
  if (atual !== s) {
    atual = s;
    lista.value = s.id;
    document.querySelector('header').textContent = fixo ? 'Livro dos Salmos' : 'Salmo do dia';
    document.querySelector('a').style.display = ids.length ? '' : 'none';
    document.title = s.titulo + ' • Salmo do dia';
    document.querySelector('h1').textContent = s.titulo;
    const nota = document.querySelector('#substituicao');
    nota.hidden = s.numero === s.gravacao;
    nota.textContent = nota.hidden ? '' : 'Enquanto preparamos o Salmo ' + s.numero + ', você pode ouvir o ' + s.titulo + '.';
    audio.setAttribute('aria-label', s.titulo);
    repetir.hidden = true;
    aviso.textContent = ids.length && !fixo ? 'Link inválido. Mostrando o salmo do dia.' : '';
    audio.hidden = !audioBaseUrl;
    if (audioBaseUrl) audio.src = new URL(s.arquivo, audioBaseUrl.replace(/\/?$/, '/'));
    else aviso.textContent += ' Áudio ainda indisponível.';
  }
  const amanha = new Date(agora);
  amanha.setHours(24,0,0,0);
  clearTimeout(temporizador);
  temporizador = setTimeout(atualizar, amanha - agora + 100);
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) atualizar();
});
atualizar();
