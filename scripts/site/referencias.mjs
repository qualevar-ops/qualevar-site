// Pacote de referências visuais do site para o CMO (direção visual e experiência do usuário).
// Captura o site em produção (celular 390 px e computador 1440 px), extrai a identidade em uso (cores, fontes,
// variáveis de CSS) e registra o que precisa ser preservado de SEO em cada página (título, descrição, canônica,
// H1, estrutura de títulos, dados estruturados, indexação). Não altera nada no site.
//   BASE=https://qualevar.com.br node scripts/site/referencias.mjs content/social/referencias-site
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = (process.env.BASE || 'https://qualevar.com.br').replace(/\/$/, '');
const OUT = process.argv[2] || 'content/social/referencias-site';
const CAP = path.join(OUT, 'capturas');
fs.mkdirSync(CAP, { recursive: true });

// Uma página de cada modelo (template) do site.
const PAGINAS = [
  ['inicio', '/'], ['categoria', '/televisores/'], ['categoria-ar', '/ar-condicionado/'], ['assistente', '/televisores/escolher/'],
  ['resultado-assistente', '/ar-condicionado/escolher/?amb=quarto&area=12&sol=s&pessoas=2&aparelhos=1&horas=8&calor=s&aquecer=n&pri=silencio&tensao=220&marcas=sp&orc=livre'],
  ['lista-modelos', '/televisores/modelos/'], ['marcas', '/televisores/marcas/'], ['entenda', '/televisores/entenda/'],
  ['guias', '/guias/'], ['comparativos', '/comparativos/'], ['como-funciona', '/como-funciona/'], ['sobre', '/sobre/'], ['busca', '/buscar/?q=samsung']
];
const TELAS = [['celular', { width: 390, height: 844 }, 3, true], ['computador', { width: 1440, height: 900 }, 1, false]];

const b = await chromium.launch();
// Páginas dinâmicas: produto, comparação, guia e comparativo reais.
try {
  const p = await b.newPage();
  const d = await (await p.request.get(BASE + '/assets/dados/televisores.json')).json();
  const ps = (d.produtos || d).filter(x => x.rec !== false), foto = ps.find(x => x.imagem) || ps[0];
  if (foto) PAGINAS.push(['produto', `/televisores/${foto.id}/`]);
  PAGINAS.push(['comparar', `/comparar/?c=televisores&ids=${ps.slice(0, 3).map(x => x.id).join(',')}`]);
  const g = (await (await p.request.get(BASE + '/guias/')).text()).match(/href="(\/guias\/[a-z0-9-]+\/)"/); if (g) PAGINAS.push(['guia', g[1]]);
  const c = (await (await p.request.get(BASE + '/comparativos/')).text()).match(/href="(\/comparativos\/[a-z0-9-]+\/)"/); if (c) PAGINAS.push(['comparativo', c[1]]);
  await p.close();
} catch (e) { console.log('páginas dinâmicas:', e.message); }

const seo = [];
let identidade = null;
for (const [tela, viewport, dsf, mob] of TELAS) {
  const ctx = await b.newContext({ viewport, deviceScaleFactor: dsf, isMobile: mob, hasTouch: mob, locale: 'pt-BR' });
  const pg = await ctx.newPage();
  for (const [nome, url] of PAGINAS) {
    try {
      await pg.goto(BASE + url, { waitUntil: 'networkidle', timeout: 45000 });
      await pg.waitForTimeout(800);
      await pg.screenshot({ path: path.join(CAP, `${nome}-${tela}.jpg`), fullPage: true, type: 'jpeg', quality: 72 });
      if (tela === 'computador') {
        seo.push({ nome, url, ...(await pg.evaluate(() => {
          const m = s => document.querySelector(s);
          const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(s => { try { const j = JSON.parse(s.textContent); return (Array.isArray(j) ? j : j['@graph'] || [j]).map(x => x['@type']); } catch { return []; } });
          return { titulo: document.title, descricao: m('meta[name="description"]')?.content || null, canonica: m('link[rel="canonical"]')?.href || null,
            robots: m('meta[name="robots"]')?.content || 'index, follow (padrão)', h1: [...document.querySelectorAll('h1')].map(h => h.innerText.trim()),
            titulos: [...document.querySelectorAll('h2,h3')].slice(0, 25).map(h => `${h.tagName}: ${h.innerText.trim().slice(0, 80)}`), dados_estruturados: [...new Set(ld.flat().filter(Boolean))],
            links_internos: [...new Set([...document.querySelectorAll('a[href^="/"]')].map(a => a.getAttribute('href').split('?')[0]))].length };
        })) });
        if (!identidade) identidade = await pg.evaluate(() => {
          const vars = {};
          for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (r.selectorText === ':root') for (const k of r.style) if (k.startsWith('--')) vars[k] = r.style.getPropertyValue(k).trim(); } catch { } }
          const cs = el => el && getComputedStyle(el), h = cs(document.querySelector('h1')), body = cs(document.body), a = cs(document.querySelector('main a, a'));
          return { variaveis_css: vars, fonte_titulos: h?.fontFamily, peso_titulos: h?.fontWeight, fonte_texto: body.fontFamily, tamanho_texto: body.fontSize, cor_texto: body.color, cor_fundo: body.backgroundColor, cor_links: a?.color,
            fontes_carregadas: [...document.fonts].filter(f => f.status === 'loaded').map(f => `${f.family} ${f.weight}`) };
        });
      }
      console.log(`${tela} ${nome}`);
    } catch (e) { console.log(`falhou ${tela} ${nome}: ${e.message}`); }
  }
  await ctx.close();
}
await b.close();

fs.writeFileSync(path.join(OUT, 'seo-invariantes.json'), JSON.stringify(seo, null, 1));
fs.writeFileSync(path.join(OUT, 'identidade-em-uso.json'), JSON.stringify(identidade, null, 1));
const L = ['# Referências visuais do site Qual Levar (para o CMO)', '', `Gerado em ${new Date().toISOString().slice(0, 10)} a partir do site em produção (${BASE}). Não altera nada no site.`, '',
  '## Conteúdo do pacote', '',
  '- `capturas/`: página inteira de cada modelo de página, no celular (390 px, densidade 3) e no computador (1440 px).',
  '- `identidade-em-uso.json`: variáveis de CSS, fontes e cores realmente aplicadas hoje.',
  '- `marca/` e `marca.md`: logotipo oficial (Q com check) em todas as versões e o manual de identidade aprovado em 07/12/2026.',
  '- `seo-invariantes.json`: o que cada página entrega hoje aos buscadores.', '',
  '## O que qualquer proposta de redesenho precisa preservar', '',
  '1. **Endereços (URLs)** de todas as páginas, sem mudar caminhos nem parâmetros dos assistentes e comparadores.',
  '2. **Título, descrição, canônica e H1** de cada página (podem mudar de visual, não de conteúdo, sem uma revisão de SEO).',
  '3. **Dados estruturados** (Product, FAQPage, BreadcrumbList, ItemList etc.) e o conteúdo de texto que os sustenta.',
  '4. **Conteúdo renderizado no HTML** (o site é estático; nada de conteúdo principal carregado só por JavaScript).',
  '5. **Desempenho**: páginas leves, sem bibliotecas externas pesadas; fontes locais (Archivo e Inter, OFL).',
  '6. **Acessibilidade**: contraste AA, alvos de toque de 44 px, sem rolagem horizontal de 360 px a 2560 px (verificado pelo teste visual automático antes de cada publicação).',
  '7. **Regras de conteúdo**: preço só com fonte e data; comissão não altera ranking; imagens conceituais não podem parecer modelos específicos.', '',
  '## Modelos de página capturados', '', '| Modelo | Endereço | Título | H1 | Dados estruturados |', '| --- | --- | --- | --- | --- |',
  ...seo.map(s => `| ${s.nome} | \`${s.url.slice(0, 60)}\` | ${(s.titulo || '').replace(/\|/g, '/').slice(0, 70)} | ${(s.h1[0] || '—').replace(/\|/g, '/').slice(0, 50)} | ${s.dados_estruturados.join(', ') || '—'} |`), '',
  '## Como entregar mudanças', '',
  'Em um pacote específico (ex.: `site-ux-01/`), com: telas propostas (celular e computador) por modelo de página, componentes com estados (normal, foco, toque), tokens de cor e tipografia, e a lista de páginas afetadas. O Claude implementa, roda os testes visuais e de SEO e publica primeiro na prévia para aprovação.'];
fs.writeFileSync(path.join(OUT, 'LEIA_ME.md'), L.join('\n') + '\n');
console.log(`referências: ${seo.length} páginas`);
