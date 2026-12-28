// Todo ano começa com o Salmo 1.
function indiceDoDia(data) {
  // Usar o calendário local e calcular em UTC evita desvios no horário de verão.
  const dia = Date.UTC(data.getFullYear(), data.getMonth(), data.getDate());
  const dias = (dia - Date.UTC(data.getFullYear(), 0, 1)) / 86400000;
  return dias % salmos.length;
}

const quadro = document.querySelector('iframe');
const ouvir = document.querySelector('button');
let player;
let videoAtual;
let temporizador;

function reproduzir() {
  player.unMute();
  player.playVideo();
}

ouvir.addEventListener('click', reproduzir);

window.onYouTubeIframeAPIReady = function () {
  new YT.Player(quadro, {
    events: {
      onReady(evento) {
        player = evento.target;
        reproduzir();
      },
      onAutoplayBlocked() {
        ouvir.hidden = false;
      },
      onStateChange(evento) {
        if (evento.data === YT.PlayerState.PLAYING) ouvir.hidden = true;
      },
      onError() {
        ouvir.hidden = true;
      }
    }
  });
};

function atualizar() {
  const agora = new Date();
  const indice = indiceDoDia(agora);
  const link = salmos[indice];
  const video = new URL(link).searchParams.get('v');
  const titulo = 'Salmo ' + (indice + 1);
  document.title = titulo + ' • Salmo do dia';
  document.querySelector('h1').textContent = titulo;
  const data = document.querySelector('time');
  data.textContent = agora.toLocaleDateString('pt-BR', {dateStyle: 'full'});
  document.querySelector('a').href = link;
  quadro.title = titulo + ' • Bíblia JFA Offline';
  if (video !== videoAtual) {
    videoAtual = video;
    ouvir.hidden = true;
    if (player) {
      player.loadVideoById(video);
    } else {
      // A tentativa automática ocorre em onReady, com o detector de bloqueio ativo.
      const url = new URL('https://www.youtube-nocookie.com/embed/' + video);
      url.search = 'enablejsapi=1&controls=0&playsinline=1&rel=0&fs=0';
      url.searchParams.set('origin', location.origin);
      quadro.src = url.href;
    }
  }

  const amanha = new Date(agora);
  amanha.setHours(24, 0, 0, 0);
  clearTimeout(temporizador);
  temporizador = setTimeout(atualizar, amanha - agora + 100);
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) atualizar();
});
atualizar();
