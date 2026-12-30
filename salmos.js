const audioBaseUrl = "https://salmos-audios.pages.dev/";
// Intervalos inclusivos de gravações publicadas. Com o lote completo, use [[1, 150]].
const intervalosPublicados = [[1, 41], [43, 63], [65, 70]];
const numeros = Array.from({length: 150}, (_, i) => i + 1);
const disponiveis = numeros.filter(n => intervalosPublicados.some(([inicio, fim]) => n >= inicio && n <= fim));
let proximo = 0;
const salmos = numeros.map(numero => {
  const id = 'salmo-' + String(numero).padStart(3, '0');
  const gravacao = disponiveis.includes(numero) ? numero : disponiveis[proximo++ % disponiveis.length];
  const arquivo = 'salmo' + String(gravacao).padStart(3, '0') + '.mp3';
  return {numero, id, gravacao, arquivo, titulo: 'Salmo ' + gravacao};
});
