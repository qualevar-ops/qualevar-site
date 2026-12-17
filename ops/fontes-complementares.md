# Fontes complementares ao Inmetro

Objetivo: cobrir critérios que decidem a compra e que o registro oficial não traz (qualidade de imagem, ruído,
medidas, preço, disponibilidade, fotos). Regra: só fontes com uso autorizado; nada de raspagem de sites de terceiros.

| Fonte | O que traria | Situação |
|---|---|---|
| Fichas técnicas oficiais Samsung e LG (samsung.com/br, lg.com/br) | tecnologia da tela, taxa nativa, HDMI 4K 120 Hz, VRR, ALLM, HDR, som, sistema | **em uso nas TVs** desde 03/12/2026: 69 séries Samsung e 90 LG, um modelo de referência por série, com link e data (`data/fabricantes/televisores.json`) |
| Inmetro PBE (dados abertos, CC-BY) | consumo, capacidade, ensaios de desempenho (lavagem, centrifugação, retenção de frio, capacidade a 35 °C) | em uso; atualização semanal automática |
| Texto do registro no Inmetro (descrição do fabricante) | resolução, tecnologia e sistema das TVs; inverter | em uso, rotulado como "declarado pelo fabricante" |
| Feeds dos programas de afiliados (Awin, Mercado Livre, Amazon) | preço, disponibilidade, link para o produto exato, **fotos com licença de uso** do programa | depende dos cadastros do responsável |
| Catálogos abertos de produtos (ex.: Open Icecat) | fichas técnicas de fabricantes que publicam conteúdo aberto | candidato; termos de licença e cobertura de modelos brasileiros a confirmar; exige cadastro gratuito |
| Base europeia de etiquetagem (EPREL) | dados de etiqueta de TVs e eletrodomésticos | candidato; os códigos de modelo europeus em geral diferem dos brasileiros |
| Testes independentes (RTINGS, Consumer Reports, Wirecutter, TechRadar) | medições de imagem, ruído, durabilidade | sem direito de reprodução; podemos apenas citar e linkar. Não usamos números deles. |

## Divergências entre fontes
Quando houver segunda fonte para um produto, o casamento será por EAN (e, na falta dele, marca + código do modelo).
Campos presentes nas duas fontes (tamanho, capacidade, tensão) são comparados; divergência acima da tolerância
do atributo tira o produto das recomendações e gera aviso no relatório de qualidade, como já ocorre com incoerências
internas do Inmetro.

## Regras para fichas de fabricantes
- Leitura pontual das páginas públicas de especificação, no ritmo de navegação de uma pessoa (uma página por série),
  a partir do mapa do site do próprio fabricante. Nada de coleta em massa nem de áreas restritas.
- O robots.txt da Samsung tem regras ambíguas para agentes automatizados; por isso a coleta foi pontual e citada.
  Para ampliar a escala (todas as marcas, eletrodomésticos com medidas), o caminho autorizado é: feeds dos programas
  de afiliados, catálogos abertos com licença (ex.: Open Icecat) ou pedido formal aos fabricantes.
- Só registramos o que a ficha afirma; campo ausente fica vazio. A ficha vale para todos os tamanhos da série.
- Divergência entre o texto do registro do Inmetro e a ficha: mostramos a ficha e registramos aviso no relatório.
