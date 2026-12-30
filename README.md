# Salmo do dia por NFC

[Salmo do dia](https://armartinssistemas.github.io/salmos/) · [Catálogo das 150 etiquetas](docs/nfc.csv) · [Código do player](pages/)

Ao aproximar o celular de uma etiqueta NFC, a pessoa abre a página no GitHub Pages e toca em reproduzir. O player usa o áudio nativo do navegador e carrega o MP3 do Cloudflare Pages sob demanda. A página funciona com HTML, CSS e JavaScript, sem instalação ou login.

## Qual endereço gravar na etiqueta?

| Uso | Endereço |
| --- | --- |
| Etiqueta com o salmo do dia | `https://armartinssistemas.github.io/salmos/` |
| Etiqueta fixa para o Salmo 23 | `https://armartinssistemas.github.io/salmos/?id=salmo-023` |
| Teste direto do áudio | [salmo023.mp3](https://salmos-audios.pages.dev/salmo023.mp3) |

**Grave apenas a URL da coluna `url_nfc` do [catálogo](docs/nfc.csv) ou a página inicial.** A coluna `url_mp3` serve para diagnóstico. Assim, uma troca de provedor de áudio preserva as etiquetas. A pasta `pages/` não entra na URL pública.

Sem identificador, a página usa a data local, percorre os 150 salmos em sequência e recomeça pelo Salmo 1 a cada 1º de janeiro. Um identificador inválido exibe um aviso e mantém a seleção diária. O seletor permite escolher outro salmo.

## Repetição temporária

As 150 posições mantêm seus identificadores. Quando falta uma gravação, o player usa uma das disponíveis, em ordem crescente e começando de novo ao fim da lista. Só as posições sem áudio avançam essa sequência. O título identifica o salmo ouvido, e um aviso informa qual gravação falta. O catálogo indica a escolha em `salmo_reproduzido` e marca as substituições com `temporario=sim`.

Após publicar novos MP3, atualize os intervalos inclusivos em `intervalosPublicados` no arquivo [pages/salmos.js](pages/salmos.js), execute `node docs/scripts/catalogo.mjs` e publique o player. As substituições podem mudar quando o acervo cresce. Com os 150 MP3 disponíveis, use `[[1, 150]]` para encerrar as repetições.

## Estado da validação

Na conferência de 30/12/2026, 68 MP3 públicos coincidiram com os arquivos locais. Os salmos 42, 64 e 71 a 150 retornaram HTTP 404. O Salmo 23 tocou no Chrome, mas o servidor respondeu HTTP 200 ao pedido parcial e o teste de avanço e retrocesso não foi concluído. A publicação do player MP3 no GitHub Pages ainda precisa ser validada.

Antes de gravar um lote de etiquetas, abra cada URL prevista em um celular, confira o salmo anunciado e teste reprodução, pausa, avanço e retrocesso. Uma linha no catálogo por si só não comprova disponibilidade.

## Estrutura do projeto

| Caminho | Finalidade |
| --- | --- |
| [pages/index.html](pages/index.html) | Interface, estilos, ilustração e controles de áudio |
| [pages/dia.js](pages/dia.js) | Calendário, seleção por ID e tratamento de erros |
| [pages/salmos.js](pages/salmos.js) | Identificadores, nomes dos arquivos e endereço-base dos MP3 |
| [docs/nfc.csv](docs/nfc.csv) | URLs das etiquetas, URLs dos MP3 e resultado da validação |
| [docs/scripts/](docs/scripts/) | Manutenção, testes e publicação opcional dos áudios |
| [.github/workflows/pages.yml](.github/workflows/pages.yml) | Publicação da interface a partir de `pages/` |
| [.gitignore](.gitignore) | Exclusões do controle de versão |

As pastas locais `docs/medias/` (MP3), `docs/privado/` (originais, autorizações e controles) e `docs/.tools/` (dependências) ficam fora do Git. Mantenha cópias de segurança separadas dos áudios e dos documentos privados.

## Executar e testar

Execute os comandos na raiz do repositório. Para servir apenas a interface no computador, use Python 3.

```powershell
python -m http.server 8000 --bind 127.0.0.1 --directory pages
```

Abra [a página local](http://127.0.0.1:8000/) ou [o Salmo 23](http://127.0.0.1:8000/?id=salmo-023). A reprodução usa o provedor configurado e requer conexão à internet.

Para os testes automatizados, use Chrome instalado e as dependências abaixo.

```powershell
python -m pip install --target docs/.tools imageio-ffmpeg playwright
python docs/scripts/testar.py
```

O [teste de navegador](docs/scripts/testar.py) simula o servidor de áudio e três tamanhos de tela. Ele verifica o calendário, a seleção, os controles e os erros. A disponibilidade pública é verificada separadamente.

## Publicar e validar

### 1. Áudios no Cloudflare Pages

1. Confira os direitos e créditos de cada gravação. O responsável pelo projeto informou ter autorização do autor para as gravações Bíblia JFA Offline. Guarde os comprovantes em `docs/privado/` e confira a licença da tradução.
2. Coloque os MP3 em `docs/medias/`, de `salmo001.mp3` a `salmo150.mp3`. Para substituir um áudio, preserve uma cópia anterior e mantenha o nome público.
3. No projeto **salmos-audios**, escolha **Create deployment → Production**. Envie o conjunto completo de MP3 na raiz da publicação, sem subpasta. O envio manual fica a cargo do responsável pelo projeto.
4. Abra um MP3 diretamente e confira a reprodução. O domínio de áudio pode retornar 404 na página inicial, pois o player fica no GitHub Pages.

### 2. Interface no GitHub Pages

Em **Settings → Pages → Build and deployment → Source**, selecione **GitHub Actions**. O [fluxo de publicação](.github/workflows/pages.yml) envia somente o conteúdo de `pages/` quando há mudanças nessa pasta ou no próprio fluxo na branch `main`. Também é possível executá-lo manualmente em `main`. Alterações isoladas no README ou em `docs/` não disparam a publicação.

### 3. Catálogo e verificação HTTP

Use Node.js 22 para executar [catalogo.mjs](docs/scripts/catalogo.mjs). Escolha o comando conforme a tarefa.

| Comando | Resultado |
| --- | --- |
| `node docs/scripts/catalogo.mjs` | Recria o CSV com os 150 status em `pendente`. Arquive o resultado anterior se precisar preservá-lo. |
| `node docs/scripts/catalogo.mjs --previa` | Compara MP3 públicos com `docs/medias/`, testa MIME e HTTP Range e registra informações de cache sem alterar o CSV. |
| `node docs/scripts/catalogo.mjs --verificar` | Confere a versão publicada dos scripts do player, verifica os áudios e as páginas NFC e atualiza o CSV. |

As verificações exigem os arquivos locais correspondentes. Uma ausência local ou uma resposta sem suporte a HTTP Range gera falha. O status `HTTP verificado` indica que as verificações técnicas passaram. Ainda é preciso ouvir o conteúdo.

## Processamento opcional de originais

Para MP3 já prontos em `docs/medias/`, use o envio manual descrito acima. Para preparar um lote completo a partir de originais, siga estas etapas.

1. Guarde um arquivo por salmo em `docs/privado/originais/`, por exemplo `salmo-001.wav`. Para importar de links diretos autorizados, execute `python docs/scripts/obter.py` com um manifesto em `docs/privado/licencas.csv`. O [importador](docs/scripts/obter.py) espera o cabeçalho `id,traducao,licenca_texto,narrador,licenca_gravacao,fonte,url,sha256,autorizado`, hash hexadecimal minúsculo e `sim` na última coluna.
2. Execute `python docs/scripts/preparar.py`. O [processador](docs/scripts/preparar.py) preserva os originais, copia MP3 compatíveis ou converte para mono a 44,1 kHz e 64 kbps. A saída fica em `docs/privado/publico/audios/`. Revise duração, volume, tamanho e hashes em `docs/privado/controle.csv`.
3. Para publicar o lote completo de 150 arquivos pela CLI, autentique-se com `npx.cmd wrangler@4 login` e use `.\docs\scripts\publicar.ps1 -Projeto salmos-audios -DireitosConfirmados` somente após conferir as licenças. O [script de publicação](docs/scripts/publicar.ps1) verifica os hashes antes do envio. Mantenha credenciais fora do repositório.
4. Acrescente `--processados` aos comandos de verificação para comparar a publicação com a saída do processador.

## Migração e recuperação

Publique os mesmos arquivos no novo provedor HTTPS. Altere apenas `audioBaseUrl` em [pages/salmos.js](pages/salmos.js), mantendo a barra final. Execute a prévia, publique a interface e valide o catálogo e a reprodução antes de desativar o endereço anterior. Preserve o domínio e o caminho do GitHub Pages, além dos identificadores NFC.

Para recuperar uma versão, restaure o lote de áudio e a revisão correspondente do código. A branch local `backup/pre-mp3` preserva a versão anterior à migração.

## Limites e condições de uso

O [Cloudflare Pages Free](https://developers.cloudflare.com/pages/platform/limits/) informa 25 MiB por arquivo, 20 mil arquivos por site e 500 builds mensais. As [requisições estáticas](https://developers.cloudflare.com/pages/functions/pricing/) são gratuitas e ilimitadas. Os [termos da CDN](https://www.cloudflare.com/service-specific-terms-application-services/) preveem restrições para tráfego concentrado em áudio. A aplicabilidade ao projeto exclusivamente de MP3 precisa ser confirmada.

O [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) restringe usos comerciais, incluindo lojas e serviços de software comerciais. Mantenha a página de escuta pública e gratuita. Revise os termos dos dois provedores antes de ampliar a distribuição dos produtos NFC.
