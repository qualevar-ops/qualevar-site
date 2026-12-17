# Fila operacional do Qual Levar

Fonte única de retomada. Toda sessão começa lendo este arquivo e termina atualizando-o.
Formato: `ID | frente | prioridade | próxima ação | critério de conclusão`.
Frentes: WP (Wellness e Performance), CAT (demais categorias), COM (afiliados, preços, fotos), CX (jornada e conversão), SEO, SOC (Instagram/TikTok), OPS (infra e continuidade).
Pesos de esforço: WP 35, CAT 25, COM 20, CX 10, SEO 5, SOC 5. Problemas críticos do site vêm antes de tudo.

## Em execução
- CX-01 | CX | alta | Conferir no ar os botões de loja nos cards e no comparador (desktop e celular) | botões funcionam e /ir registra o clique
- CAT-01 | CAT | alta | Primeira categoria nova: notebooks ou fones com feed KaBuM (EAN), foto da loja do modelo exato | categoria publicada com 20+ modelos confiáveis, assistente e filtros

## Prontas para execução
- CX-02 | CX | alta | Auditoria real das 6 jornadas de TV (Playwright + navegador), medir cliques, tempo e rolagem até o primeiro link de loja | registro em ops/jornada-baseline.md
- CX-03 | CX | alta | Ficha do produto: preço/lojas na primeira dobra; botão fixo discreto no celular | publicado e verificado
- CX-04 | CX | alta | Assistente rápido de TV: 3 a 5 perguntas numa tela, 3 a 5 modelos com motivo e limitação | publicado; concluído em até 60 s
- CX-05 | CX | média | Comparador /comparar/ (qs.js): mesma linha "Onde comprar" do comparador prático | publicado
- WP-01 | WP | alta | Creatina: publicar com os produtos de rótulo conferido + ofertas Soldiers (278) casadas por EAN | categoria no ar e no menu
- WP-02 | WP | alta | Whey: idem (119 ofertas Soldiers) | categoria no ar
- WP-03 | WP | alta | Tênis de corrida: catálogo das 13 marcas (fichas oficiais), meta 80 em 7 dias | 80 modelos validados
- WP-04 | WP | alta | Relógios esportivos: Garmin, Coros, Polar, Suunto, Amazfit, Apple, Samsung, Huawei; meta 40 em 7 dias | 40 modelos validados
- WP-05 | WP | média | Wearables (Whoop, Oura, pulseiras, anéis): mapear e coletar, meta 20 | 20 modelos validados
- CAT-02 | CAT | alta | Monitores (120 ofertas KaBuM) | publicado
- CAT-03 | CAT | média | Celulares (37), tablets (28) | publicados
- CAT-04 | CAT | média | Air fryers e cafeteiras (Arno) | publicados
- COM-01 | COM | alta | Programas de Wellness: Centauro, Netshoes, Decathlon, Growth, lojas de corrida; aderir aos gratuitos dentro das 8 condições | adesões registradas em ops/afiliados.md
- COM-02 | COM | média | Fotos oficiais por EAN a partir dos feeds | cobertura de fotos sobe
- SEO-01 | SEO | média | Títulos e descrições por intenção nas páginas com impressão e CTR baixo (Search Console) | lote publicado
- SOC-01 | SOC | média | Pesquisa de perfis de corrida/musculação/tecnologia para interação genuína (sem automação de engajamento) | lista em ops/social-perfis.md

## Recorrentes (automações em nuvem)
- ofertas (feeds Awin) · seo diário + IndexNow (HTTP 200 desde 17/12) · kits Instagram agendados · site-monitor · vigia
- Relatório diário 19h30 (Brasília): tarefa agendada

## Aguardando terceiros
- Awin: aprovações de lojas de linha branca e TVs
- Mercado Livre: formulário do app preenchido, falta o "uso previsto" (só há opções de vendedor)

## Aguardando o responsável
- H-1 | Awin: entrar em https://ui.awin.com para eu ver as solicitações pendentes | 2 min | destrava preços de TVs e linha branca
- H-2 | Cloudflare: entrar em https://dash.cloudflare.com para conferir o total real de builds do mês e criar o agendador | 3 min | evita estourar o limite gratuito
- H-3 | Shopee: ativar o recebimento em https://affiliate.shopee.com.br (dados pessoais e bancários, só você) | 5 min | destrava feed de TVs e eletrodomésticos como pessoa física
- H-4 | Mercado Livre: decidir se marco "Consultar métricas e relatórios" no uso previsto, com a descrição transparente | 1 min | destrava API de preços
- H-5 | Instagram: fixar os 3 posts institucionais na ordem 3-2-1 | 1 min

## Concluídas (17/12)
- Homepage pública sem dados internos, sem categorias indisponíveis, cookies discretos (commits de 17/12)
- Avisos internos removidos das páginas de categoria e de produto
- IndexNow corrigido: 3.533 URLs aceitas (HTTP 200)
- Botões de loja nos cards e no comparador (publicado 17/12)

## Notas de retomada
- Cópia local de scripts/build-static.mjs pode estar desatualizada: sempre partir do arquivo em main antes de editar.
- Commits que não mexem no site levam [CF-Pages-Skip]; agrupar alterações do site (estimativa de 530/500 builds no mês).
