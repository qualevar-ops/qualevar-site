# Awin — situação em 03/12/2026

- Conta de publisher **Qual Levar, ID 3175996**, ativa, região Brasil, site qualevar.com.br cadastrado.
- Perfil 75% completo (falta foto/logo).
- **Pendências do responsável:** ativar a verificação em duas etapas (exigida para acessar dados de pagamento) e
  cadastrar os dados bancários/fiscais; copiar a chave dos feeds (Toolbox > Create-a-Feed) para o segredo
  `AWIN_FEED_KEY` do repositório no GitHub.
- Conta pessoa física: vários programas grandes não aceitam PF (Fastshop, Carrefour, Samsung, LG, Electrolux,
  Brastemp, Consul, Compra Certa, SharkNinja, Polishop, Mobly, Lego). Com CNPJ, dá para pedir adesão a eles.

## Pedidos de adesão enviados (aprovados pelo responsável)
KaBuM (2,3% 1P), Efacil (2%), Lojas taQi (2%), Motorola (3%), Panasonic (2%), Arno (8%), Dufrio (2%), Central Ar (2,8%),
Leveros (3%), Tok&Stok, Cama In Box, Ferramentas Kennedy, Loja do Mecânico, Garmin, Earfun.
Percentuais lidos nos termos de cada programa; podem variar por categoria. Todos têm feed de produtos.

## Integração
- `scripts/ofertas_awin.py` (Actions, 3x ao dia): lista os feeds dos programas aprovados, baixa, filtra categorias
  cobertas, grava `data/ofertas/ofertas.json` e o histórico de menor preço diário.
- `scripts/catalogo_ofertas.py`: produtos de categorias sem Inmetro (smartphones, notebooks, fones, air fryers etc.).
- Build: casa ofertas por EAN ou código do modelo; exibe preço, loja, data, foto e link de afiliado via `/ir`.
- `/ir` (Pages Function): registra o clique no D1 `qualevar-metricas` (sem IP nem cookie) e redireciona.
- A comissão nunca entra na ordem das recomendações.
