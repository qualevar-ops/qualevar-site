# Agendador externo (Cloudflare Workers, plano gratuito)

Por que existe: o agendamento nativo do GitHub Actions atrasa ou descarta execuções em horários de pico
(na virada da hora). O Worker dispara os workflows por `workflow_dispatch` nos horários certos; o agendamento
do GitHub continua ativo como redundância.

Coordenação (sem publicação duplicada):
1. `kits.yml` tem `concurrency: kits` (uma execução por vez, sem cancelar a que está publicando).
2. `kit.mjs` consulta o perfil antes de qualquer envio: se a legenda da peça já está no ar, marca como publicada.
3. O Worker não dispara se já houver execução do mesmo workflow em andamento criada há menos de 12 min.
4. Uma peça por execução e intervalo mínimo de 1,5 h entre publicações (regra do kit.mjs).

Credencial (única intervenção humana): token *fine-grained* do GitHub
- Resource owner: qualevar-ops · Repository access: Only select repositories → qualevar
- Permissions → Repository → Actions: **Read and write** (nada mais; Metadata: read é automático)
- Validade: até 1 ano. O Worker avisa 14 dias antes do vencimento.
- Guardado só como segredo `GH_TOKEN` do Worker (nunca no repositório, em logs ou no chat).

Horários (UTC → Brasília):

| Cron | Brasília | Workflow |
|---|---|---|
| 5 15,17,19,22 | 12h05, 14h05, 16h05, 19h05 | kits |
| 35 15,17,19,22 | 12h35, 14h35, 16h35, 19h35 | kits (segunda chance) |
| 49 14,21 | 11h49, 18h49 | kits (peças sem hora fixa) |
| 11 11,17,23 | 08h11, 14h11, 20h11 | site-monitor (lote do site) |
| 23 9,15,21 | 06h23, 12h23, 18h23 | ofertas |

Monitoramento: `site-monitor` confere se cada janela de publicação teve execução do workflow `kits` e abre
alerta se não teve; falhas de disparo e vencimento do token chegam pelo workflow `agendador-alerta`.
Saúde: `https://qualevar-agendador.<conta>.workers.dev/saude`.
