# Registro de decisões sobre critérios de qualidade

Toda mudança relevante nos critérios de publicação fica registrada aqui, com justificativa técnica, evidência e efeito.

## 2026-12-02 · Ar-condicionado: troca da fonte e recalibração da verificação de coerência

### Contexto
O critério `max_inconsistencias_pct = 2%` foi definido para a prévia, cujos dados vinham de transcrição de PDF. Naquele cenário, uma inconsistência indicava principalmente **erro nosso de leitura**. A partir de 02/12/2026 a fonte passou a ser o CSV oficial de dados abertos do Inmetro, lido por **extração determinística** (sem interpretação). Com isso, uma inconsistência passou a indicar **erro de cadastro na própria fonte oficial**.

### Evidência (CSV oficial, 1.448 splits hi-wall inverter vigentes, coleta de 02/12/2026)
- Na metodologia do Inmetro, `consumo anual × IDRS ÷ capacidade medida a 35 °C` é praticamente constante: 1.083 de 1.448 registros (75%) dão exatamente 0,82.
- Os desvios grandes são erros de digitação evidentes na fonte. Por exemplo: consumo dez vezes menor (23 registros, razão 0,08), capacidade a 35 °C registrada em kW em vez de W ("3,5") e potência nominal com dígitos trocados ("2367" em vez de "2637").
- Esse padrão aparece em cerca de 6–10% dos registros oficiais, dependendo da tolerância.

### Mudanças
1. **Regra de consumo**: antes, a razão era calculada só sobre a capacidade nominal em BTU/h, com tolerância de 12%. Agora a razão `consumo × IDRS ÷ capacidade` é aceita se bater com a mediana, a até **10%**, por pelo menos uma de duas referências: a capacidade medida a 35 °C ou a capacidade nominal. A tolerância ficou **mais rigorosa** (12% → 10%), e a dupla referência evita descartar um modelo correto só porque um campo secundário tem erro de digitação.
2. **Nova regra de capacidade**: se a capacidade medida a 35 °C ficar **abaixo de 90%** da declarada, o modelo é bloqueado. O objetivo é proteger o consumidor de comprar um aparelho subdimensionado. Valores medidos abaixo de 50% do declarado são tratados como erro de digitação do campo medido, que não é exibido.
3. **Potência nominal em W**: passou de erro a aviso. Esse campo não é exibido nem usado no cálculo, e as divergências observadas são de digitação ("352" para 12.000 BTU/h).
4. **Duplicatas**: o mesmo modelo registrado mais de uma vez vira um só, valendo o registro mais recente.
5. **`max_inconsistencias_pct`: 2% → 12%**. Esse critério deixou de medir erro de extração, que agora é impossível por construção e é coberto pelos testes automatizados. Ele passou a medir a **saúde da fonte oficial**: se mais de 12% dos registros vierem incoerentes, algo mudou no arquivo (formato, unidade, coluna) e a categoria não é publicada. Os modelos incoerentes **nunca são recomendados**, seja qual for o limite.
6. **`max_idade_fonte_dias`: 400 → 120** (mais rigoroso). A data considerada é a da coleta registrada no manifesto, não a data do build.

### O que não mudou
Mínimo de 40 produtos recomendáveis, mínimo de 8 marcas, exigência de extração determinística, e a regra de que a comissão nunca entra na ordenação.

### Resultado medido
1.390 registros → 1.174 produtos → **1.090 recomendáveis**, 58 marcas, **6,4%** de produtos com incoerência, todos excluídos das recomendações.

## 2026-12-03 · Todas as categorias: incompleto ≠ incoerente

### Contexto
Ao abrir televisores e micro-ondas, o quality gate bloqueou as duas categorias por "inconsistências" de 36,1% e 22,4%. A análise do arquivo oficial (coleta de 02/12/2026) mostrou que quase todo esse percentual é de **campos vazios** na fonte, não de dados contraditórios:

| Categoria | Registros vigentes | Campo obrigatório vazio | Fora da faixa física |
| --- | --- | --- | --- |
| Televisores | 1.626 | 537 sem tamanho de tela; 633 sem consumo | 5 (ex.: tela "00", consumo "0,00") |
| Micro-ondas | 588 | 60 sem volume; 78 sem eficiência | 5 (ex.: potência de 5.000 W, eficiência de 5,4%) |

### Mudança
1. O limite `max_inconsistencias_pct` (12%) passa a contar só **incoerências**: valores fora da faixa física, contradições entre campos e duplicidades conflitantes.
2. Os **incompletos** passam a ter um critério próprio, `min_completude_pct`: pelo menos **50%** dos produtos da categoria precisam ter todos os dados obrigatórios. Abaixo disso, a fonte é considerada pobre demais para a categoria ir ao ar.
3. Nada muda para o consumidor: produtos incompletos ou incoerentes continuam **fora das recomendações**, aparecem com o motivo e não entram nos rankings.

### Justificativa
Os dois problemas pedem respostas diferentes. Um produto sem tamanho de tela não engana o ranking: ele só não pode ser comparado. Um produto com consumo de "0,00 kWh" pode enganar, e por isso seguimos com tolerância baixa para incoerências. Misturar os dois bloqueava categorias com centenas de produtos completos e corretos (812 TVs, 255 micro-ondas) por causa de registros que já eram excluídos.

### O que não mudou
O mínimo de 40 recomendáveis e 8 marcas, a extração determinística, os 120 dias de idade máxima e o limite de 12% para incoerências.

## 2026-12-03 — v3: assistente de decisão, classificações por critério e origem de cada dado

**Contexto.** O site comparava todas as categorias por um único critério (quase sempre consumo de energia), o que
confundia eficiência com qualidade geral — por exemplo, a TV que menos gasta aparecia como "a melhor".

**Decisão.**
1. Cada categoria tem uma metodologia própria (`src/metodologia.mjs`): critérios de decisão com peso
   (muito importante / importante / pesa pouco) e a origem do dado de cada um (oficial, declarado pelo fabricante,
   calculado, lojas parceiras ou "ainda sem fonte confiável").
2. Classificações separadas, cada uma com um único critério explicado. Só publicamos as que têm dado verificável:
   - TVs: mais econômicas.
   - Geladeiras: mais econômicas; seguram o frio sem energia (retenção de temperatura do ensaio).
   - Lavadoras: lavam melhor (eficiência de lavagem do ensaio); gastam menos água; roupa sai mais seca
     (umidade após centrifugação).
   - Ar-condicionado: mais econômicos; rendem mais no calor forte (capacidade a 35 °C ÷ nominal).
   - Micro-ondas: mais eficientes; mais potentes.
   Ficam explicitamente **não publicadas**, com o motivo na página: melhor qualidade de imagem, melhor para videogame,
   mais silencioso, mais durável, custo-benefício e as faixas entrada/intermediária/premium (dependem de preço).
3. Nenhuma nota geral de qualidade. Destaques e limitações de um produto saem só da posição dele nessas classificações
   (quartil superior = destaque; quartil inferior = limitação), mais as lacunas de dados conhecidas.
4. Características escritas pelo fabricante no texto do registro do Inmetro (resolução, tecnologia da tela, sistema
   das TVs; "inverter" das geladeiras) entram como **declarado pelo fabricante**: exibidas e usadas para filtrar
   o assistente, nunca para classificar. Ausência no texto não vira "não tem".
5. O assistente ordena os modelos compatíveis com regras simples e explicadas na tela; não é nota de qualidade.

**Critérios de qualidade.** Inalterados: quality gate, limites de incoerência e completude seguem como em 2026-12-03.
Os campos novos são opcionais (não entram no gate nem em `obrigatorio_para_recomendar`), porque só parte dos
registros os informa.

## 2026-12-03 — v4: fichas de fabricantes, seleções por perfil e comparativos

- Nova origem de dado: **ficha do fabricante** (Samsung e LG, TVs). Complementa o Inmetro, nunca o substitui.
  Não entra no quality gate nem em `obrigatorio_para_recomendar`; serve para filtrar, explicar e montar seleções.
- **Seleções por perfil** (ex.: "prontas para videogame" = 120 Hz nativos + HDMI 4K 120 Hz + VRR segundo o fabricante)
  são filtros explícitos, não notas. A ordem dentro delas usa critérios oficiais (consumo, eficiência de lavagem etc.).
- **Comparativos** usam medianas do catálogo e características das fichas; não elegem modelo vencedor.
- Classificações bloqueadas passam a aparecer numa linha discreta com o motivo, em vez de cartões.

## 2026-12-03 — Produtos de outras fontes além do Inmetro

**Mudança de critério (justificada):** o Inmetro deixa de definir quais produtos existem no catálogo. Produtos vindos
de fabricantes (`data/produtos/`) ou, futuramente, dos catálogos das lojas entram mesmo sem registro vigente no Inmetro.
- Para esses produtos, só identidade (marca, modelo) e os campos do grupo de comparação (ex.: polegadas) são obrigatórios.
- A ausência de dados oficiais vira o aviso `sem_registro_inmetro`, exibido como limitação na página, e o produto fica
  fora das classificações que dependem do dado (ex.: consumo). Ele não é excluído do catálogo nem das seleções baseadas
  em características do fabricante.
- Produtos do Inmetro continuam com as mesmas regras e o quality gate da categoria não mudou.
- Motivo: TVs OLED e outros modelos à venda não constam do registro vigente; excluí-los distorcia a recomendação.

## 04/12/2026 — Métrica fora da faixa plausível do grupo (critério mais rigoroso)

**Problema.** Ao preparar o primeiro ranking para as redes sociais, a verificação dos dados publicados mostrou que 65 dos 840 televisores (7,7%) declaram ao Inmetro consumos entre 0,9 e 2,8 kWh/mês, enquanto a mediana do mesmo tamanho fica em torno de 10 kWh/mês (55": mediana 10, 25% dos modelos abaixo de 8,4). Uma TV de 55" ligada algumas horas por dia não consome 1 kWh/mês; o valor é fisicamente implausível e provavelmente foi declarado em outra base ou digitado errado. Esses modelos apareciam no topo de "os que menos gastam". Casos isolados semelhantes existem em geladeiras (5,4 contra mediana 47), ar-condicionado (65 contra 694 kWh/ano) e tanquinhos.

**Decisão.** Dentro de cada grupo de comparação com pelo menos 8 valores, um produto cuja métrica principal fique abaixo de 30% ou acima de 300% da mediana do grupo recebe o problema `consumo_coerente`: continua no catálogo com o aviso, mas sai das recomendações e dos rankings, e conta como dado incoerente no portão de qualidade (máximo 12%). Os limites são largos de propósito: a variação real entre modelos eficientes e ineficientes do mesmo grupo fica dentro de 0,4× a 2,5× nos dados atuais.

**Impacto.** O critério fica mais rigoroso, não mais flexível. Nenhuma categoria publicada passa do limite de 12% de incoerentes com a regra (televisores: cerca de 7,7%).

**Ajuste para televisores (mesmo dia).** Depois da regra geral, ainda restavam TVs de 55" declarando 3,8 a 4,2 kWh/mês (cerca de 30 W de média em uso), inclusive um modelo Mini LED, valor improvável para o tamanho. Para televisores o limite inferior passa a 50% da mediana do grupo (`quality_gate.faixa_metrica` na configuração da categoria). Variação real observada entre TVs do mesmo tamanho com valores plausíveis: de cerca de 0,6× a 2× a mediana.

## 05/12/2026 — Reposicionamento: apoio à decisão de compra, não comparador de consumo

**Decisão.** O Qual Levar ajuda a decidir o que comprar. A eficiência energética continua como critério e diferencial, mas deixa de ser a ordenação padrão e o destaque principal.

- **Televisores:** nova ordenação padrão "Mais completas": tecnologia de tela declarada (OLED 40, Mini LED 34, QLED/QNED 24, NanoCell 16, LED 10), 120 Hz nativos (+12), HDMI 2.1 (+6), 4K (+6), VRR (+3), Dolby Vision (+3), HDR10+ (+2), conforme a ficha do fabricante. Não é nota de qualidade de imagem; modelos sem ficha não recebem índice e ficam depois. Empate: menor consumo.
- **Geladeiras:** "Mais completas": frost free (+20), compressor inverter (+8), freezer 4 estrelas (+4) e horas segurando o frio (até +4), do registro oficial. Empate: menor consumo.
- **Lavadoras:** continua "Lavam melhor" (eficiência de lavagem medida pelo Inmetro), que é desempenho, não consumo.
- **Ar-condicionado:** passa a abrir por "Rendem mais no calor forte" (capacidade a 35 °C); consumo vira a segunda ordenação.
- **Micro-ondas:** passa a abrir por "Mais potentes".
- Cartões e páginas de produto mostram nome comercial, recursos declarados e "Indicado para", com o código do modelo e o consumo em posição secundária.

**Por quê.** A maioria das decisões de compra se dá por tamanho, tecnologia, recursos e preço. Ordenar por consumo colocava em primeiro lugar modelos básicos e passava a ideia de um site de eficiência energética.

**O que continua bloqueado por falta de evidência.** "Melhor qualidade de imagem" (precisa de medições independentes) e "custo-benefício" (precisa de preço verificado). Nenhuma nota é atribuída sem dados.

## 05/12/2026 — Ordem padrão pela adequação ao uso (substitui "Mais completas")

**Decisão.** A ordem padrão de todas as categorias passa a ser "Mais indicadas": quanto o modelo serve ao uso, não quantos recursos ele tem nem quanto consome. O modelo mais completo não é necessariamente o mais adequado.

Componentes, em ordem de peso (src/adequacao.mjs):
1. **Necessidade do perfil.** O que o uso exige (ex.: 120 Hz e HDMI 2.1 para PS5; 4K a partir de 43"). Sem isso, o modelo cai muito.
2. **Características relevantes, com retorno decrescente.** OLED e Mini LED não valem mais que QLED para quem vê TV aberta; 8K gera alerta, não ponto.
3. **Orçamento.** Com preço verificado, o preço real dentro do grupo. Sem preço, a linha do produto (entrada, intermediária, topo) frente ao orçamento do perfil, sempre rotulada como estimativa pela tecnologia.
4. **Consumo e desempenho medidos (Inmetro).** Peso pequeno em TVs; grande em geladeiras e ar-condicionado.
5. **Confiança.** Sem a ficha que confirma as características, o modelo não passa de 50 de 100.

Cada modelo mostra os motivos a favor e os alertas. As seleções por uso (videogame, sala escura, quedas de luz...) usam o perfil daquele uso. O assistente ordena pelas respostas e apresenta três opções: a mais indicada, uma mais simples que ainda atende e uma superior.

**Não muda.** Comissão não entra em nenhum cálculo. Rankings medidos (mais econômicas, lavam melhor etc.) continuam disponíveis como ordenações alternativas.

## 05/12/2026 — Categorias fora do Inmetro com ficha oficial via Open Icecat

**Decisão.** Celulares, notebooks, fones de ouvido, air fryers, robôs aspiradores e cafeteiras usam a ficha técnica fornecida pelo próprio fabricante ao Open Icecat (catálogo aberto e gratuito, patrocinado pelas marcas), só para modelos marcados com mercado Brasil.

**Critério de qualidade igual ao das demais.** 40 modelos recomendáveis e 8 marcas no mínimo, extração determinística, fonte com até 120 dias. Ficha incompleta não passa da metade da nota. Categoria que não atingir o mínimo continua em preparação, sem página pública.

**Uso de imagens.** As fotos vêm da galeria da ficha do fabricante no Open Icecat. São associadas pelo EAN idêntico (categorias atuais) ou são a própria ficha do modelo (categorias novas). A página exibe a fonte e o aviso "no estado em que se encontra" exigido pela política de uso do Open Icecat.

## 10/12/2026 — Cliques comerciais válidos

**Decisão.** Cada passagem por /ir é classificada em `producao`, `sem-clique`, `robo` ou `previa` (coluna `ambiente` da tabela `cliques`). Só `producao` conta como clique comercial válido: user-agent de navegador, sem marca de robô verificado ou pré-carregamento, vindo de uma página do qualevar.com.br, navegação real (`sec-fetch-mode`), idioma do navegador presente e marca de interação `h=1`, que o analytics.js acrescenta ao link apenas quando ele recebe toque, clique ou tecla.

**Limites.** Nenhum sinal isolado prova que o visitante é humano; um robô que execute JavaScript e simule cliques pode passar. Os relatórios tratam o resultado como estimativa e deduplicam cliques repetidos (mesma loja, produto e página em 30 segundos).

**Corte histórico.** Os registros anteriores à publicação desta versão são históricos e contaminados por tráfego automatizado; não entram em taxas nem comparações com o período novo.

## 14/12/2026 — Preços da Lomadee parados na fonte

**Fato.** Desde 08/12 (21h30 UTC) a Lomadee não atualiza o cadastro de preços das lojas. A coleta descartava todas as ofertas (cadastro com mais de 72 h), e a proteção contra coleta anormal reaproveitava a coleta anterior, mantendo no site preços de 08/12.

**Decisão.** A coleta anterior só é reaproveitada se os preços dela ainda estiverem dentro do prazo de 72 h. Quando a própria fonte para de atualizar, os preços saem do site até ela voltar, com alerta no relatório comercial.
