# Viabilidade de novas categorias – Qual Levar

Pesquisa feita em 14/12/2026, com fontes de 2024 a 2026. Ela segue as regras do site: só dado verificável, comissão sem efeito no ranking, nada de conselho médico ou nutricional e mínimo de 40 modelos e 8 marcas por categoria, com extração determinística de fonte de até 120 dias.

**Como ler as notas:** a escala vai de 1 a 5, e 5 é sempre o melhor resultado. Na coluna **Risco**, 5 = risco baixo. A **Nota** é a média simples das seis colunas.

**Limites desta pesquisa:**
- O proxy desta sessão bloqueou `www.anatel.gov.br` e `dados.anvisa.gov.br`. Os arquivos dessas fontes não foram baixados nem inspecionados.
- O que se diz sobre os campos desses arquivos vem de documentação secundária e está marcado assim.
- O Google Trends não foi consultado diretamente. A demanda se baseia em indícios publicados (reportagens, consultorias).

---

## 1. Tabela-resumo

| Categoria | Fonte de dados principal | Verificabilidade | Comissão | Demanda | Automação | Risco (5 = baixo) | **Nota** |
|---|---|---|---|---|---|---|---|
| Celulares | Open Icecat (ficha) + Anatel – produtos certificados (CSV/ZIP, modelo BR homologado) | 5 | 3 | 5 | 4 | 4 | **4,2** |
| Notebooks | Open Icecat (ficha; marcas de TI são o núcleo do catálogo) | 5 | 3 | 4 | 3 | 4 | **3,8** |
| Relógios esportivos / GPS | Open Icecat (cobertura não confirmada) + Anatel (homologação) + páginas de especificação dos fabricantes | 4 | 3 | 3 | 3 | 4 | **3,3** |
| Air fryer | Icecat cobre pelo menos Philips (SKU europeu). Inmetro: sem tabela PBE para air fryer (não encontrada); só certificação de segurança via ProdCert, sem exportação | 3 | 4 | 5 | 2 | 4 | **3,7** |
| Creatina | Rótulo do fabricante + laudos ABENUTRI/Eurofins (PAM) + análise Anvisa/INCQS 2025; base Anvisa de alimentos (cobertura de suplementos não confirmada) | 3 | 5 | 4 | 2 | 2 | **3,0** |
| Tênis de corrida | Só especificação declarada pelo fabricante (sem base estruturada aberta). RunRepeat: laboratório, uso **não comercial** | 2 | 3 | 4 | 1 | 3 | **2,5** |
| Whey protein | Rótulo + laudos ABENUTRI (amostras de 2022) + Senacon 2024; rótulo pouco confiável (*amino spiking*) | 2 | 5 | 4 | 2 | 1 | **2,8** |

A ordem recomendada (seção 2) não segue só a nota. Ela dá peso maior a **verificabilidade** e **automação**, porque são condições para a categoria ir ao ar. A comissão pesa menos, por regra do site.

---

## 2. Ordem recomendada de implementação

1. **Celulares.** É a maior demanda do varejo eletrônico. O Open Icecat já está integrado e tem fichas de Samsung e Motorola. A Motorola anunciou adesão ao Open Icecat em 08/2024. O CSV da Anatel permite marcar de forma determinística se o modelo é a **versão homologada no Brasil**, um diferencial verificável que os concorrentes raramente mostram. A comissão é boa na Amazon (8%) e baixa no ML e na Shopee (1–4%).
2. **Notebooks.** As fichas Icecat de HP, Lenovo, Dell, Acer e ASUS (marcas tradicionais de TI) dão RAM, SSD, CPU, tela e peso sem ambiguidade. O risco é a explosão de SKUs e configurações regionais. É preciso medir quantos SKUs têm EAN brasileiro (prefixo 789/790) ou `Country_Markets` = BR. Marcas locais (Positivo, Vaio, Multilaser) **não confirmadas** no Icecat.
3. **Relógios esportivos / GPS.** O nicho cresce junto com a corrida de rua (provas: 2.827 em 2024 → 5.241 em 2025, segundo a Abraceo). Os critérios são objetivos e declarados pelo fabricante: autonomia em modo GPS, GNSS multibanda, sensor óptico, peso, resistência à água. O gargalo é a fonte: a cobertura Icecat de Garmin, Coros, Polar e Amazfit **não foi confirmada**. Comece pelo levantamento de cobertura.
4. **Air fryer.** A demanda é a mais forte entre os eletroportáteis: 64% dos lares em 2025 (Worldpanel) e produto mais procurado em Black Fridays recentes (Google). A comissão é de 8% na Amazon. Mas **não há tabela Inmetro PBE de air fryer**: só certificação de segurança, consultável no ProdCert sem exportação. E as marcas nacionais (Mondial, Britânia, Philco, Arno, Electrolux) provavelmente não estão no Icecat (**não confirmado**). Só entra se houver fonte determinística para pelo menos 40 modelos e 8 marcas.
5. **Creatina.** O produto é simples e os critérios são objetivos: monohidratada sim/não, selo Creapure declarado, gramas por dose, preço por grama de creatina (calculado da oferta e do peso líquido). A comissão é de 13% na Amazon (Alimentos/Saúde). Há laudos públicos por marca (ABENUTRI/Eurofins 2023–2024; Anvisa/INCQS 04/2025). Falta uma base estruturada por EAN e o risco regulatório e de alegações de saúde é real. Exige revisão jurídica antes.
6. **Tênis de corrida.** A demanda é alta (vendas de tênis: R$ 21,6 bi em 2025, +15% segundo a Euromonitor). Mas os dados são só declarados pelo fabricante e divergem da medição: em 115 tênis, 65% tinham drop medido ≥10% diferente do declarado (RunRepeat). Não há base aberta com licença comercial. Grade de tamanhos e cores dificulta casar ofertas. Fica por último entre os não regulados.
7. **Whey protein.** A demanda e a comissão são altas: mercado de US$ 165 mi (2021) → US$ 360 mi (2025), segundo a Bain. Mas o principal dado comparável (proteína por dose) vem do rótulo, comprovadamente pouco confiável: em 124 produtos, 39% tinham indício de fraude, e a Senacon suspendeu 48 marcas em 12/2024. A fronteira com orientação nutricional é tênue. Só depois de creatina, e com política editorial e jurídica própria.

---

## 3. Detalhamento por categoria

### 3.1 Celulares

**Fontes de dados**

| Fonte | O que extrair | Acesso | Licença | EAN |
|---|---|---|---|---|
| Anatel – Produtos certificados/homologados | nº de homologação, fabricante, solicitante, modelo, nome comercial, tipo de produto, data de homologação, validade, situação | Download `produtos_certificados.zip` (CSV). Endereço documentado por terceiro: `https://www.anatel.gov.br/dadosabertos/paineis_de_dados/certificacao_de_produtos/produtos_certificados.zip` (Apify `kman-br/anatel`). Também listado no dados.gov.br | O site da Anatel declara CC BY-ND 3.0 para o conteúdo do portal. A licença específica do conjunto **não foi confirmada** | **Não** (campos listados não incluem EAN) |
| Anatel – Celulares 5G homologados | lista de aparelhos 5G | Página com captcha. Há glossário de metadados no diretório PDA/Certificação | idem | não confirmado |
| Open Icecat | ficha oficial (tela, chip, RAM, armazenamento, bateria, câmeras, 5G, peso) | XML/JSON. Índice `files.index.xml.gz` com `EAN_UPCS`, `Catid`, `Supplier_id`, `Updated`. Consulta por EAN via `xml_server3.cgi?ean_upc=` | Open Content License + Fair Use (aviso "AS IS"; >1 milhão de fichas/mês por repositório é cobrado). Proibido usar para treinar IA sem licença comercial | **Sim** |

**Ponto crítico:** as fichas Icecat encontradas (ex.: Galaxy A56, `SM-A566B…EUB`, EAN 8806…) são **SKUs europeus**. A existência de SKUs brasileiros com EAN nacional **não foi confirmada**. O CSV da Anatel é o caminho determinístico para ligar o modelo BR (código de modelo) à ficha Icecat do mesmo modelo-base.

**Critérios verificáveis:**
- armazenamento e RAM
- tamanho e tipo de tela
- bateria (mAh)
- chipset
- 5G (Icecat e Anatel)
- NFC
- resistência IP
- peso
- homologação Anatel válida (sim/não)

Preço por GB é calculável. Não são verificáveis de forma objetiva: "qualidade de câmera" e "desempenho real" (exigiriam testes próprios).

**Comercial:** Amazon "Celulares e Tecnologia Sem Fio" 8%. ML "Eletrônicos e Informática" 1–4% (faixa de mercado). Shopee celulares 1–3% (faixa histórica, fonte não oficial). Presença ampla nas três lojas.

**Demanda:** Omdia (2025): Samsung ~40%, Motorola 24% e Xiaomi 16% do mercado brasileiro. Segundo o Google (Virada Black Friday, 11/2026), o interesse por smartphones na Black Friday 2026 ficou igual ou acima do ano anterior. Volume absoluto de buscas: **não confirmado**.

**Marcas (≥8):** Samsung, Motorola, Xiaomi, Apple, Realme, Honor, Infinix, Oppo… Viável para 40 modelos e 8 marcas, mas a cobertura Icecat de Realme, Honor e Infinix **não foi confirmada**.

**Riscos:** variantes regionais, aparelhos não homologados (mercado "irregular") e ciclo de lançamento curto. A janela de 120 dias deve funcionar bem, porque o Icecat tem campo `Updated`.

### 3.2 Notebooks

**Fontes de dados:**
- **Open Icecat:** CPU, GPU, RAM, armazenamento, tela (tamanho, resolução, Hz), peso, bateria (Wh), portas, SO. Formatos XML, JSON e CSV, com EAN.
- **Inmetro:** a Agenda Regulatória 2026–2027 cita "Bens de informática" (Portaria 304/2023), mas sem etiqueta PBE para notebooks. Nenhuma tabela de eficiência encontrada.
- **Anatel:** homologa o Wi-Fi e o Bluetooth do equipamento. Serve para confirmar o modelo, não para especificação.

**Critérios verificáveis:** todos os listados acima. Preço por GB de RAM/SSD é calculável. Não são verificáveis: desempenho real, qualidade da tela além da especificação e autonomia real (a declarada pelo fabricante é verificável como "declarada").

**Comercial:** Amazon "Informática" 8%. ML 1–4%. Shopee eletrônicos 1–4% (não oficial).

**Demanda:** sinais de aquecimento no fim de 2025 (fim do Windows 10) e alta do preço da memória (reportagens Tecmundo/Convergência Digital; a Tecmundo não pôde ser aberta). Volumes: **não confirmado**.

**Automação e riscos:**
- uma mesma linha tem dezenas de configurações, o que exige casar ofertas por part number e EAN
- os títulos de anúncio nos marketplaces são ruidosos
- a cobertura Icecat de SKUs BR (teclado ABNT2, Windows PT-BR) **não foi confirmada**

### 3.3 Relógios esportivos / GPS de corrida

**Fontes de dados:**
- **Páginas de especificação dos fabricantes:** a Garmin publica especificações em manuais web (www8.garmin.com/manuals/webhelp/…), incluindo pt-BR. Não há API pública nem licença aberta (**não confirmado**).
- **Open Icecat:** cobertura de Garmin, Polar, Coros e Amazfit **não confirmada**. A busca retornou o Forerunner 265 em varejistas europeus, não no Icecat.
- **Anatel:** relógios com Bluetooth e Wi-Fi são homologados. O CSV confirma modelo e fabricante, sem especificações.

**Critérios verificáveis:**
- autonomia declarada (modo smartwatch e modo GPS)
- GNSS (multibanda / dual-frequency)
- frequência cardíaca no pulso
- mapas
- música
- pagamento NFC
- ATM/resistência à água
- peso
- tamanho da caixa
- compatibilidade iOS/Android

"Precisão do GPS" só seria verificável com teste próprio.

**Comercial:** Amazon "Relógios" 7%. Smartwatch pode cair em "Eletrônicos" (8%); a classificação por produto **não foi confirmada**. ML: provavelmente "Eletrônicos" 1–4% (não confirmado).

**Demanda:** corrida de rua em alta, com 85% mais provas de 2024 para 2025 (Abraceo, via O Hoje 07/2026). Volume de buscas de "relógio GPS corrida": **não confirmado**.

**Marcas (≥8):** Garmin, Coros, Polar, Suunto, Amazfit, Apple, Samsung, Huawei, Xiaomi. Viável. Para 40 modelos *recomendáveis para corrida*, é preciso incluir smartwatches generalistas com GPS.

### 3.4 Air fryer

**Fontes de dados:**
- **Inmetro PBE:** não há tabela de eficiência para fritadeira elétrica. Foram encontradas apenas tabelas de fogões, fornos a gás e micro-ondas. A Agenda Regulatória 2026–2027 não menciona air fryer. **Conclusão: o PBE não serve aqui.**
- **Inmetro – certificação de segurança (Portaria 148/2022, eletrodomésticos):** a fritadeira não aparece na lista de exclusões do escopo, o que indica (mas **não confirma**) que ela está no escopo.
- **Inmetro – ProdCert:** consulta web, base atualizada toda noite, **sem exportação ou API** documentada. Campos não descritos.
- **Open Icecat:** há ficha da Philips Essential HD9252/51 (SKU europeu: capacidade 4,1 L, 1400 W). A cobertura de Mondial, Britânia, Philco, Arno, Electrolux, Oster e WAP **não foi confirmada** (provavelmente ausente).
- **Manuais e fichas dos fabricantes (PDF):** por exemplo, documents.philips.com e suporte.britania.com.br. A extração seria semimanual.

**Critérios verificáveis:**
- capacidade (L)
- potência (W)
- tensão (110/220/bivolt)
- cesto vs forno
- número de cestos
- revestimento declarado
- timer e temperatura máxima

Preço por litro é calculável. "Assa por igual" e durabilidade não são verificáveis.

**Comercial:** Amazon "Cozinha" ou "Eletrodomésticos" 8%. ML "Eletrodomésticos" 3–7% ou "Casa" 4–10% (faixas de mercado, não oficiais). Shopee eletrodomésticos 3–8% (não oficial).

**Demanda:**
- presente em 64% dos lares em 2025, contra 36,2% em 2022
- intenção de compra para o ano seguinte de 20%, a maior entre os eletrodomésticos (Worldpanel by Numerator, via Central do Varejo, 06/2026)
- produto mais desejado em Black Fridays recentes segundo o Google Trends (Folha PE, 11/2026)
- sazonalidade forte em novembro

**Riscos e automação:** sem fonte determinística única. Casar ofertas por tensão (110 V/220 V) exige atenção. Recomendação: só implementar se o levantamento do Icecat mostrar pelo menos 40 modelos e 8 marcas vendidos no BR.

### 3.5 Creatina

**Fontes de dados:**
- **Anvisa – análise de 41 creatinas (29 fabricantes)**, divulgada em 23/04/2025:
  - feita pelo INCQS/Fiocruz, com coleta no 2º semestre de 2024
  - critérios: teor (tolerância de 20%, referência 3.000 mg), rotulagem e matérias estranhas
  - resultado: só 1 produto abaixo do teor (nome não divulgado) e 40 de 41 com erro de rotulagem
  - formato: notícia com tabela, sem dados abertos
- **ABENUTRI – Programa de Automonitoramento (PAM):**
  - PDFs hospedados no gov.br/Senacon, com ficha por produto: empresa, produto, peso, lote, fabricação, validade, valor declarado, resultado Eurofins por dose e variação %
  - 2024: 88 produtos, 77% aprovados e 23% reprovados (resumo do PDF); 18 marcas reprovadas segundo a imprensa
  - licença **não declarada**
  - os fabricantes contestaram judicialmente a divulgação (O Liberal, 10/2024)
  - formato: PDF, que exige extração de tabela
- **Anvisa – dados abertos:** `dados.anvisa.gov.br/dados/DADOS_ABERTOS_ALIMENTO.csv` (atualizado diariamente). Campos e inclusão de suplementos **não confirmados**: dicionário ilegível pela ferramenta e host bloqueado no sandbox.
- **Regulação:**
  - RDC 843/2024 e IN 281/2024: suplementos passam a exigir **notificação** na Anvisa, com prazos de adequação de 18–31 meses
  - RDC 243/2018 e IN 28/2018: composição e limites
  - uma base pública de notificações **não foi confirmada**
- **EAN:** nenhuma dessas fontes traz EAN (não confirmado para o CSV Anvisa).

**Critérios verificáveis:**
- forma declarada (monohidratada)
- selo Creapure declarado
- creatina por dose (g)
- peso líquido
- preço por grama de creatina
- presença de aditivos ou sabor (rótulo)
- resultado em laudo público (aprovado ou reprovado, com data e fonte)

**Não fazer:** recomendar dose, sugerir efeitos ou "para quem é indicada".

**Comercial:** Amazon "Alimentos e Bebidas" ou "Saúde e Cuidados Pessoais" 13% (tabela oficial). A categoria exata de suplementos **não foi confirmada**. ML "Esportes e Fitness" 4–10% (não oficial). Shopee: não confirmado.

**Demanda:** as buscas por "suplemento alimentar" no Brasil bateram recorde em 2026, com +100% contra 2021 (Google Trends, via ES Hoje, 08/2026). Números específicos de "creatina": **não confirmado**.

**Riscos:**
- regulatório: alegações de saúde, CDC e a própria Anvisa
- jurídico: citar laudos que os fabricantes contestam
- verificabilidade: o rótulo pode estar errado

Mitigação: mostrar "declarado pelo fabricante" separado de "resultado de laudo X (data)", nunca inferir.

### 3.6 Tênis de corrida

**Fontes de dados:**
- **Fabricantes:** páginas de produto (ASICS, Olympikus, Nike, adidas, Mizuno, Fila, Puma…). Drop e peso nem sempre são publicados. Sem API ou licença aberta. Varejistas (Centauro, Velocità) replicam drop e peso.
- **RunRepeat:** dados de laboratório (mais de 30 testes, atualização diária, formatos CSV/XLSX/JSON/SQL). **Uso comercial proibido** sem acordo (página "Lab data for academic use").
  - O estudo deles sobre drop (122 medidos, 115 na distribuição) mostra divergência relevante: 65% com desvio ≥10% e 37% com ≥20%, com média por marca de 10% (Nike) a 34% (New Balance).
- **Open Icecat:** cobertura de calçados esportivos **não confirmada**.
- **EAN:** existe por tamanho e cor. Não há fonte aberta que o ligue ao modelo.

**Critérios verificáveis:**
- drop (mm) declarado
- peso declarado (e o tamanho de referência)
- altura da entressola
- placa de carbono (sim/não)
- tipo de pisada **só se declarado** pelo fabricante
- uso indicado declarado (treino/prova)

Conforto e amortecimento "sentido" não são verificáveis.

**Comercial:** Amazon "Calçados" 7%; ML "Moda e Beleza" 6–16% (não oficial); Shopee moda 6–20% (não oficial). Lojas especializadas (Centauro, Netshoes) podem estar no Awin ou Lomadee (**não confirmado**).

**Demanda:** vendas de tênis de R$ 21,6 bi em 2025, +15% (Euromonitor via O Hoje). Corrida é a atividade mais registrada no Strava pelos brasileiros (Forbes, 12/2025).

**Automação e riscos:**
- variantes de tamanho, cor e gênero
- versões anuais (Novablast 5 → 6)
- edições exclusivas de loja
- disponibilidade de numeração muda diariamente

O casamento de ofertas é o mais difícil das sete categorias.

### 3.7 Whey protein

**Fontes de dados:**
- **Rótulo:** proteína por dose, dose, tipo (concentrado, isolado, hidrolisado) e aminograma (quando publicado).
- **ABENUTRI:** 124 produtos analisados, 39% com indício de fraude por proteína abaixo do declarado ou *amino spiking*. Houve a determinação da Senacon de 12/2024 (48 marcas, 9 sites). Segundo a Brasnutri, os laudos usam amostras de 2022, o que fica **fora de qualquer janela de 120 dias**.
- **IDEC:** levantamento de alegações de proteína (PDF), não aberto nesta pesquisa.
- **Anvisa:** mesma situação da creatina.

**Critérios verificáveis:**
- proteína por dose (declarada)
- % proteína (g proteína / g dose)
- preço por grama de proteína (calculável)
- tipo declarado
- presença em lista de suspensão da Senacon

"Qualidade" e "absorção" não são verificáveis.

**Comercial:** Amazon 13% (categoria provável; **não confirmado**); ML 4–10% (não oficial).

**Demanda:** mercado de whey (concentrado e isolado) de US$ 165 mi (2021) → US$ 360 mi (2025); WPI com volume +20% a.a. (Bain, 2026).

**Riscos:** os mais altos de todos.
- o dado principal pode ser falso
- os laudos são contestados e antigos
- confusão com orientação nutricional, agravada por GLP-1 e "proteína para idosos"

---

## 4. Primeiro passo técnico concreto por categoria

> Nenhum código foi escrito no repositório. Os passos abaixo são para a equipe executar.

1. **Celulares**
   - Baixe `https://www.anatel.gov.br/dadosabertos/paineis_de_dados/certificacao_de_produtos/produtos_certificados.zip` e inspecione os valores distintos de `tipo_produto`. O rótulo exato de "telefone celular" **não foi confirmado**.
   - Baixe também o glossário em `anatel.gov.br/dadosabertos/PDA/Certificacao/` e confirme a licença do conjunto.
   - Libere `www.anatel.gov.br` no proxy, que estava bloqueado nesta sessão.
   - Em paralelo, baixe `https://data.icecat.biz/export/freexml/EN/files.index.xml.gz` e `refs/CategoriesList.xml.gz`, filtre o `Catid` de smartphones e conte os produtos com `EAN_UPCS` de prefixo 789/790 ou `Country_Markets` = BR.
2. **Notebooks:** use o mesmo `files.index.xml.gz` e filtre o `Catid` de notebooks. Gere a contagem por `Supplier_id` (marca) e por presença de EAN brasileiro. Critério de saída: pelo menos 40 modelos e 8 marcas com ficha atualizada há no máximo 120 dias (campo `Updated`).
3. **Relógios GPS:** filtre o índice Icecat pela categoria de smartwatches e verifique os `Supplier_id` de Garmin, Coros, Polar, Suunto e Amazfit. Se a cobertura for insuficiente, avalie as páginas de especificação da Garmin em www8.garmin.com/manuals (pt-BR), conferindo licença e termos antes de extrair.
4. **Air fryer:**
   - Filtre o índice Icecat pela categoria de fritadeiras e liste marcas e SKUs com EAN brasileiro.
   - Consulte manualmente o ProdCert (`http://www.inmetro.gov.br/prodcert/`) para 10 modelos e veja se os campos permitem casar com modelos de varejo.
   - Pergunte ao Inmetro (recebeocc@inmetro.gov.br) se existe exportação.
5. **Creatina:**
   - Libere `dados.anvisa.gov.br` e baixe `DADOS_ABERTOS_ALIMENTO.csv` com `Documentacao_e_Dicionario_de_Dados_ALIMENTOS.pdf`, para verificar se há suplementos notificados, marca, produto e algum identificador.
   - Baixe o PDF `2024____analise__resultados_pam___creatinas_.pdf` (gov.br/mj) e teste a extração de tabela.
   - Antes de publicar qualquer laudo, passe por revisão jurídica.
6. **Tênis:**
   - Peça à RunRepeat uma licença comercial (o contato está na página science-use).
   - Em paralelo, verifique em 5 fabricantes (ASICS, Olympikus, Nike, adidas, Mizuno) se as páginas de produto expõem drop e peso em JSON-LD/schema.org, o que tornaria a extração determinística.
7. **Whey:** os mesmos passos de Anvisa/ABENUTRI da creatina, mais o PDF do IDEC (`idec.org.br/sites/default/files/idec_levantamento_alegacoes_de_proteina.pdf`) e a lista da Senacon de 12/2024. Antes de tudo, defina a política editorial: rótulo × laudo × suspensão.

---

## 5. Pontos não confirmados (resumo)

- **Anatel:**
  - licença específica do CSV
  - frequência de atualização
  - ausência de EAN (inferida a partir da lista de campos de terceiro)
- **Open Icecat:**
  - cobertura de SKUs e EANs brasileiros
  - cobertura de Garmin, Coros, Polar, Amazfit, Realme, Honor, Infinix, Positivo, Mondial, Britânia, Arno e calçados esportivos
- **Anvisa:**
  - campos do `DADOS_ABERTOS_ALIMENTO.csv`
  - inclusão de suplementos
  - existência de base pública de notificações (RDC 843/2024)
- **Comissões:**
  - **Mercado Livre e Shopee:** só faixas de blogs (DivulgaNinja). Não há tabela oficial pública; os valores ficam no painel de afiliado.
  - **Amazon:** a tabela oficial foi aberta, mas sem data de vigência (rodapé 1996–2025). Um blog (fluxopromo) a reproduz com os mesmos 8% / 7% / 13%. Outro (DivulgaNinja) dá valores diferentes ("até 7%" eletrônicos, "até 13%" calçados), que divergem da tabela oficial e devem ser descartados.
  - **Awin, Lomadee e Magalu Parceiro:** não pesquisados ou não confirmados.
- **Demanda:** volumes absolutos de busca por termo (Google Trends ou Keyword Planner) não foram coletados. É preciso rodar o Google Trends para os sete termos, Brasil, 5 anos.

---

## 6. Fontes

### Abertas efetivamente nesta pesquisa (conteúdo lido)

- **Amazon Associados – tabela de taxas (oficial):** https://associados.amazon.com.br/help/node/topic/GRXPHT8U84RAYDXZ
- **Comissões Amazon (secundária):** https://fluxopromo.com/blog/afiliado-amazon-como-comecar
- **Comissões Amazon (secundária, divergente):** https://www.divulganinja.com.br/blog/quanto-ganha-um-afiliado-amazon-no-brasil-2026/
- **Mercado Livre afiliados (faixas não oficiais):** https://www.divulganinja.com.br/blog/quanto-mercado-livre-paga-afiliados-comissoes
- **Shopee afiliados (faixas não oficiais):** https://www.divulganinja.com.br/blog/quanto-a-shopee-paga-para-afiliados
- **Shopee (oficial; sem taxas):** https://shopee.com.br/blog/afiliado-shopee-comissao-pagamentos/
- **Anatel – Dados Abertos:** https://www.gov.br/anatel/pt-br/dados/dados-abertos
- **Anatel – campos e URL do ZIP (via terceiro):** https://apify.com/kman-br/anatel.md
- **Open Icecat – oferta:** https://icecat.com/structured-data-content-users
- **Open Icecat – Fair Use Policy:** https://iceclog.com/open-icecat-fair-use-policy/
- **Open Icecat – manual OCI (índices, EAN, endpoints):** https://iceclog.com/?p=19943
- **Motorola no Open Icecat:** https://iceclog.com/motorola-joins-open-icecat-to-enhance-product-visibility/
- **Inmetro ProdCert:** https://www.gov.br/inmetro/pt-br/centrais-de-conteudo/sistemas/prodcert
- **Inmetro – escopo da Portaria 148/2022:** https://www.gov.br/inmetro/pt-br/acesso-a-informacao/perguntas-frequentes/avaliacao-da-conformidade/aparelhos-eletrodomesticos-e-similares/quais-eletrodomesticos-nao-estao-no-escopo-da-portaria-inmetro-ndeg-148-de-2022
- **Inmetro – Agenda Regulatória 2026–2027:** https://www.gov.br/inmetro/pt-br/assuntos/regulamentacao/agenda-regulatoria/Agenda_Regulatoria_Dconf_20262027.pdf
- **Anvisa – índice de dados abertos:** https://dados.anvisa.gov.br/dados/
- **Anvisa/INCQS – creatinas 2025:** https://agenciagov.ebc.com.br/noticias/202504/creatinas-anvisa-divulga-resultados-de-analise-em-suplementos
- **ABENUTRI/Eurofins PAM creatinas (PDF):** https://www.gov.br/mj/pt-br/assuntos/secretaria-nacional-do-consumidor-senacon/2024____analise__resultados_pam___creatinas_.pdf
- **Creatinas ABENUTRI 2024 (imprensa):** https://www.oliberal.com/brasil/mais-de-10-marcas-de-creatina-sao-reprovadas-em-estudo-veja-quais-sao-1.872932
- **Whey – ABENUTRI/Senacon:** https://www.opovo.com.br/noticias/saude/2025/06/04/whey-protein-relembre-marcas-reprovadas-na-ultima-analise-do-suplemento.html
- **Mercado de whey (Bain):** https://www.bain.com/pt-br/about/media-center/press-releases/south-america/2026/mercado-de-whey-protein-dobra-de-tamanho-com-avanco-do-glp-1-e-busca-por-longevidade/
- **Buscas por suplementos (Google Trends):** https://eshoje.com.br/saude/2026/08/buscas-suplementos-google/
- **RunRepeat – drop declarado × medido:** https://runrepeat.com/guides/how-brands-heel-to-toe-drop-measurements-differ-from-reality-in-running-shoes
- **RunRepeat – termos dos dados de laboratório:** https://runrepeat.com/science-use
- **Mercado de tênis e corrida:** https://ohoje.com/2026/07/31/corrida-academia-e-bem-estar-fazem-mercado-de-tenis-disparar-no-brasil/
- **Air fryer – 64% dos lares:** https://centraldovarejo.com.br/airfryer-chega-a-64-dos-lares-brasileiros-e-lidera-nova-onda-de-eletrodomesticos-de-conveniencia/
- **Air fryer – Google Black Friday:** https://www.folhape.com.br/economia/gta-6-e-calor-podem-tirar-protagonismo-da-air-fryer-na-black/526716/
- **Smartphones – Omdia 2025:** https://olhardigital.com.br/2026/02/19/pro/venda-de-celulares-bate-recorde-na-america-latina-em-2025/

### Tentadas sem conteúdo útil

| Fonte | Motivo |
|---|---|
| dados.gov.br (conjunto Anatel) | exige JavaScript |
| Anatel "Celulares 5G Homologados" | captcha |
| `www.anatel.gov.br` e `dados.anvisa.gov.br` (download direto) | bloqueados pelo proxy da sessão |
| Dicionários PDF da Anvisa | conteúdo binário ilegível |
| Painéis de alimentos Anvisa | página sem conteúdo |
| Lista de marcas Icecat | anti-bot |
| PDF GS1 "Homologação Anatel" | sem conteúdo |
| Tecmundo (PCs 2025) | robots |
| Tribuna do Norte | robots |
| Academia de Afiliados ML | robots |

### Vistas apenas em resultado de busca (não abertas)

- Fichas Icecat do Galaxy A56 (SKUs europeus): https://icecat.co.uk/en/prefere/gb/p/samsung/sm-a566bzkaeub/galaxy-smartphones-8806095982892-galaxy+a56+5g-128696438.html
- Ficha Icecat Philips HD9252/51: https://icecat.co.uk/p/philips/hd9252-51/essential-fryers-6973869390244-hd9252-51-92667107.html
- IDEC – alegações de proteína: https://idec.org.br/sites/default/files/idec_levantamento_alegacoes_de_proteina.pdf
- Garmin – manuais com especificações: https://www8.garmin.com/manuals/webhelp/forerunner245/PT-BR/GUID-BE888A02-503B-41E6-8F34-15604E0B9CA3.html
