# Qual Levar — backlog central e memória do projeto

Fonte permanente de referência. Vale acima de qualquer resumo de conversa. Atualizado a cada rodada de trabalho.
Última atualização: 14/12/2026 18h40 UTC.

## Papéis (decisão do responsável, 14/12/2026)

- **CMO e direção criativa: ChatGPT.** Estratégia de marketing, direção de arte, campanhas, linha editorial e materiais de referência.
- **Execução técnica e operacional: Claude.** Automação, programação, publicação, métricas, pesquisa de dados, site e integrações comerciais.
- Claude não inicia nova reformulação visual do Instagram; prepara a infraestrutura para receber e publicar o material aprovado do CMO.

## Como ler

Status possíveis: Não iniciado · Em desenvolvimento · Desenvolvido · Em teste · Publicado · Validado em produção ·
Bloqueado por terceiro · Bloqueado por intervenção do responsável.
Nada é dado como concluído antes de "Validado em produção". Item nenhum sai daqui sem evidência; itens só mudam de status.
Prioridade: P0 (monetização e quebra em produção) · P1 (crescimento) · P2 (melhoria).
"Humano" = precisa de ação do responsável (sim/não).

## Diretrizes permanentes (resumo; texto integral nas mensagens do responsável)

- Identidade: "Comprar bem é saber escolher." / "Na dúvida, compare." Azul-marinho #14243B, amarelo #FFC83D, Archivo/Inter.
  Sem novas reformulações estruturais da homepage.
- Sem despesas, compromissos jurídicos, aceite de termos ou condições comerciais sem autorização. Sem anúncios pagos.
- Credenciais só em GitHub Secrets (digitadas pelo responsável). Nunca no chat, em logs ou no repositório.
  Google Cloud: preferir Workload Identity Federation. Token Cloudflare com permissões mínimas.
- Não usar a pasta do OneDrive do escritório. O site não pode conter nomes pessoais ou do escritório do responsável (lista com o responsável).
- Conteúdo: nada inventado (especificações, preços, avaliações). Preço só confirmado: validade de 24 h preferida,
  até 72 h por fonte com data da última atualização visível; nunca reiniciar validade na recoleta; sem preço recente,
  só link comercial sem valor; distinguir oferta confirmada de link de busca. Comissão nunca influencia ranking.
- Fotos: nunca imagem de outro modelo; nada gerado por IA representando modelo específico; ambiente só Pexels
  sem rostos identificáveis. Não apresentar loja como parceira sem parceria.
- Redes: sem bots, seguidores comprados, seguir-para-seguir ou comentários em massa. Não promover categoria não publicada.
  Sem aconselhamento médico ou nutricional individual.
- Não inflar catálogo nem relaxar critérios de casamento ou de qualidade. Testes técnicos, funcionais e visuais
  obrigatórios antes de publicar. Falha de armazenamento de evidência não bloqueia; falha de teste bloqueia.
- Sem compras de teste sem autorização. Cadastro concluído não significa acesso a dados.
- Exclusão definitiva só com autorização; preferir arquivar. Autonomia para: solicitar acessos gratuitos, correções
  reversíveis, arquivar posts que violam regra editorial, melhorias técnicas no escopo.
- Gestão (14/12): frentes em paralelo; uma frente bloqueada não para as outras; não deixar nada para a próxima rodada
  por conveniência; relatório em 5 blocos (resultados, indicadores, em execução, bloqueios, intervenções do responsável).
- Critérios de sucesso: audiência orgânica qualificada, crescimento real das redes, cobertura comercial das páginas com
  demanda, ofertas válidas, cliques comerciais humanos, conversões, comissões, categorias operacionais, qualidade da
  experiência, autonomia operacional e menos intervenção do responsável.

## Infraestrutura conhecida

- Repositório privado qualevar-ops/qualevar. main = produção (Cloudflare Pages); reformulacao = prévia.
- Workflows: aplicar-pacote, bootstrap, catalogos, conteudo (publica Instagram 11h47 e 18h47), dados, fontes, icecat,
  instagram (renderiza peças), inteligencia, ofertas, promover (verificação visual da prévia + merge para main),
  testes, vigia (a cada 6 h), visual, limpeza-artefatos (a criar).
- Cloudflare: conta 7ca9098257a3d5aa9d30959438e5d49c; D1 qualevar-metricas; zona qualevar.com.br.
- Search Console: sc-domain:qualevar.com.br (conta qualevar@gmail.com).
- Artefatos Claude: painel 2e786dae-c593-471b-a276-255e306f200d; página privada TikTok ec78f865-1ff0-4ca6-b71c-f4b78e073857;
  doc Instagram 22fcecb7-1d1d-4086-bd58-d8978fbbef84.
- Tarefas agendadas semanais: Instagram, marketing, gestão (próxima execução 21/12).

## Frente A — SEO e crescimento orgânico

| ID | Atividade | P | Status | Dependências | Atualizado | Próxima ação | Evidência | Humano |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A1 | Páginas de TV por tamanho com título novo, guia "Antes de escolher", FAQ | P0 | Validado em produção | — | 14/12 | Pedir indexação (A3) | 75", 85" e 70" com título novo, bloco e FAQPage em produção após promover #15 | não |
| A2 | Títulos de busca do ar-condicionado (EOS e demais) | P0 | Validado em produção | — | 14/12 | Medir CTR em 28 dias | /ar-condicionado/eos-eas30001ifi/: "Ar-condicionado EOS Inverter 24.000 BTUs Frio (EAS30001IFI): vale a pena?" | não |
| A3 | Pedir indexação das 7 páginas de tamanho | P1 | Não iniciado | A1 | 14/12 | Inspecionar URL > Solicitar indexação | — | não (navegador) |
| A4 | Linha de base de 28 dias e medição pós-mudança | P1 | Desenvolvido | A1 | 14/12 | Comparar em 11/01/2027 | ops/seo-mudancas.md | não |
| A5 | 377 páginas rastreadas e não indexadas | P1 | Não iniciado | — | 14/12 | Amostrar 30 URLs e classificar o motivo | Relatório GSC 14/12 | não |
| A6 | Fila comercial dinâmica a partir do GSC (API) | P1 | Bloqueado por intervenção do responsável | F3 | 14/12 | Usar lista manual dos 30 enquanto isso | — | sim (F3) |

## Frente B — Execução comercial (monetização)

| ID | Atividade | P | Status | Dependências | Atualizado | Próxima ação | Evidência | Humano |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Cobertura comercial das 30 páginas com mais demanda (lista GSC 14/12) | P0 | Em desenvolvimento | B2–B6 | 14/12 | Link exato por produto em ML, Amazon, Magalu e Shopee; preço só com fonte confirmada | Nenhuma das 30 tem preço confirmado hoje | não |
| B2 | Mercado Livre: links meli.la exatos (gerador de links) | P0 | Em desenvolvimento | navegador | 14/12 | Gerar links das 30 páginas | — | não |
| B3 | Mercado Livre: app de desenvolvedor (API de preço) | P0 | Bloqueado por terceiro | cadastro ML | 14/12 | Conferir situação no painel | — | talvez |
| B4 | Amazon Associados: 1.436 cliques em 30 dias, 0 pedidos | P0 | Em desenvolvimento | — | 14/12 | Trocar links de busca por links de produto (ASIN) nas 30 páginas | Relatório Amazon 14/12 | não |
| B5 | Lomadee: Friopeças sem sincronizar desde 08/12 21h30 | P0 | Bloqueado por terceiro | Lomadee | 14/12 | Preços retirados após 72 h; abrir chamado se passar de 7 dias | lomadee.py com validade de 72 h | não |
| B6 | Awin: aprovação de programas e feeds | P0 | Bloqueado por terceiro | anunciantes | 14/12 | Conferir aprovações | — | não |
| B7 | Shopee Afiliados: feed e links | P1 | Em desenvolvimento | — | 14/12 | Testar feed de produtos e geração de links | — | não |
| B8 | Magalu Parceiro: links de produto | P1 | Não iniciado | — | 14/12 | Gerar links das 30 páginas | — | não |
| B9 | Casamento de ofertas: marca declarada diferente bloqueia EAN | P0 | Validado em produção | — | 14/12 | Varrer outros casos tipo EOS × Vix | casamento.mjs, teste Vix × EOS, 101 testes | não |
| B10 | Diferenciar oferta confirmada de link de busca na página | P0 | Não iniciado | — | 14/12 | Rótulo "preço confirmado em dd/mm hh:mm" × "ver na loja" | — | não |
| B11 | Validade de preço por fonte (24 h preferida, até 72 h com data) | P0 | Publicado | — | 14/12 | Estender regra a todas as fontes | lomadee.py | não |
| B12 | Diversificar fontes além de Friopeças (519 de 544 ofertas) | P0 | Não iniciado | B6, B7 | 14/12 | Priorizar fontes com EAN | — | não |
| B13 | Fotos autorizadas por EAN (Icecat, feeds) | P1 | Em desenvolvimento | Icecat | 14/12 | Medir cobertura de fotos nas 30 páginas | — | não |

## Frente C — Instagram

Decisão de 14/12: publicações automáticas SUSPENSAS até aprovação da nova direção criativa. Prévia para aprovação:
artefato 365aa764-3978-41df-8f88-ae8ad6b06c5e (9 carrosséis, grade, 3 Stories, 3 Reels, legendas, avaliação crítica).
Fontes do novo sistema visual: /home/claude/criativo (posts.py, ilu.py, reels.py) → levar para scripts/social/editorial/.

| ID | Atividade | P | Status | Dependências | Atualizado | Próxima ação | Evidência | Humano |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C0 | Pausa editorial do Instagram | P0 | Publicado | — | 14/12 | Retomar só com aprovação expressa (apagar ops/pausa-instagram.md) | Commits 448c14b e 5cb8300: publicar.mjs não envia ao Instagram enquanto o arquivo existir | não |
| C15 | Infraestrutura para receber e publicar materiais do CMO | P1 | Não iniciado | C0 | 14/12 | Pasta de entrada content/social/cmo/<peça>/ (imagens finais + legenda + data) → controle técnico → fila de publicação com aprovação | — | não |
| C12 | Proposta de direção criativa (Claude) | P2 | Arquivado como referência | — | 14/12 | Direção passa ao CMO; fontes preservadas em scripts/social/editorial/ | Artefato 365aa764 | não |
| C13 | Controle de qualidade criativo (além do técnico) | P1 | Em desenvolvimento | C12 | 14/12 | Lista de critérios na prévia; revisão humana obrigatória nas 4 primeiras semanas | Prévia, seção Avaliação crítica | sim |
| C14 | Fotografia de qualidade | P1 | Bloqueado por intervenção do responsável | domínio Pexels ou gerador de imagens | 14/12 | Liberar pexels.com na rede ou usar ChatGPT para ambientes | — | sim |

| ID | Atividade | P | Status | Dependências | Atualizado | Próxima ação | Evidência | Humano |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | Controle visual automático (qc-visual.mjs + bloqueio em publicar.mjs) | P0 | Publicado | — | 14/12 | Validar: qc.json em todas as peças e log do workflow instagram | Commits 38e709a, 0973d6c | não |
| C2 | Ajustes de template (fontes ≥ 24/28 px, cartões, listas centralizadas) | P0 | Publicado | C1 | 14/12 | Conferir galeria /social/instagram/ | Commit 0973d6c | não |
| C3 | Capa própria dos Reels (recorte 3:4, logo visível, sem barras) | P0 | Publicado | C1 | 14/12 | Conferir capas na galeria | Commit b0bb8cb | não |
| C4 | 7 Reels novos e agenda 15–29/12 (48% Reels) | P1 | Publicado | C1 | 14/12 | Conferir primeira publicação 15/12 19h | Commit bd9a097 | não |
| C5 | Vigia confere controle visual das peças das próximas 48 h | P0 | Desenvolvido | push | 14/12 | Enviar pacote r46 | Teste local com 3 casos | não |
| C6 | Arquivar post de air fryer (categoria não publicada) | P1 | Bloqueado por intervenção do responsável | — | 14/12 | Arquivar pelo aplicativo | Web só oferece excluir | sim |
| C7 | Correção das peças antigas já publicadas (auditoria) | P1 | Em desenvolvimento | C2 | 14/12 | Avaliar repostagem corrigida das peças fixas; não excluir | Auditoria no doc 22fcecb7 | não |
| C8 | Destaques fixos do perfil | P2 | Não iniciado | Stories | 14/12 | Publicar 3 Stories por tema e fixar | Capas de destaque geradas | sim (app) |
| C9 | Métricas por peça (alcance de não seguidores, envios, seguidores por peça) | P1 | Não iniciado | Meta API | 14/12 | Script de coleta semanal via API | — | não |
| C10 | Colaborações legítimas (casa, decoração, finanças) | P2 | Não iniciado | — | 14/12 | Mapear 10 perfis; nenhum convite sem aprovação | — | sim (aprovar) |
| C11 | Trial Reels para testar ganchos | P2 | Não iniciado | — | 14/12 | Avaliar suporte na API | — | não |

## Frente D — TikTok

| ID | Atividade | P | Status | Dependências | Atualizado | Próxima ação | Evidência | Humano |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D1 | 7 vídeos de humor prontos na página privada | P1 | Em revisão (não publicar) | — | 14/12 | Refazer com mais qualidade: animações julgadas rudimentares | Artefato ec78f865 marcado em revisão | não |
| D2 | Teste da página privada de publicação no celular | P1 | Bloqueado por intervenção do responsável | — | 14/12 | Responsável testa | — | sim |
| D3 | Pesquisa de tendências recorrente (últimos 7–14 dias) | P1 | Em desenvolvimento | — | 14/12 | Rotina semanal; relatório 14/12 com 14 tendências | ops/pesquisa-tiktok.md | não |
| D4 | 15 roteiros novos em formatos variados (objetos, stop motion, banco de vídeo, tela) | P1 | Desenvolvido (roteiro) | D3 | 14/12 | Produzir os 8 sem menção comercial primeiro | ops/pesquisa-tiktok.md | não |
| D6 | 4 vídeos novos animados (enquete do ar, inverter em 8 s, bandeira verde, micro-ondas na ceia) | P1 | Em revisão (não publicar) | — | 14/12 | Mesmo critério de D1 | Página privada do TikTok | não |
| D7 | Roteiros que pedem filmagem real (mãos, objetos, stop motion) | P1 | Bloqueado por intervenção do responsável | celular | 14/12 | Gravar 3 cenas de 10 s com o celular quando possível | ops/pesquisa-tiktok.md roteiros 1, 4, 5, 9, 11 | sim |
| D5 | Publicação automática oficial (Content Posting API) | P2 | Bloqueado por terceiro | auditoria TikTok | 14/12 | App não auditado só posta em privado; manter publicação manual ou agendamento no TikTok Studio | Documentação oficial | não |

## Frente E — Expansão de categorias

Ordem definida em 14/12 (ops/pesquisa-categorias.md): celulares → notebooks → relógios GPS → air fryer → creatina →
tênis de corrida → whey protein. Critério de publicação inalterado: 40 recomendáveis, 8 marcas, fonte ≤ 120 dias.

| ID | Atividade | P | Status | Dependências | Atualizado | Próxima ação | Evidência | Humano |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E1 | Celulares: Icecat (ficha) + Anatel (homologação) | P1 | Em desenvolvimento | Icecat | 14/12 | Medir cobertura Icecat de EAN brasileiros | categories/smartphones | não |
| E2 | Notebooks: Icecat | P1 | Em desenvolvimento | Icecat | 14/12 | Medir cobertura de SKUs brasileiros | categories/notebooks | não |
| E3 | Relógios esportivos: autonomia GPS, multibanda, peso | P1 | Não iniciado | Icecat | 14/12 | Confirmar cobertura Garmin/Coros/Polar/Amazfit | — | não |
| E4 | Air fryer: sem PBE; fichas de marcas nacionais | P1 | Em desenvolvimento | fonte | 14/12 | Testar feeds de lojas com ficha | categories/air-fryers | não |
| E5 | Creatina: R$ por grama; laudos Anvisa/INCQS | P2 | Em desenvolvimento | revisão jurídica | 14/12 | Base por EAN (Open Food Facts + rótulo) | ops/wellness.md | sim (revisão) |
| E6 | Tênis de corrida | P2 | Não iniciado | feeds | 14/12 | Só dados do fabricante, marcados como declarados | ops/wellness.md | não |
| E7 | Whey protein | P2 | Não iniciado | E5 | 14/12 | Maior risco de rótulo; depois da creatina | ops/wellness.md | sim (revisão) |

## Frente F — Automação, infraestrutura e monitoramento

| ID | Atividade | P | Status | Dependências | Atualizado | Próxima ação | Evidência | Humano |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F1 | Cota de artefatos do GitHub: envio de capturas não bloqueia publicação | P0 | Validado em produção | — | 14/12 | — | promover #15 e visual #56 concluídos com sucesso | não |
| F2 | Limpeza diária de artefatos + monitoramento no vigia | P0 | Desenvolvido | push | 14/12 | Criar .github/workflows/limpeza-artefatos.yml | ops/workflows/limpeza-artefatos.yml | não |
| F3 | Métricas na nuvem: Search Console API (WIF) e Cloudflare API | P1 | Bloqueado por intervenção do responsável | aceite de termos GCP; login Cloudflare | 14/12 | Configurar assim que liberado | — | sim |
| F4 | Operar 30 dias sem o computador do responsável | P0 | Em desenvolvimento | F5 | 14/12 | Rotinas já na nuvem (Actions); falta acesso de escrita ao repositório fora do navegador | — | sim (F5) |
| F5 | Acesso programático do Claude ao repositório (GitHub App do Claude) | P0 | Bloqueado por intervenção do responsável | — | 14/12 | Responsável autoriza o repositório em claude.ai/code | Clone sem credencial falha | sim |
| F6 | Vigia: falhas de autenticação e credenciais vencidas | P1 | Não iniciado | — | 14/12 | Checar respostas 401/403 de cada rotina | — | não |
| F7 | Exceções Amazon/Lomadee isoladas na migração | P2 | Não iniciado | F3 | 14/12 | — | — | não |

## Frente G — Métricas, conversão e monetização

| ID | Atividade | P | Status | Dependências | Atualizado | Próxima ação | Evidência | Humano |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| G1 | Filtro de cliques humanos (/ir, coluna ambiente) | P0 | Publicado | F3 | 14/12 | Validar contagem com Cloudflare API | ops/decisoes.md 10/12 | sim (F3) |
| G2 | Painel em 5 grupos | P1 | Em desenvolvimento | F3 | 14/12 | Atualizar com dados de 14/12 | Artefato 2e786dae | não |
| G3 | Primeira comissão | P0 | Não iniciado | B1–B8 | 14/12 | Depende da cobertura comercial | 0 vendas até 14/12 | não |

## Indicadores (última leitura)

| Indicador | Valor | Data |
| --- | --- | --- |
| Google, 7 dias | 22 cliques, 6.230 impressões, posição 20 | 14/12 |
| Páginas indexadas | 2.400 (377 rastreadas e não indexadas) | 14/12 |
| Instagram | 10 posts, 4 seguidores | 14/12 |
| TikTok | 0 vídeos, 0 seguidores | 14/12 |
| Amazon, 30 dias | 1.436 cliques, 0 pedidos | 14/12 |
| Lomadee | 0 vendas; 519 de 544 ofertas de uma loja parada desde 08/12 | 14/12 |
| Comissões | R$ 0 | 14/12 |

## Intervenções do responsável (consolidado)

1. Autorizar o repositório para o Claude (F5) — 5 min.
2. Login no Cloudflare e aceite dos termos do Google Cloud (F3) — 10 min.
3. Arquivar o post de air fryer pelo aplicativo (C6) — 1 min.
4. Testar a página privada do TikTok e publicar (D1, D2) — 10 min.
5. Manter o Chrome com a extensão conectada enquanto F5 não estiver resolvido.
