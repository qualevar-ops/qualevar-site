# Enriquecimento do catálogo: brilho, reflexos, processamento e ruído

Objetivo: obter os dados que mais mudam as recomendações e que hoje aparecem como "não confirmado".
Regra: nenhum dado presumido vira dado confirmado. Cada valor guarda a origem (fabricante, etiqueta oficial, teste independente) e a data da coleta.

## Prioridade por necessidade

| Necessidade do consumidor | Atributo | Campo | Peso na recomendação |
|---|---|---|---|
| TV em sala clara | Brilho medido em HDR (janela de 10%) | `brilho_hdr_nits` | Alto |
| TV em sala clara | Tratamento antirreflexo | `antirreflexo` | Alto |
| TV para filmes em sala escura | Zonas de escurecimento local; tipo de painel (VA, IPS, OLED) | `zonas_dimming`, `painel` | Médio |
| TV para esportes e TV aberta | Qualidade do processamento (movimento, imagens de baixa resolução) | (sem campo ainda) | Médio; só existe em teste independente |
| Ar-condicionado no quarto | Ruído da unidade interna, velocidade mínima | `ruido_int_db` | Alto |

Os campos já existem nos critérios da jornada: assim que um valor entra no catálogo, o critério passa a filtrar e a ordenar automaticamente. Enquanto não há nenhum valor, o critério continua visível, explicado e sem eliminar modelos.

## Fontes avaliadas

1. **Fichas técnicas oficiais dos fabricantes** (Samsung, LG, TCL, Philips, Gree, Midea, Elgin, LG etc.).
   - Uso permitido: informação pública do fabricante, com referência e link.
   - Traz: ruído da unidade interna em dB(A) na maioria dos ar-condicionados; tipo de painel, antirreflexo e, às vezes, número de zonas nas TVs.
   - Não traz: brilho medido (fabricantes raramente publicam nits no Brasil) nem avaliação de processamento.
   - Próximo passo: estender o coletor das fichas (o mesmo das TVs) para o ruído dos ar-condicionados, começando pelas marcas com mais modelos no catálogo (Gree, Elgin, LG, Midea, Hisense).
2. **EPREL, base europeia de etiquetagem energética** (energy-efficient-products.ec.europa.eu).
   - Oferece API e dados públicos, incluindo emissão de ruído dos ar-condicionados.
   - Limitação: os códigos de modelo europeus diferem dos brasileiros. Só usar quando o código coincidir exatamente; caso contrário, não importar. Confirmar os termos de reutilização antes de integrar.
3. **Testes independentes (brilho, reflexos, processamento)**.
   - São a única fonte confiável de brilho medido e de qualidade de processamento.
   - O RTINGS restringe o acesso aos resultados completos e tem termos de uso próprios: não coletar sem licença. Avaliar pedido de licença ou parceria (pode haver custo; depende de autorização).
   - Alternativas: laboratórios e revistas que publiquem medições com licença de citação; contato direto para autorização.
4. **Inmetro (PBE)**: já usado para consumo e eficiência. Não traz brilho nem ruído dos splits.

## O que depende de autorização

- Qualquer licença paga de dados de testes independentes.
- Parcerias com laboratórios ou veículos que publiquem medições.

## Como entra no site

- Cada atributo novo aparece na ficha técnica com a etiqueta de origem.
- Nos cartões e no comparador, deixa de aparecer como "não confirmado" e passa a contar como diferencial ou limitação.
- A ordem continua sem nenhum peso de comissão.

## Situação em 09/12/2026: fotos, preços e códigos

### O que foi testado

- **Open Icecat por marca + código do fabricante** (API Live, consulta feita no navegador):
  - TVs com ficha do fabricante: 2 de 25 modelos da amostra encontrados, com foto.
  - TVs só com registro do Inmetro: 2 de 15 encontrados, com foto e GTIN.
  - Ar-condicionado: 0 de 25. Os códigos brasileiros de split quase não estão no Icecat.
  - Conclusão: o Icecat cobre cerca de 10% das TVs e quase nada de ar-condicionado. Ajuda, mas não resolve.
  - Implementado em `scripts/icecat.py`: além do EAN, a busca por marca + código. Só aceita a foto quando o código devolvido é idêntico ao do registro, e guarda o GTIN para casar preços depois. Roda com a conta Open Icecat do Qual Levar (a confirmação do e-mail da conta continua pendente).
- **API do Mercado Livre**: a busca pública agora exige autenticação (resposta 403). Com um aplicativo de desenvolvedor gratuito (cadastro feito pelo responsável da conta), dá para consultar o catálogo de produtos, com fotos do catálogo oficial e preços dos anúncios.

### Caminhos autorizados para fotos e preços, por ordem de alcance

1. **Feeds dos programas de afiliados** (Awin, Lomadee, Amazon PA-API, Mercado Livre Afiliados): trazem foto, preço, disponibilidade e link do produto exato, com licença de uso para divulgação. Dependem da aprovação de cada programa.
2. **Aplicativo de desenvolvedor do Mercado Livre**: catálogo com fotos oficiais e preços de vendedores. Gratuito; depende do cadastro.
3. **Open Icecat**: fotos e GTIN para parte das TVs, já integrado.
4. **Sites dos fabricantes**: fichas técnicas como fonte de dados (já usadas para Samsung e LG). As fotos têm direitos do fabricante e só podem ser usadas com autorização (portais de imprensa ou de varejo).

Não usamos preços de páginas públicas de lojas sem autorização nem fotos de outros modelos.

### Identificação do produto

- TVs: marca + código do fabricante (modelo_ui); GTIN quando vier do Icecat ou de feed.
- Ar-condicionado: o registro do Inmetro identifica o conjunto (unidade interna + externa). Para preço, o casamento precisa considerar os dois códigos.

## Auditoria do catálogo (09/12/2026)

| | TVs | Ar-condicionado |
|---|---|---|
| Registros recebidos do Inmetro | 1.401 | 1.174 |
| Considerados no catálogo | 875 | 1.088 |
| Com ficha do fabricante confirmada | 250 | (não se aplica: dados oficiais do Inmetro) |
| Sem tamanho ou com valores impossíveis | 355 sem tamanho, fora do catálogo | 3 com capacidade digitada errada (12, 30 e 120 BTU/h), fora do catálogo |
| Variações do mesmo produto | 122 já agrupadas | 81 grupos com dados oficiais idênticos; os que só mudam as últimas letras do código (cor, acabamento) passam a ser agrupados |
| Disponibilidade comercial | não verificada | não verificada |

Decisões:
- Ar-condicionado: códigos com os mesmos dados oficiais e diferença só nas últimas letras viram variações de um produto. Linhas diferentes com números iguais continuam separadas.
- TVs: a seleção do assistente usa só modelos com ficha do fabricante confirmada. Os demais continuam no catálogo completo, marcados como "recursos não confirmados".
- Descontinuados e sem venda: sem fonte de disponibilidade, não marcamos. Quando os feeds de preço entrarem, modelos sem oferta há 90 dias passam a "sem oferta conhecida".
- Componentes isolados: o registro do Inmetro de split é sempre o conjunto; não encontramos registro de componente isolado.
