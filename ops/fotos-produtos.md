# Fotos de produtos: fontes e associação automática

Regra: foto de um modelo específico só de fonte autorizada e só do produto exato (EAN/GTIN ou marca + código de modelo idênticos). Nada de foto aproximada, de outro tamanho da série ou gerada por IA.

## Caminho principal: Open Icecat (gratuito, conteúdo fornecido pelas marcas)
- `scripts/icecat.py` baixa o índice do Open Icecat, filtra os produtos com mercado Brasil e casa pelo EAN do registro do Inmetro. O resultado vai para `data/imagens/<categoria>.json` e o build mostra a foto e a fonte.
- Nas categorias novas (celulares, notebooks, fones, air fryers, robôs, cafeteiras), a foto vem da própria ficha do modelo.
- Credenciais: conta gratuita Open Icecat; `ICECAT_USER` e `ICECAT_PASS` ficam nos segredos do GitHub.
- Política: Open Icecat Fair Use Policy. Exibimos o aviso "no estado em que se encontra".
- Teste em 05/12/2026 (conta de demonstração): ficha e galeria do Galaxy S24, da air fryer Philips HD9252 e do notebook Lenovo 83NS0004BR (código brasileiro). Os códigos brasileiros das TVs Samsung e LG testados não estavam no catálogo aberto; a cobertura real por EAN aparece no relatório `ops/icecat-perfil.md` da primeira coleta.

## Outras fontes autorizadas
| Fonte | Autorização | Situação |
| --- | --- | --- |
| Lenovo PSREF (psref.lenovo.com) | Referência oficial de especificações e fotos da Lenovo, por número de peça, inclusive códigos BR | Mapeado; exige pedido de uso comercial das imagens à Lenovo |
| Feeds Awin (KaBuM, Casas Bahia, Dufrio, Leveros, Central Ar...) | Imagem do anúncio, prevista no programa | Aguardando aprovação |
| Amazon Associados (SiteStripe e API de produtos) | Imagens liberadas para associados | Depende do cadastro |
| Mercado Livre Afiliados | Imagem do próprio anúncio | Depende do cadastro |
| Lomadee | Ofertas com imagem dos anunciantes | Depende do cadastro |
| Sala de imprensa dos fabricantes (Samsung, LG, Electrolux, Brastemp) | Em geral só uso editorial | Pedido formal de autorização |
| Distribuidoras de conteúdo pago (Syndigo/1WorldSync, Flixmedia, Full Icecat) | Licença comercial | Exige contratação: não feito, sem sua autorização |
| Bancos gratuitos (Pexels) | Licença comercial | Só ambiente, nunca para representar um modelo |
