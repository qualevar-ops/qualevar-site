# Kits de marketing do CMO: como funciona

Papéis (14/12/2026): o CMO (ChatGPT) produz os kits; o Claude valida, agenda, publica e mede. O responsável aprova.

1. **Chegada.** O kit (zip) é extraído sem alteração em `content/social/kits/kit-NN/`, com `LEIA_ME.md`, `calendario.csv`
   (dia_relativo, formato, arquivo, legenda, hashtags), `feed/NN/*.jpg` (1080×1350), `stories/*.jpg` (1080×1920),
   `reels/NN.mp4` + `reels/NN_capa.jpg` (1080×1920).
2. **Validação técnica automática** (`scripts/social/kit.mjs`, workflow `kits`): dimensões, formato, tamanho, codec,
   duração, quadros por segundo, legenda (2.200 caracteres) e hashtags (30). Resultado em `VALIDACAO.md` e `kit.json`.
   Reels sem áudio ou com cor fora do padrão ganham uma versão de envio (`.envio.mp4`) com imagem idêntica.
3. **Revisão humana**: recortes da grade (3:4), áreas seguras de Stories e Reels, textos e dados técnicos. Problemas vão
   para o CMO; nada é redesenhado aqui.
4. **Aprovação**: só depois da aprovação visual do responsável é criado `APROVADO.md` (`aprovado_em: AAAA-MM-DD`,
   opcional `inicio: AAAA-MM-DD`). Dia relativo 1 = dia seguinte à aprovação (ou `inicio`).
5. **Publicação**: uma peça por horário (12h e 19h de Brasília, em alternância para testar), pela API oficial, sem
   duplicar. ID, data, status e link ficam em `kit.json` e em `content/social/publicacoes.csv`.
   `ops/pausa-instagram.md` suspende tudo.
6. **Métricas**: 48 h e 7 dias (Stories: 24 h) em `RESULTADOS.md`, para encaminhar ao CMO. O que a API não fornece
   aparece como indisponível.

## Atualização de 14/12/2026 (novo padrão criativo)

- **Kit 01 reprovado** pelo responsável após as simulações: `content/social/kits/kit-01/REPROVADO.md`. Um kit com
  esse arquivo nunca é agendado nem publicado; os arquivos ficam preservados como histórico.
- **Kit 02 (novas artes do CMO)**: seis artes de feed em PNG 1122×1402 (4:5), preservadas sem alteração em
  `content/social/kits/kit-02/feed/`. Chegaram sem calendário nem legendas; ficam bloqueadas ("legenda ausente")
  até o CMO enviar `calendario.csv`.
- **Formatos aceitos agora**: JPEG ou PNG, em qualquer resolução dentro das proporções do Instagram (feed 4:5 a
  1,91:1; Stories 9:16). Post de imagem única (`feed/NN_nome.png`) ou carrossel (`feed/NN/*.png`). Quando a arte
  não está em JPEG de 1080 px, a importação gera `<arquivo>.envio.jpg` (mesma arte, só redimensionada para
  1080 px, qualidade máxima) para a API, que só aceita JPEG. O original nunca é alterado.
- **Sem `calendario.csv`**: as peças são listadas pelos arquivos em ordem alfabética, para validação e simulação.
- **Simulações para aprovação** (`scripts/social/simular_kit.py`, geradas pelo workflow `kits` sempre que um kit chega
  ou muda): `simulacao/grade.jpg` (perfil com o recorte real 3:4, na ordem do calendário), `simulacao/recortes.jpg`
  (áreas que somem na grade 3:4, no feed 4:5 dos Reels e sob a interface de Stories e Reels, com a margem de
  segurança) e `simulacao/celular.jpg` (tamanho real de celular). Não alteram nenhuma arte.

### O que o CMO precisa enviar em cada kit

1. Artes finais (JPEG ou PNG; feed 4:5, ideal 1080×1350; Stories e capas de Reels 1080×1920).
2. `calendario.csv` com `dia_relativo,formato,arquivo,legenda,hashtags` (uma linha por publicação, na ordem desejada).
3. `LEIA_ME.md` com observações (opcional).

## Atualização de 14/12/2026 (direção criativa aprovada)

- O padrão das novas artes (Kit 02) é a referência do Instagram. A aprovação é da direção criativa, **não** da
  publicação automática: nada é publicado sem `APROVADO.md` no kit e sem a retirada de `ops/pausa-instagram.md`.
- **Arquivos mestres**: as artes como o CMO entregou (PNG/JPEG/MP4) nunca são alteradas nem recomprimidas. Para a API
  são geradas cópias `*.envio.1080.jpg` (JPEG de qualidade máxima, cor 4:4:4, 1080 px, que é a largura que o
  Instagram exibe) e `*.envio.mp4` (só quando falta áudio ou o formato de cor não é aceito).
- **Formatos suportados**: post de imagem única; carrossel de 2 a 20 itens com imagens e vídeos misturados
  (`feed/NN/`); Stories em imagem ou vídeo (`stories/`); Reels com capa em JPEG ou PNG (`reels/NN.mp4` +
  `reels/NN_capa.png|jpg`). Vídeos: H.264 ou HEVC, 23 a 60 qps, 3 s a 15 min, 9:16 (Reels e Stories) ou 4:5 a 1,91:1
  (carrossel).
- **Recortes que precisam deixar textos e logotipo visíveis**: grade 3:4 (corta as laterais das artes 4:5 e o
  topo/base das capas de Reels), feed 4:5 dos Reels (corta topo e base), interface de Stories (cerca de 250 px no
  topo e 340 px na base) e de Reels (cerca de 420 px na base e a coluna de botões à direita).
- **Publicações anteriores**: preservadas. Nenhum arquivamento até o responsável definir quais sairão.

## Atualização de 16/12/2026 (kits prioritários e publicações fixadas)

- **Kit prioritário**: `PRIORITARIO.md` na pasta do kit (com `fixar: sim` quando as peças devem ficar fixadas).
  Aprovado, ele passa à frente de todos os outros kits. As peças dele saem na primeira janela livre, na ordem do calendário,
  e as dos outros kits esperam e seguem depois, na ordem original.
- **Uma publicação por vez para todos os kits juntos**: no máximo uma por execução e com intervalo mínimo de 3 h.
- **No push** (quando um kit chega ou é aprovado), só um kit prioritário já aprovado pode publicar na hora. Os demais
  esperam as rotinas de 11h52 e 18h52.
- **Fixar no perfil** não existe na API oficial. `content/social/acompanhamento/FIXAR.md` lista as publicações a fixar,
  com os links, e a fixação é feita no app.
- A pausa dos kits é `ops/pausa-kits.md`. `ops/pausa-instagram.md` suspende só o pipeline antigo (publicar.mjs).
- Primeiro uso: `content/social/kits/kit-03-institucional/` (Conheça o Qual Levar, Como funciona, Por que confiar),
  aguardando os materiais do CMO.
