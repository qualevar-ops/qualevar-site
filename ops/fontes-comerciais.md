# Fontes de dados comerciais: o que cada uma pode fornecer

Versão 09/12/2026. Regra: cada dado vem de uma fonte autorizada para aquele papel; o casamento entre fontes é
feito por EAN/GTIN válido (dígito verificador conferido) ou por marca + código do fabricante idênticos
(`src/fontes.mjs`). Sem correspondência exata, o dado não é usado. Preço e disponibilidade vencem em 24 h.
A ordem das ofertas é sempre por preço; comissão não entra em nenhuma regra.

## Papéis e fontes

| Papel | Fonte | Autorização | Identificador | Situação |
| --- | --- | --- | --- | --- |
| Ficha técnica | Inmetro PBE (dados abertos) | Dados abertos do governo | EAN + registro | Em uso (ar, geladeiras, lavadoras, micro-ondas, TVs) |
| Ficha técnica | Anatel, produtos homologados (dados abertos, semanal) | Dados abertos do governo | Fabricante + modelo + nome comercial | Coleta pronta (`scripts/catalogos.py`); mapeia celulares e relógios vendidos legalmente no Brasil |
| Ficha técnica | Fichas oficiais dos fabricantes | Consulta pontual, com link e data | Código do fabricante | Em uso nas TVs |
| Ficha + foto | Open Icecat | Fair Use Policy, conta gratuita | EAN e código | Pronto; aguarda confirmação da conta |
| Ficha + foto | Open Food Facts (creatina, whey) | ODbL (dados) e CC BY-SA (fotos), com atribuição | EAN | Coleta pronta; dado colaborativo, conferido contra a foto do rótulo antes de publicar |
| Foto, preço, disponibilidade, link | Feeds de anunciantes na Awin | Termos de cada programa | EAN, SKU, código | Aguarda aprovação dos programas |
| Foto, preço, disponibilidade, link | Lomadee | Termos da rede | EAN, nome | Aguarda cadastro |
| Foto, preço, disponibilidade, link | Amazon Associados | Contrato de associados; API de produtos exige vendas qualificadas | ASIN, EAN | Aguarda cadastro |
| Preço, disponibilidade, foto | API do Mercado Livre | Termos da API; busca exige token OAuth | GTIN do catálogo, código | Aguarda app de desenvolvedor |
| Monetização | Awin, Lomadee, Amazon, Mercado Livre, Parceiro Magalu, Netshoes (programa próprio) | Contratos de afiliado | — | Cadastros com o responsável |

## Alternativas avaliadas e descartadas

- **Raspagem de lojas e comparadores** (preço, foto): não autorizada pelos termos; descartada.
- **Serviços de comparação do Google Shopping (CSS)**: o programa vale para Europa, Reino Unido e Suíça, não para o Brasil.
- **Feeds da Admitad**: formatos documentados não citam BRL nem anunciantes brasileiros; sem uso por ora.
- **Fotos de sala de imprensa dos fabricantes**: em geral só para uso editorial; exige pedido formal.
- **Distribuidoras de conteúdo pagas** (Syndigo, Flixmedia, Full Icecat) e testes pagos (RTINGS): exigem contrato; só com autorização expressa.

## Como o preço entra no site

1. Cada feed é convertido em registros `{fonte, papel, gtin|marca+codigo, dados, coletado_em, url}`.
2. `combinar()` casa com o catálogo, descarta registros vencidos, ambíguos ou de papel não autorizado e lista avisos.
3. O produto mostra todas as ofertas válidas por ordem de preço, com loja, data e hora da coleta.
4. `explicarDiferenca()` diz quanto custa a diferença entre dois modelos e separa o que é relevante para o perfil do usuário do que é secundário.
