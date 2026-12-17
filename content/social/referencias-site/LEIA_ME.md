# Referências visuais do site Qual Levar (para o CMO)

Gerado em 2026-12-14 a partir do site em produção (https://qualevar.com.br). Não altera nada no site.

## Conteúdo do pacote

- `capturas/`: página inteira de cada modelo de página, no celular (390 px, densidade 3) e no computador (1440 px).
- `identidade-em-uso.json`: variáveis de CSS, fontes e cores realmente aplicadas hoje.
- `marca/` e `marca.md`: logotipo oficial (Q com check) em todas as versões e o manual de identidade aprovado em 07/12/2026.
- `seo-invariantes.json`: o que cada página entrega hoje aos buscadores.

## O que qualquer proposta de redesenho precisa preservar

1. **Endereços (URLs)** de todas as páginas, sem mudar caminhos nem parâmetros dos assistentes e comparadores.
2. **Título, descrição, canônica e H1** de cada página (podem mudar de visual, não de conteúdo, sem uma revisão de SEO).
3. **Dados estruturados** (Product, FAQPage, BreadcrumbList, ItemList etc.) e o conteúdo de texto que os sustenta.
4. **Conteúdo renderizado no HTML** (o site é estático; nada de conteúdo principal carregado só por JavaScript).
5. **Desempenho**: páginas leves, sem bibliotecas externas pesadas; fontes locais (Archivo e Inter, OFL).
6. **Acessibilidade**: contraste AA, alvos de toque de 44 px, sem rolagem horizontal de 360 px a 2560 px (verificado pelo teste visual automático antes de cada publicação).
7. **Regras de conteúdo**: preço só com fonte e data; comissão não altera ranking; imagens conceituais não podem parecer modelos específicos.

## Modelos de página capturados

| Modelo | Endereço | Título | H1 | Dados estruturados |
| --- | --- | --- | --- | --- |
| inicio | `/` | Qual Levar: comprar bem é saber escolher | Comprar bem é saber escolher. | WebSite |
| categoria | `/televisores/` | Qual TV comprar? Assistente, comparativos e modelos / Qual Levar | Qual TV comprar? | BreadcrumbList |
| categoria-ar | `/ar-condicionado/` | Qual ar-condicionado comprar? Assistente, comparativos e modelos / Qua | Qual ar-condicionado comprar? | BreadcrumbList |
| assistente | `/televisores/escolher/` | Qual TV comprar? Me ajude a escolher / Qual Levar | Me ajude a escolher | BreadcrumbList |
| resultado-assistente | `/ar-condicionado/escolher/?amb=quarto&area=12&sol=s&pessoas=` | Qual ar-condicionado comprar? Me ajude a escolher / Qual Levar | Me ajude a escolher | BreadcrumbList |
| lista-modelos | `/televisores/modelos/` | Televisores: todos os 875 modelos com filtros / Qual Levar | Televisores | BreadcrumbList |
| marcas | `/televisores/marcas/` | Marcas de televisores: linhas, tecnologias e modelos / Qual Levar | Marcas de televisores | BreadcrumbList |
| entenda | `/televisores/entenda/` | Televisores: entenda cada característica antes de comprar / Qual Levar | Entenda antes de comprar | BreadcrumbList |
| guias | `/guias/` | Guias de compra: entenda antes de escolher / Qual Levar | Guias de compra | — |
| comparativos | `/comparativos/` | Comparativos: dúvidas reais respondidas lado a lado / Qual Levar | Comparativos | — |
| como-funciona | `/como-funciona/` | Como o Qual Levar avalia produtos / Qual Levar | Como avaliamos | — |
| sobre | `/sobre/` | Sobre / Qual Levar | Sobre o Qual Levar | — |
| busca | `/buscar/?q=samsung` | Buscar / Qual Levar | Buscar | — |
| produto | `/televisores/hisense-32a4nv/` | TV Hisense 32 polegadas 4K (32A4NV): vale a pena? / Qual Levar | TV Hisense 32" | BreadcrumbList, Product |
| comparar | `/comparar/?c=televisores&ids=mystic-my-sg32129i,mystic-my-sg` | Comparar produtos / Qual Levar | Comparar | — |
| guia | `/guias/oled-qled-mini-led-ou-led/` | OLED, QLED, Mini LED ou LED: qual a diferença? / Qual Levar | OLED, QLED, Mini LED ou LED: qual a diferença? | BreadcrumbList, Article |
| comparativo | `/comparativos/samsung-ou-lg-tv/` | TV Samsung ou LG: quais diferenças considerar? / Qual Levar | TV Samsung ou LG: quais diferenças considerar? | BreadcrumbList |

## Como entregar mudanças

Em um pacote específico (ex.: `site-ux-01/`), com: telas propostas (celular e computador) por modelo de página, componentes com estados (normal, foco, toque), tokens de cor e tipografia, e a lista de páginas afetadas. O Claude implementa, roda os testes visuais e de SEO e publica primeiro na prévia para aprovação.
