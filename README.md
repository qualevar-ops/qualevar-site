# Qual Levar

Compare melhor. Escolha certo.

- `categories/`: configuração e dados de cada categoria (atributos, perguntas, regras, fontes, critérios de qualidade).
- `src/lib.mjs`: regras determinísticas (validação, variantes, critérios de qualidade, recomendação, comparação, busca).
- `scripts/`: pipeline de dados, geração do site, páginas estáticas, imagens para o Pinterest, extração do Inmetro.
- `site/`: aplicação. `npm run build` gera catálogo, páginas estáticas, sitemap e robots.
- `.github/workflows/`: testes, publicação no Cloudflare Pages e atualização semanal de dados.
- `ops/`: relatórios de qualidade e registros operacionais.
