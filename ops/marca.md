# Manual de identidade visual — Qual Levar

**Assinatura:** Qual Levar — *Na dúvida, compare.*
**Aprovado em:** 07/12/2026 (símbolo Q + check, escolhido pelo responsável). Não criar variações do desenho.

## Símbolo

O Q branco com o check amarelo representa a dúvida que vira decisão. O disco azul-marinho é o fundo padrão.

- Desenho em grade de 130 × 130: disco r = 65; anel do Q com centro (62; 58,5), raio 31,5 e traço 11; cauda de (72,5; 80,5) a (90,5; 99), traço 10,5; check (46,5; 58) → (61; 72) → (96; 36), traço 12. Pontas sempre arredondadas.
- O check passa por cima do anel e sai pelo canto superior direito: essa saída é a assinatura do símbolo e não pode ser cortada.
- Não girar, não trocar as cores do check, não aplicar sombra, contorno ou gradiente, não colocar o símbolo sem o disco sobre fotos.

## Cores

| Uso | Nome | Hex |
| --- | --- | --- |
| Disco do símbolo, fundos escuros, títulos | Azul-marinho | #14243B |
| Check, realces, etiquetas | Amarelo Qual Levar | #FFC83D |
| Q sobre fundo escuro, fundos | Branco | #FFFFFF |
| Texto de apoio e slogan em fundo claro | Cinza-ardósia | #5B6475 |
| Slogan em fundo escuro | Cinza-claro | #C9D1E0 |
| Botões e links do site | Azul de ação | #2D5BFF |
| Fundos suaves | Gelo | #F5F7FB |

Amarelo nunca é usado como cor de texto sobre fundo branco (contraste insuficiente).

## Tipografia

- Nome e títulos: **Archivo** ExtraBold (800), largura 106–112%, espaçamento −2%.
- Textos, slogan e interface: **Inter** (400–600).
- As duas fontes são OFL (uso comercial livre) e estão em `site/assets/fonts/`.

## Versões (pasta `site/assets/marca/`)

| Arquivo | Uso |
| --- | --- |
| `simbolo.svg`, `simbolo-1024.png` | Padrão: disco azul com Q e check |
| `simbolo-para-fundo-claro.svg/.png` | Sem disco, Q azul (fundos claros) |
| `simbolo-para-fundo-escuro.svg/.png` | Sem disco, Q branco (fundos escuros e fotos escurecidas) |
| `horizontal-claro`, `horizontal-escuro` (`.svg`, `.png` transparente, `-fundo.png`) | Símbolo + nome |
| `horizontal-slogan-claro`, `horizontal-slogan-escuro` | Símbolo + nome + "Na dúvida, compare." |
| `favicon.svg`, `favicon-32.png`, `favicon-48.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` | Navegador e celular |
| `perfil-redes-1080.png` | Foto de perfil (Instagram, Facebook, YouTube, TikTok, Pinterest) |
| `og-padrao.png` (1200 × 630) | Imagem de compartilhamento padrão do site |
| `capa-facebook.png` (1640 × 624), `capa-youtube.png` (2560 × 1440, área segura central) | Capas |

Os nomes nos arquivos horizontais estão convertidos em curvas: abrem iguais em qualquer computador.

## Proporções e tamanhos mínimos

- Área de proteção: metade do diâmetro do símbolo em volta de qualquer versão.
- Símbolo: mínimo 24 px na tela (16 px só no favicon) e 8 mm impresso.
- Horizontal: mínimo 120 px de largura; com slogan, 200 px (abaixo disso, usar sem slogan).
- Na horizontal, o nome tem 53% da altura do símbolo, alinhado ao centro óptico; o slogan fica abaixo do nome, alinhado à esquerda do nome.

## Aplicações

- **Site:** símbolo no cabeçalho e rodapé, favicon, ícone do celular e imagem de compartilhamento.
- **Redes:** foto de perfil = `perfil-redes-1080.png`; artes e Reels levam o símbolo + "Qual Levar" no canto superior esquerdo (gerado por `scripts/social/marca.mjs`).
- **Marca-d'água em vídeos e imagens:** símbolo a 6–8% da largura, canto superior esquerdo, opacidade 100% (nunca sobre o produto).
- **Materiais comerciais (mídia kit, propostas):** horizontal com slogan no topo, fundo branco ou azul-marinho.

Gerador dos arquivos: os SVG/PNG foram produzidos a partir do desenho acima; para regenerar, refazer pelo mesmo desenho e conferir lado a lado com o original aprovado.
