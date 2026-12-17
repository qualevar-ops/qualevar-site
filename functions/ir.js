// Redirecionamento para lojas com registro de clique (Cloudflare Pages Function).
// Só redireciona para domínios de lojas e redes de afiliados conhecidos. Não grava IP, cookie nem identificador:
// apenas loja, produto, categoria, página e origem do tráfego (domínio de referência ou utm_source).
export const PERMITIDOS = /(^|\.)(amazon\.com\.br|mercadolivre\.com\.br|mercadolibre\.com|magazineluiza\.com\.br|magalu\.com|awin1\.com|awin\.com|casasbahia\.com\.br|pontofrio\.com\.br|extra\.com\.br|fastshop\.com\.br|carrefour\.com\.br|americanas\.com\.br|submarino\.com\.br|kabum\.com\.br|samsung\.com|lg\.com|electrolux\.com\.br|brastemp\.com\.br|consul\.com\.br|dell\.com|lenovo\.com|motorola\.com\.br|leroymerlin\.com\.br|shopee\.com\.br|aliexpress\.com|lmdee\.link|lomadee\.com|lomadee\.com\.br|friopecas\.com\.br|ferramentaskennedy\.com\.br|amoedo\.com\.br|shopinfo\.com\.br|promofarma\.com\.br|livrariascuritiba\.com\.br|candide\.com\.br|toymania\.com\.br|brinox\.com\.br)$/i;
const corta = (v, n) => String(v || '').slice(0, n);
// Classificação do clique (gravada na coluna ambiente). Relatórios contam só 'producao'.
// 'robo': rastreadores, verificadores de link, pré-carregamento, navegadores automatizados ou acesso sem vir de uma página do site.
// 'sem-clique': passou pelos filtros, mas o link não recebeu interação no navegador (marca h=1 posta pelo analytics.js).
// 'producao': clique com todos os sinais. Nenhum sinal isolado prova que é uma pessoa; é a melhor estimativa disponível.
// Vigente desde a versão de 10/12/2026: dados anteriores são tratados como históricos e contaminados.
const ROBO = /bot|crawl|spider|slurp|fetch|preview|headless|python|curl|wget|httpclient|axios|node-fetch|go-http|java\/|lighthouse|monitor|checker|scrap|phantom|selenium|puppeteer|playwright/i;

export function classificar(url, headers, cf) {
  const h = n => headers.get(n) || '';
  if (!url.hostname.endsWith('qualevar.com.br')) return 'previa';
  const ua = h('user-agent');
  if (!ua || ROBO.test(ua)) return 'robo';
  if (cf && (cf.verifiedBotCategory || (cf.botManagement && cf.botManagement.verifiedBot))) return 'robo';
  if (/prefetch|prerender/i.test(h('sec-purpose') + h('purpose') + h('x-moz') + h('x-purpose'))) return 'robo';
  let ref;
  try { ref = new URL(h('referer')); } catch { return 'robo'; }
  if (!ref.hostname.endsWith('qualevar.com.br')) return 'robo';
  const modo = h('sec-fetch-mode');
  if (modo && modo !== 'navigate') return 'robo';
  if (!h('accept-language')) return 'robo';
  return url.searchParams.get('h') === '1' ? 'producao' : 'sem-clique';
}

export async function onRequestGet({ request, env, waitUntil }) {
  const u = new URL(request.url);
  let destino;
  try { destino = new URL(u.searchParams.get('u') || ''); } catch { return Response.redirect(new URL('/', u).toString(), 302); }
  if (destino.protocol !== 'https:' || !PERMITIDOS.test(destino.hostname)) return Response.redirect(new URL('/', u).toString(), 302);
  if (env.DB) {
    let pagina = '/';
    try { pagina = new URL(request.headers.get('referer')).pathname; } catch { }
    const reg = env.DB.prepare('INSERT INTO cliques (ts, loja, produto, categoria, pagina, origem, ambiente) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(new Date().toISOString(), corta(u.searchParams.get('l'), 40), corta(u.searchParams.get('p'), 120), corta(u.searchParams.get('c'), 40),
        corta(pagina, 200), corta(u.searchParams.get('o'), 80), classificar(u, request.headers, request.cf))
      .run().catch(() => null);
    waitUntil(reg);
  }
  // Atribuição: o parâmetro de rastreamento de cada rede volta nos relatórios de vendas da própria rede.
  // Awin: clickref (até 50 caracteres) = origem|produto. Amazon e Mercado Livre usam tags por canal definidas no link.
  const ref = corta(`${u.searchParams.get('o') || 'direto'}|${u.searchParams.get('p') || ''}`.replace(/[^\w:|.-]/g, ''), 50);
  if (/(^|\.)awin1\.com$/i.test(destino.hostname) && !destino.searchParams.has('clickref')) destino.searchParams.set('clickref', ref);
  // Lomadee: mdasc é o subid do deep link e volta nos relatórios de comissão da Lomadee.
  if (/(^|\.)lmdee\.link$/i.test(destino.hostname)) destino.searchParams.set('mdasc', ref.replace(/[|:]/g, '_'));
  return new Response(null, { status: 302, headers: { Location: destino.toString(), 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer-when-downgrade' } });
}
