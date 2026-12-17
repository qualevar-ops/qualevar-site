// Gera o site inteiro como páginas estáticas (rápidas, indexáveis). Ferramentas interativas em assets/qs.js.
// v3: assistente de decisão por categoria, classificações separadas por critério, guias e páginas de produto
// orientadas à decisão. Só categorias aprovadas no quality gate ganham páginas.
import fs from 'node:fs';
// Versão do build (cache): CSS e módulos com ?v=, e _headers pedindo revalidação dos assets.
const VERSAO = fs.existsSync('build/versao.txt') ? fs.readFileSync('build/versao.txt', 'utf8').trim() : Date.now().toString(36).slice(0, 8);
for (const f of ['qs.js']) fs.writeFileSync('site/assets/' + f, fs.readFileSync('site/assets/' + f, 'utf8').replace(/from '\.\/(\w+)\.js(\?v=\w+)?'/g, `from './$1.js?v=${VERSAO}'`));
fs.writeFileSync('site/_headers', '/assets/*.js\n  Cache-Control: public, max-age=0, must-revalidate\n/assets/*.css\n  Cache-Control: public, max-age=0, must-revalidate\n/assets/dados/*\n  Cache-Control: public, max-age=0, must-revalidate\n');
import { slugify, LOJAS } from '../src/lib.mjs';
import { fmt, kwhAno, mediana, economia, termoBusca } from '../src/motor.mjs';
import { METODOLOGIA, ORIGENS, destaquesDe, SELECOES, FILTROS, pontos } from '../src/metodologia.mjs';
import { CARACTERISTICAS } from '../src/caracteristicas.mjs';
import { comparativos } from '../src/comparativos.mjs';
import { GUIAS } from '../src/guias.mjs';
import { JORNADAS, EXPLICA, CRITERIOS, marcasDe, codificar, linhasTV, familiasTV } from '../src/jornada.mjs';
import { infoMarcaCasa } from '../src/jornadacasa.mjs';
import { linhasCategoria } from '../src/linhas.mjs';
import { esc, ilustra, ico, cartao, chips, valorTxt, fichaChave, combina, nomeComercial } from '../src/vitrine.mjs';
import { nomeLinha } from '../src/adequacao.mjs';

const cat = JSON.parse(fs.readFileSync('build/catalog.json', 'utf8')), site = JSON.parse(fs.readFileSync('site.json', 'utf8'));
const TARIFA = 1.0; // exemplo editável pelo visitante; não é tarifa oficial
const pub = cat.categorias.filter(c => c.status === 'publicado' && c.config?.perfil && METODOLOGIA[c.id]);
const urls = [];
const CURTO = { 'ar-condicionado': 'Ar-condicionado', geladeiras: 'Geladeiras', lavadoras: 'Lavadoras', televisores: 'TVs', 'micro-ondas': 'Micro-ondas' };
const ORDEM_CATS = ['televisores', 'geladeiras', 'lavadoras', 'ar-condicionado', 'micro-ondas'];
pub.sort((a, b) => ORDEM_CATS.indexOf(a.id) - ORDEM_CATS.indexOf(b.id));
// Fonte única das categorias navegáveis (home, rodapé). Lava e seca é recorte de lavadoras: tem página própria, mas não soma modelos.
// QL_DEMO_N só existe em capturas locais (vazio no build oficial).
const DEMO_N = (() => { try { return JSON.parse(process.env.QL_DEMO_N || '{}'); } catch { return {}; } })();
const NOMES_DEMO = { geladeiras: 'Geladeiras', lavadoras: 'Lavadoras', 'ar-condicionado': 'Ar-condicionado', 'micro-ondas': 'Micro-ondas', televisores: 'Smart TVs' };
const NOME_CURTO = { televisores: 'Smart TVs', geladeiras: 'Geladeiras', lavadoras: 'Lavadoras', 'ar-condicionado': 'Ar-condicionado', 'micro-ondas': 'Micro-ondas' };
const CATS_NAV = [...pub.map(c => ({ id: c.id, nome: NOME_CURTO[c.id] || c.nome })), ...Object.keys(DEMO_N).filter(id => NOMES_DEMO[id] && !pub.some(c => c.id === id)).map(id => ({ id, nome: NOMES_DEMO[id] }))]
  .sort((a, b) => ORDEM_CATS.indexOf(a.id) - ORDEM_CATS.indexOf(b.id))
  .flatMap(c => c.id === 'lavadoras' ? [{ ...c, url: '/lavadoras/' }, { id: 'lava-e-seca', nome: 'Lava e seca', url: '/lava-e-seca/', recorte: true }] : [{ ...c, url: `/${c.id}/` }]);
const LOGO = '<svg width="32" height="32" viewBox="0 0 130 130" aria-hidden="true"><circle cx="65" cy="65" r="65" fill="#14243B"/><circle cx="62" cy="58.5" r="31.5" fill="none" stroke="#fff" stroke-width="11"/><path d="M72.5 80.5L90.5 99" fill="none" stroke="#fff" stroke-width="10.5" stroke-linecap="round"/><path d="M46.5 58L61 72L96 36" fill="none" stroke="#FFC83D" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Fotos de ambiente (Pexels, licença comercial; ver src/marketing/fotos.json). Ilustram a categoria, nunca um modelo.
const FOTOS = JSON.parse(fs.readFileSync('src/marketing/fotos.json', 'utf8')).fotos;
const FOTO_D = { televisores: 'tv', geladeiras: 'geladeira', lavadoras: 'lavadora', 'ar-condicionado': 'ar', 'micro-ondas': 'microondas', smartphones: 'celular', notebooks: 'notebook', 'fones-de-ouvido': 'fone', 'air-fryers': 'airfryer', cafeteiras: 'cafeteira', 'robos-aspiradores': 'robo' };
const FOTO_CAT = { televisores: 'sala-tv-moderna', geladeiras: 'cozinha-geladeira-inox', lavadoras: 'lavadora-frontal', 'ar-condicionado': 'ar-parede', 'micro-ondas': 'micro-ondas-bancada' };
const fotosOk = new Set();
fs.mkdirSync('site/assets/fotos', { recursive: true });
await Promise.all([...new Set([...Object.values(FOTO_CAT), 'sala-tv-clara', 'compra-celular', ...Object.keys(FOTOS).filter(k => k.startsWith('guia-'))])].map(async k => {
  const f = FOTOS[k], arq = `site/assets/fotos/${k}.jpg`;
  if (fs.existsSync(arq)) { fotosOk.add(k); return; }
  try { const r = await fetch(`https://images.pexels.com/photos/${f.pexels}/pexels-photo-${f.pexels}.jpeg?auto=compress&cs=tinysrgb&w=${k.startsWith('guia-') ? 760 : 1400}`, { signal: AbortSignal.timeout(15000) }); if (r.ok) { fs.writeFileSync(arq, Buffer.from(await r.arrayBuffer())); fotosOk.add(k); } } catch { }
}));
const fotoUrl = k => fotosOk.has(k) ? `/assets/fotos/${k}.jpg` : null;
const FAVICON = '/assets/marca/favicon.svg';
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const bread = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${site.url}/${path}` })) });
const migalhas = items => `<nav class="crumbs" aria-label="Você está em">${items.map(([n, h], i) => i < items.length - 1 ? `<a href="/${h}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`).join('<span aria-hidden="true">›</span>')}</nav>`;
const PESO = { alta: 'Muito importante', média: 'Importante', baixa: 'Pesa pouco' };
const critCard = k => `<div class="crit-i"><div class="crit-top"><span class="peso p-${k.peso === 'média' ? 'media' : k.peso}">${PESO[k.peso]}</span>${origemTag(k.origem)}</div><h3>${esc(k.nome)}</h3><p>${esc(k.porque)}</p></div>`;
const origemTag = o => `<span class="tag o-${o}" title="${esc(ORIGENS[o].texto)}">${esc(ORIGENS[o].rotulo)}</span>`;

function page({ path, title, desc, body, index = true, jsonld = [], extraHead = '', cls = '' }) {
  const canon = `${site.url}/${path}`;
  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${canon}">
${index ? '' : '<meta name="robots" content="noindex,follow">'}<link rel="icon" href="${FAVICON}" type="image/svg+xml"><link rel="icon" href="/assets/marca/favicon-32.png" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="/assets/marca/apple-touch-icon.png"><meta name="theme-color" content="#14243B"><meta name="lomadee" content="2324685"><link rel="preload" href="/assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/assets/site.css?v=${VERSAO}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${canon}"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="Qual Levar"><meta property="og:image" content="${site.url}/assets/marca/og-padrao.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('')}${extraHead}</head><body class="${cls}">
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header class="top"><div class="wrap top-in">
<a class="logo" href="/" aria-label="Qual Levar, início">${LOGO}<span>Qual Levar</span></a>
<nav class="nav" aria-label="Principal">
<details class="menu"><summary>Categorias</summary><div class="menu-p">${pub.map(c => `<a href="/${c.id}/">${ilustra(c.id, 'ilu xs')}<span><b>${esc(c.nome)}</b><small>${esc(METODOLOGIA[c.id].pergunta)}</small></span></a>`).join('')}</div></details>
<a href="/comparativos/">Comparativos</a><a href="/guias/">Guias</a><a href="/como-funciona/">Como avaliamos</a></nav>
<a class="fav-h" href="/favoritos/" aria-label="Favoritos" title="Favoritos">♡<span data-fav-n hidden></span></a><a class="search-m" href="/buscar/" aria-label="Buscar">${ico('lupa')}</a><form class="search" role="search" action="/buscar/" method="get">${ico('lupa')}<input name="q" type="search" placeholder="Buscar produto, marca ou modelo" aria-label="Buscar" autocomplete="off" data-sugg><div class="sugg" role="listbox"></div></form>
</div></header>
<main id="conteudo">${body}</main>
<div class="tray" id="tray" hidden><span id="trayTxt"></span><a class="btn sm" id="trayGo" href="/comparar/">Comparar agora</a><button class="lnk" id="trayClear" type="button">Limpar</button></div>
<footer class="foot"><div class="wrap">
<div class="foot-top"><a class="logo" href="/">${LOGO}<span>Qual Levar</span></a><p class="foot-slogan">Na dúvida, compare.</p><a class="foot-ig" href="https://www.instagram.com/qualevar/" rel="me noopener" target="_blank">Instagram @qualevar</a></div>
<div class="foot-g">${[['Categorias', CATS_NAV.map(c => [c.url, c.nome])], ['Decida melhor', [['/guias/', 'Guias de compra'], ['/comparativos/', 'Comparativos'], ['/comparar/', 'Comparar modelos'], ['/buscar/', 'Buscar'], ['/favoritos/', 'Favoritos']]], ['O Qual Levar', [['/sobre/', 'Sobre'], ['/como-funciona/', 'Como avaliamos'], ['/como-funciona/#metodologia', 'Metodologia'], ['/transparencia/', 'Links de afiliados'], ['/contato/', 'Contato']]], ['Legal', [['/privacidade/', 'Política de privacidade'], ['/termos/', 'Termos de uso']]]].map(([t, ls]) => `<details class="foot-d" open><summary>${t}</summary><div>${ls.map(([u, n]) => `<a href="${u}">${esc(n)}</a>`).join('')}</div></details>`).join('')}</div>
<p class="foot-tr"><b>Transparência:</b> alguns links são de afiliados e podemos receber comissão, sem custo extra para você. A comissão não muda a ordem das recomendações, definida só por critérios técnicos e pelo seu uso; um teste automático bloqueia qualquer publicação em que isso aconteça. Não testamos produtos fisicamente: usamos dados oficiais e fichas técnicas das fontes indicadas em cada página.</p>
<p class="foot-c">© 2026 Qual Levar</p>
</div></footer>
<script>if(matchMedia('(max-width:760px)').matches)document.querySelectorAll('.foot-d').forEach(d=>d.open=false)</script>
<script type="module" src="/assets/qs.js?v=${VERSAO}"></script><script type="module" src="/assets/analytics.js"></script>
</body></html>`;
  fs.mkdirSync(`site/${path}`, { recursive: true });
  fs.writeFileSync(`site/${path}index.html`, html);
  if (index) urls.push(canon);
}

const ir = (loja, p, c, url) => `/ir?l=${encodeURIComponent(loja)}&p=${encodeURIComponent(p.id)}&c=${encodeURIComponent(c)}&u=${encodeURIComponent(url)}`;
const brl = v => 'R$ ' + fmt(v, 2);
const dataHora = iso => { const d = new Date(iso.replace('Z', ':00Z')); return d.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); };
const lojaLinks = (p, pf, cid) => {
  const q = termoBusca(p, pf);
  // Links para a página exata do modelo em cada loja (quando conhecidos) vêm antes das buscas.
  const exatos = p.links ? Object.entries(p.links).filter(([, u]) => /^https:\/\//.test(u)) : [];
  const exatoHtml = exatos.length ? `<div class="stores">${exatos.map(([loja, u]) => `<a class="store ex" rel="sponsored nofollow noopener" target="_blank" data-loja="${esc(loja)}" data-prod="${esc(p.id)}" href="${esc(ir(loja, p, cid, u))}"><span>Ver este modelo na ${esc(loja)}</span>${ico('seta')}</a>`).join('')}</div>` : '';
  const busca = `<div class="stores">${Object.values(LOJAS).map(l => `<a class="store" rel="sponsored nofollow noopener" target="_blank" data-loja="${esc(l.nome)}" data-prod="${esc(p.id)}" href="${esc(ir(l.nome, p, cid, l.url(q)))}"><span>Buscar ${l.prep || 'na'} ${esc(l.nome)}</span>${ico('seta')}</a>`).join('')}</div>
<p class="fine">Abre a <b>busca da loja</b> por “${esc(q)}”, não a página exata do produto: confira marca, tamanho e modelo no anúncio. Podemos receber comissão, sem custo extra para você. Como associado da Amazon, o Qual Levar ganha com compras qualificadas.</p>`;
  if (!p.ofertas?.length) return exatoHtml + (exatoHtml ? '<details class="mais-lojas"><summary>Buscar em outras lojas</summary>' + busca + '</details>' : busca) + '<p class="fine">Preços e disponibilidade aparecem aqui quando uma loja parceira informar este modelo.</p>';
  return `<ul class="ofertas">${p.ofertas.map((o, i) => `<li${i === 0 ? ' class="melhor"' : ''}><div><b>${esc(o.loja)}</b>${i === 0 && p.ofertas.length > 1 ? '<span class="tag o-oficial">menor preço</span>' : ''}<small>${o.frete === 0 ? 'frete grátis informado · ' : ''}informado em ${esc(dataHora(o.coletado_em))}</small></div><div class="of-p">${o.preco_antigo ? `<s>${brl(o.preco_antigo)}</s>` : ''}<b>${brl(o.preco)}</b></div><a class="btn sm" rel="sponsored nofollow noopener" target="_blank" data-loja="${esc(o.loja)}" data-prod="${esc(p.id)}" href="${esc(ir(o.loja, p, cid, o.url))}">Ir à loja</a></li>`).join('')}</ul>
  <p class="fine">Preços e disponibilidade informados pelas lojas parceiras no horário indicado; podem mudar. Confirme na loja antes de comprar. Links de afiliado: podemos receber comissão, sem custo extra, e isso não muda a ordem das recomendações.</p>
  <details class="mais-lojas"><summary>Buscar em outras lojas</summary>${busca}</details>`;
};

const sparkline = h => { const v = h.map(x => x[1]), mn = Math.min(...v), mx = Math.max(...v), W = 280, H = 70; const pts = v.map((y, i) => `${(i / Math.max(1, v.length - 1) * W).toFixed(1)},${(H - 6 - (mx === mn ? 0.5 : (y - mn) / (mx - mn)) * (H - 12)).toFixed(1)}`).join(' '); return `<svg viewBox="0 0 ${W} ${H}" class="spark" role="img" aria-label="Menor preço entre ${brl(mn)} e ${brl(mx)}"><polyline points="${pts}" fill="none" stroke="#2D5BFF" stroke-width="2.5"/></svg><p class="spark-l"><span>mín. ${brl(mn)}</span><span>máx. ${brl(mx)}</span></p>`; };
// ---------------- Dados por categoria ----------------
const ordenarPor = (ps, r) => [...ps].filter(p => p[r.campo] != null && p[r.campo] !== '').sort((a, b) => {
  for (const [c, o] of [[r.campo, r.ordem], ...(r.desempate || [])]) {
    const x = a[c], y = b[c], xn = x == null || x === '', yn = y == null || y === '';
    if (xn !== yn) return xn ? 1 : -1;
    if (!xn && x !== y) return o === 'asc' ? x - y : y - x;
  }
  return a.nome.localeCompare(b.nome);
});
// Título para a busca (14/12/2026): marca e capacidade primeiro, nos termos que as pessoas digitam ("24.000 BTUs").
const tituloBusca = p => { const s = p.titulo || p.nome || ''; return p.categoria === 'ar-condicionado' ? s.replace(/ BTU\/h/, ' BTUs').replace(/^Ar-condicionado Split (Inverter )?(\S+) /, (m, inv, marca) => `Ar-condicionado ${marca} ${inv || ''}`) : s; };
const porCat = new Map();
for (const c of pub) {
  const m = METODOLOGIA[c.id], atr = Object.fromEntries(c.config.atributos.map(a => [a.id, a]));
  const ps = cat.produtos.filter(p => p.categoria === c.id), rec = ps.filter(p => p.recomendavel);
  const grupos = new Map();
  for (const p of rec) { if (!grupos.has(p.grupo)) grupos.set(p.grupo, { id: p.grupo, rotulo: p.grupo_rotulo, itens: [] }); grupos.get(p.grupo).itens.push(p); }
  for (const g of grupos.values()) { g.rank = {}; for (const r of m.rankings) g.rank[r.id] = ordenarPor(g.itens, r); g.itens = g.rank[m.rankings[0].id].concat(g.itens.filter(p => !g.rank[m.rankings[0].id].includes(p))); }
  const gl = [...grupos.values()].filter(g => g.itens.length >= 3).sort((a, b) => b.itens.length - a.itens.length);
  // Ordem natural para navegação (por tamanho), não por quantidade.
  const glNav = [...gl].sort((a, b) => a.rotulo.localeCompare(b.rotulo, 'pt-BR', { numeric: true }));
  const rankings = m.rankings.map(r => ({ ...r, grupos: gl.map(g => ({ g, itens: g.rank[r.id] })).filter(x => x.itens.length >= 3).sort((a, b) => a.g.rotulo.localeCompare(b.g.rotulo, 'pt-BR', { numeric: true })), fora: rec.filter(p => p[r.campo] == null || p[r.campo] === '').length }));
  for (const g of grupos.values()) for (const p of g.itens) p.pt = p.adq_motivos?.length || p.adq_alertas?.length ? { f: p.adq_motivos.slice(0, 2), a: (p.adq_alertas || []).slice(0, 1) } : pontos(p, g.itens, c.config);
  const ord = (ps, crit) => [...ps].sort((a, b) => { for (const [k, o] of crit) { const x = a[k], y = b[k], xn = x == null || x === '', yn = y == null || y === ''; if (xn !== yn) return xn ? 1 : -1; if (!xn && x !== y) return o === 'asc' ? x - y : y - x; } return 0; });
  const selecoes = (SELECOES[c.id] || []).map(x => ({ ...x, itens: ord(rec.filter(x.filtro), x.ordem) })).filter(x => x.itens.length >= 3);
  porCat.set(c.id, { c, m, atr, ps, rec, grupos: gl, glNav, todos: grupos, rankings, selecoes });
}
const valorRank = (p, r, atr) => r.campo === 'adequacao' ? '' : r.campo === 'recursos' ? (p.recursos_txt || '') : valorTxt(atr[r.campo] || { tipo: 'numero' }, p[r.campo]);
const nomeCampo = (r, atr) => r.campo === 'adequacao' ? 'Por que está aqui' : r.campo === 'recursos' ? 'Destaques da ficha' : (atr[r.campo]?.label || r.campo);

// ---------------- Fichas de fabricantes, comparativos e blocos ----------------
const FAB = Object.fromEntries(pub.map(c => [c.id, fs.existsSync(`data/fabricantes/${c.id}.json`) ? JSON.parse(fs.readFileSync(`data/fabricantes/${c.id}.json`, 'utf8')) : null]).filter(x => x[1]));
const COMPS = comparativos(id => porCat.get(id));
const compCard = x => `<a class="cp" href="/comparativos/${x.id}/"><span class="cp-vs">${x.etiqueta ? esc(x.etiqueta) : `${esc(x.colunas[0])} <i>ou</i> ${esc(x.colunas[1])}`}</span><b>${esc(x.titulo)}</b></a>`;
const carBloco = k => `<section class="carb" id="${k.id}"><h2>${esc(k.nome)}</h2>${k.opcoes ? `<div class="escala">${k.opcoes.map(([n, v, d]) => `<div><b>${esc(n)}</b><span class="dots">${'●'.repeat(v)}<i>${'●'.repeat(4 - v)}</i></span><small>${esc(d)}</small></div>`).join('')}</div><p class="fine">Escala relativa de qualidade de imagem típica, não de modelos específicos.</p>` : ''}
  <div class="carb-g"><div><h3>O que é</h3><p>${esc(k.oque)}</p></div><div><h3>Na prática</h3><p>${esc(k.pratica)}</p></div></div>
  <div class="carb-g"><div class="pros"><h3>${ico('check')} Vantagens</h3><ul>${k.vantagens.map(v => `<li>${esc(v)}</li>`).join('')}</ul></div><div class="cons"><h3>${ico('alerta')} Limitações</h3><ul>${k.limitacoes.map(v => `<li>${esc(v)}</li>`).join('')}</ul></div></div>
  <div class="carb-g"><div><h3>Para quem importa</h3><p>${esc(k.paraQuem)}</p></div><div class="vale"><h3>Quando vale pagar mais</h3><p>${esc(k.vale)}</p></div></div></section>`;

// ---------------- Jornada de decisão: entrada da categoria, marcas, explicações ----------------
const kUrl = (cid, ks) => `/${cid}/modelos/?` + ks.map(k => 'k=' + encodeURIComponent(k)).join('&');
const GUIA_ACOES = {
  'oled-qled-mini-led-ou-led': [{ t: 'Ver TVs OLED ou Mini LED', href: kUrl('televisores', ['contraste.i']) }, { t: 'Ver TVs com pontos quânticos', href: kUrl('televisores', ['cor.i']), sec: 1 }, { t: 'Montar minha pesquisa', href: '/televisores/escolher/', sec: 1 }],
  'tv-120-hz-vale-a-pena': [{ t: 'Ver TVs com 120 Hz nativos', href: kUrl('televisores', ['hz.i']) }, { t: 'Ver TVs prontas para PS5 e Xbox', href: kUrl('televisores', ['hz.i', 'hdmi21.i', 'vrr.d']), sec: 1 }, { t: 'Montar minha pesquisa', href: '/televisores/escolher/', sec: 1 }],
  'tamanho-ideal-da-tv': [{ t: 'Calcular o tamanho e ver modelos', href: '/televisores/escolher/' }],
  '4k-full-hd-ou-8k': [{ t: 'Ver TVs 4K', href: kUrl('televisores', ['k4.i']) }, { t: 'Montar minha pesquisa', href: '/televisores/escolher/', sec: 1 }],
  'tamanho-de-geladeira': [{ t: 'Calcular a capacidade e ver modelos', href: '/geladeiras/escolher/' }],
  'geladeira-inverter-ou-convencional': [{ t: 'Montar minha pesquisa', href: '/geladeiras/escolher/' }, { t: 'Ver geladeiras classe A', href: kUrl('geladeiras', ['classeA.i']), sec: 1 }],
  'capacidade-de-lavadora': [{ t: 'Calcular a capacidade e ver modelos', href: '/lavadoras/escolher/' }],
  'abertura-superior-frontal-ou-lava-e-seca': [{ t: 'Ver lava e seca', href: kUrl('lavadoras', ['tipo.lavaseca.i']) }, { t: 'Ver abertura frontal', href: kUrl('lavadoras', ['tipo.frontal.i']), sec: 1 }, { t: 'Montar minha pesquisa', href: '/lavadoras/escolher/', sec: 1 }],
  'tamanho-de-micro-ondas': [{ t: 'Escolher pelo que vou aquecer', href: '/micro-ondas/escolher/' }],
  'ar-condicionado-inverter': [{ t: 'Calcular a capacidade e ver modelos', href: '/ar-condicionado/escolher/' }, { t: 'Ver modelos classe A', href: kUrl('ar-condicionado', ['classeA.i']), sec: 1 }],
};
const FAIXAS_TV = [['entrada', 'Entrada', 'LED, em geral 60 Hz. Atende TV aberta e uso simples.'], ['intermediaria', 'Intermediária', 'Pontos quânticos (QLED, QNED, NanoCell) e, às vezes, 120 Hz.'], ['topo', 'Topo de linha', 'Mini LED, OLED ou 8K. Para quem aproveita contraste e brilho.']];
const brandSlug = m => slugify(m);
const svgCam = p => `<svg class="cam-i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const icoCam = { ajuda: svgCam('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17h.01"/>'), explorar: svgCam('<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><circle cx="17" cy="17" r="3"/><path d="M19.2 19.2l1.8 1.8"/>'), marcas: svgCam('<path d="M4 12V5a1 1 0 0 1 1-1h7l8 8-8 8z"/><circle cx="8.5" cy="8.5" r="1.5"/>') };
function entrada(c, rec) {
  const J = JORNADAS[c.id], q0 = J.perguntas[0], ms = marcasDe(rec, 10);
  const faixas = c.id === 'televisores' ? FAIXAS_TV.map(([k, n, d]) => [n, d, rec.filter(p => p.linha === k).length, `/${c.id}/modelos/?linha=${k}`]) : null;
  return `<section class="sec ent"><div class="wrap">
    <div class="sec-h"><h2>Encontre o produto certo do seu jeito</h2></div>
    <div class="cam-g"><a class="cam" href="/${c.id}/escolher/">${icoCam.ajuda}<b>Me ajude a escolher</b><span>Conte como vai usar. Explicamos o que importa e mostramos poucas opções.</span><em>Começar ${ico('seta')}</em></a>
    <a class="cam" href="/${c.id}/modelos/">${icoCam.explorar}<b>Explorar produtos</b><span>Todos os ${fmt(rec.length)} modelos, com filtros por marca e característica.</span><em>Explorar ${ico('seta')}</em></a>
    <a class="cam" href="/${c.id}/marcas/">${icoCam.marcas}<b>Conhecer marcas e linhas</b><span>O que cada fabricante oferece, da linha de entrada ao topo.</span><em>Ver marcas ${ico('seta')}</em></a></div>
    <h3 class="ent-h">${esc(q0.titulo)}</h3>
    <div class="sit-g">${q0.opcoes.filter(o => o.v !== 'ns').map(o => `<a class="sit" href="/${c.id}/escolher/?${q0.id}=${o.v}"><b>${esc(o.t)}</b>${o.d ? `<span>${esc(o.d)}</span>` : ''}</a>`).join('')}</div>
    <div class="ent-2"><div><h3 class="ent-h">Marcas no catálogo</h3><div class="mk-g">${ms.map(m => `<a class="mk" href="/${c.id}/modelos/?marca=${encodeURIComponent(m.marca)}"><b>${esc(m.marca)}</b><small>${fmt(m.n)}</small></a>`).join('')}<a class="mk mais" href="/${c.id}/marcas/">Todas as marcas ${ico('seta')}</a></div></div>
    <div><h3 class="ent-h">Orçamento</h3><div class="orc"><p><b>Ainda sem preços verificados.</b> Não mostramos preço sem confirmação de uma loja parceira. Você pode informar seu orçamento no assistente: ele fica guardado e passa a filtrar quando os preços chegarem.</p>
    ${faixas ? `<ul class="fx">${faixas.map(([n, d, k, h]) => `<li><a href="${h}"><b>${n}</b><span>${d}</span><small>${fmt(k)} modelos</small></a></li>`).join('')}</ul><p class="fine">Nível de recursos pela tecnologia da tela, classificação do Qual Levar. Costuma acompanhar o preço, mas não é preço.</p>` : '<p class="fine">Lembre-se de somar a instalação, cobrada à parte.</p>'}</div></div></div>
  </div></section>`;
}
// Lava e seca: página de entrada própria (dados das lavadoras do Inmetro, filtrados pelo tipo).
function paginaLavaSeca(c, rec) {
  const ls = rec.filter(p => p.tipo === 'Lava e seca');
  if (ls.length < 3) return;
  const kgs = ls.map(p => p.capacidade_kg).filter(Boolean), ak = ls.map(p => p.agua_kg).filter(x => x != null);
  const mm = {}; ls.forEach(p => { mm[p.marca] = (mm[p.marca] || 0) + 1; });
  const marcasLS = Object.entries(mm).sort((a, b) => b[1] - a[1]);
  const top = [...ls].sort((a, b) => (b.adequacao ?? 0) - (a.adequacao ?? 0)).slice(0, 6);
  const faixa = (v, u, d = 0) => v.length ? `${fmt(Math.min(...v), d)} a ${fmt(Math.max(...v), d)}${u}` : '—';
  const path = 'lava-e-seca/';
  page({ path, title: 'Lava e seca: qual comprar? Entenda, compare e escolha | Qual Levar',
    desc: `Quando a lava e seca vale a pena, o que o registro do Inmetro mostra e o que conferir na ficha. ${ls.length} modelos de ${marcasLS.length} marcas, com filtros por capacidade e marca.`,
    jsonld: [bread([['Início', ''], ['Lava e seca', path]])],
    body: `<section class="sec"><div class="wrap art">${migalhas([['Início', ''], ['Lava e seca', path]])}
      <h1>Lava e seca: qual comprar?</h1>
      <p class="lead">A lava e seca resolve a falta de varal ou de área de serviço. Em troca, custa mais que uma lavadora, demora mais e gasta bem mais energia quando seca. Veja se ela faz sentido para você e compare os ${fmt(ls.length)} modelos do catálogo.</p>
      <p><a class="btn lg" href="/lavadoras/escolher/?secar=nao">Me ajude a escolher</a> <a class="btn ghost" href="${kUrl('lavadoras', ['tipo.lavaseca.i'])}">Ver todos os modelos lava e seca</a></p>
      <h2>Vale a pena para você?</h2>
      <ul><li><b>Faz sentido</b> para quem não tem onde estender a roupa, mora em lugar úmido ou precisa de roupa seca no mesmo dia.</li>
      <li><b>Costuma não compensar</b> para quem tem varal: a função de secar encarece a máquina e a conta de luz. Uma lavadora com boa centrifugação deixa a roupa mais seca no varal.</li>
      <li><b>Alternativa:</b> lavadora e secadora separadas permitem lavar e secar ao mesmo tempo, mas ocupam mais espaço.</li></ul>
      <h2>O que os dados oficiais mostram</h2>
      <table class="specs"><tbody><tr><th>Modelos registrados no Inmetro</th><td>${fmt(ls.length)}</td></tr><tr><th>Capacidade de lavagem</th><td>${faixa(kgs, ' kg')}</td></tr><tr><th>Água por kg de roupa</th><td>${faixa(ak, ' L', 1)}</td></tr><tr><th>Classe A de eficiência</th><td>${ls.filter(p => p.classe === 'A').length} de ${ls.length}</td></tr><tr><th>Marcas</th><td>${marcasLS.map(([m, n]) => `<a href="${kUrl('lavadoras', ['tipo.lavaseca.i', 'marca.' + m + '.i'])}">${esc(m)}</a> (${n})`).join(', ')}</td></tr></tbody></table>
      <div class="callout">${ico('info')}<p><b>O que o registro não informa:</b> a capacidade e o consumo de energia da <b>secagem</b>. O ensaio do Inmetro usado aqui mede a lavagem. A secagem costuma aceitar menos roupa que a lavagem: confira os dois números na ficha do fabricante antes de comprar.</p></div>
      <h2>Modelos mais alinhados ao uso geral</h2><p class="fine">Ordem pela adequação ao uso geral, com dados do Inmetro. Não é nota de qualidade e não depende de comissão. Para o seu caso, use o <a href="/lavadoras/escolher/?secar=nao">assistente</a>.</p></div>
      <div class="wrap"><div class="grid-p">${top.map((p, i) => cartao(p, { id: c.id }, { pos: i + 1 })).join('')}</div>
      <p class="fine" style="margin-top:14px">Veja também: <a href="/guias/abertura-superior-frontal-ou-lava-e-seca/">abertura superior, frontal ou lava e seca?</a> · <a href="/lavadoras/marcas/">marcas de lavadoras</a> · <a href="/lavadoras/entenda/">entenda cada característica</a></p></div></section>` });
}

function paginasJornada(c, rec) {
  const base = `${c.id}/`, J = JORNADAS[c.id], E = EXPLICA[c.id];
  page({ path: `${base}escolher/`, title: `${(METODOLOGIA[c.id]?.pergunta || `Qual ${c.nome_singular || c.nome} comprar?`).replace(/\?$/, '')}? Me ajude a escolher | Qual Levar`, desc: `Responda perguntas simples, entenda o que importa para o seu uso e encontre ${c.nome.toLowerCase()} com os filtros certos já aplicados.`,
    jsonld: [bread([['Início', ''], [c.nome, base], ['Me ajude a escolher', `${base}escolher/`]])],
    body: `<section class="sec jz"><div class="wrap">${migalhas([['Início', ''], [c.nome, base], ['Me ajude a escolher', `${base}escolher/`]])}
      <div class="jz-h"><h1>Me ajude a escolher</h1><p class="lead">Você não precisa entender de tudo para comprar bem. Conte como vai usar; explicamos o que importa e transformamos isso em filtros que você pode ajustar.</p></div>
      <ol class="jz-p"><li class="on">Entenda</li><li>Aprenda</li><li>Personalize</li><li>Compare</li><li>Compre</li></ol>
      <div class="jw" data-jornada="${c.id}"><noscript><p>Esta etapa precisa de JavaScript. Veja os <a href="/${c.id}/modelos/">modelos com filtros</a> e as <a href="/${c.id}/entenda/">explicações</a>.</p></noscript></div></div></section>` });
  page({ path: `${base}entenda/`, title: `${c.nome}: entenda cada característica antes de comprar | Qual Levar`, desc: `O que significa, como funciona, quando vale pagar mais e como conferir na ficha: ${Object.values(E).map(e => e.t.toLowerCase()).slice(0, 4).join(', ')}.`,
    jsonld: [bread([['Início', ''], [c.nome, base], ['Entenda', `${base}entenda/`]])],
    body: `<section class="sec"><div class="wrap art">${migalhas([['Início', ''], [c.nome, base], ['Entenda', `${base}entenda/`]])}<h1>Entenda antes de comprar</h1>
      <p class="lead">Cada característica em três níveis: o resumo prático, a tecnologia e o aprofundamento com limitações e fontes. No fim de cada uma, transforme a explicação em pesquisa.</p>
      <nav class="ix">${Object.entries(E).map(([k, e]) => `<a href="#${k}">${esc(e.t)}</a>`).join('')}</nav>
      ${Object.entries(E).map(([k, e]) => { const cr = Object.entries(CRITERIOS[c.id]).find(([id, d]) => d.exp === k && !d.semDado && d.nome.length === 0 && id !== 'marca'); return `<article class="jx" id="${k}"><h2>${esc(e.t)}</h2><p>${esc(e.n1)}</p><details open><summary>Entenda a tecnologia</summary><div class="jx-b">${e.n2}</div></details><details><summary>Aprofundamento, limitações e fontes</summary><div class="jx-b">${e.n3}</div></details>
        <p class="jx-a">${cr ? `<a class="btn sm" href="${kUrl(c.id, [cr[0] + '.i'])}">Ver produtos com ${esc(cr[1].nome().toLowerCase())}</a> ` : ''}<a class="btn ghost sm" href="/${c.id}/escolher/">Aplicar à minha pesquisa</a></p></article>`; }).join('')}</div></section>` });
  // Marcas: o que cada fabricante tem no catálogo (sem nota de marca)
  const ms = marcasDe(rec, 99).filter(m => m.n >= 3);
  const LTV = c.id === 'televisores' ? linhasTV(rec) : [], FTV = c.id === 'televisores' ? familiasTV(rec) : [], LCAT = linhasCategoria(c.id, rec);
  const info = m => { const ps = rec.filter(p => p.marca === m.marca);
    if (c.id === 'televisores') { const tams = ps.map(p => p.polegadas).filter(Boolean), tec = {}; ps.forEach(p => { const t = p.tela || p.tecnologia; if (t) tec[t] = (tec[t] || 0) + 1; });
      const series = {}; ps.forEach(p => { if (p.fab?.serie) (series[p.fab.serie] ||= []).push(p); });
      return { ps, linhas: [['Tamanhos', tams.length ? `${Math.min(...tams)}" a ${Math.max(...tams)}"` : '—'], ['Tecnologias', Object.entries(tec).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} (${n})`).join(', ') || '—'], ['120 Hz nativos', `${ps.filter(p => p.taxa_nativa_hz >= 100).length} modelos confirmados`], ['Nível de recursos', FAIXAS_TV.map(([k, n]) => `${n}: ${ps.filter(p => p.linha === k).length}`).join(' · ')], ['Ficha oficial coletada', `${ps.filter(p => p.fab).length} de ${ps.length}`]],
        series: Object.entries(series).map(([s, l]) => ({ s, tec: l[0].tecnologia_fab || '', hz: l[0].taxa_nativa_hz, tams: [...new Set(l.map(p => p.polegadas))].sort((a, b) => a - b), linha: l[0].linha })).sort((a, b) => ({ entrada: 0, intermediaria: 1, topo: 2 }[a.linha] ?? 1) - ({ entrada: 0, intermediaria: 1, topo: 2 }[b.linha] ?? 1)) }; }
    if (c.id !== 'ar-condicionado') return { ps, linhas: infoMarcaCasa(c.id, ps), series: [] };
    const btus = ps.map(p => p.btu), idrs = ps.map(p => p.idrs).filter(Boolean);
    return { ps, linhas: [['Capacidades', `${fmt(Math.min(...btus))} a ${fmt(Math.max(...btus))} BTU/h`], ['Quente e frio', `${ps.filter(p => p.funcao === 'Quente/Frio').length} de ${ps.length} modelos`], ['Classe A (Inmetro)', `${ps.filter(p => p.classe === 'A').length} de ${ps.length} modelos`], ['Melhor IDRS', idrs.length ? fmt(Math.max(...idrs), 2) : '—'], ['127 V', ps.some(p => String(p.tensao) === '127') ? `${ps.filter(p => String(p.tensao) === '127').length} modelos` : 'Não há']], series: [] }; };
  page({ path: `${base}marcas/`, title: `Marcas de ${c.nome.toLowerCase()}: linhas, tecnologias e modelos | Qual Levar`, desc: `Conheça o que ${ms.slice(0, 5).map(m => m.marca).join(', ')} e outras marcas oferecem em ${c.nome.toLowerCase()}: linhas, tecnologias e quantos modelos há no catálogo.`,
    jsonld: [bread([['Início', ''], [c.nome, base], ['Marcas', `${base}marcas/`]])],
    body: `<section class="sec"><div class="wrap">${migalhas([['Início', ''], [c.nome, base], ['Marcas', `${base}marcas/`]])}<h1>Marcas de ${esc(c.nome.toLowerCase())}</h1>
      <p class="lead">Marca é o fabricante, linha é a família de produtos e modelo é o código exato. Aqui você vê o que cada marca tem no catálogo, sem nota de marca: comparamos modelos, não logotipos.</p>
      <form class="mf" data-marcas-form action="/${c.id}/modelos/" method="get"><div class="mf-h"><b>Escolha as marcas</b><span>Marque <i>Incluir</i> para ver só elas ou <i>Excluir</i> para tirá-las da pesquisa.</span></div>
      <div class="scroll"><table class="cmp mt"><thead><tr><th>Marca</th><th>Modelos</th>${info(ms[0]).linhas.map(([k]) => `<th>${esc(k)}</th>`).join('')}<th>Na pesquisa</th></tr></thead><tbody>
      ${ms.map(m => { const x = info(m); return `<tr><th><a href="#${brandSlug(m.marca)}">${esc(m.marca)}</a></th><td>${fmt(m.n)}</td>${x.linhas.map(([, v]) => `<td>${esc(v)}</td>`).join('')}<td><select name="m_${esc(m.marca)}" data-marca="${esc(m.marca)}" aria-label="${esc(m.marca)} na pesquisa"><option value="">—</option><option value="i">Incluir</option><option value="x">Excluir</option></select></td></tr>`; }).join('')}
      </tbody></table></div><p><button class="btn" type="submit">Ver modelos dessas marcas</button> <a class="lnk" href="/${c.id}/modelos/">Continuar sem preferência</a></p></form>
      ${ms.filter((m, i) => i < 12 || LCAT.some(y => y.marca === m.marca)).map(m => { const x = info(m); return `<section class="mb" id="${brandSlug(m.marca)}"><div class="mb-h"><h2>${esc(m.marca)}</h2><a class="btn sm" href="/${c.id}/modelos/?marca=${encodeURIComponent(m.marca)}">Ver os ${fmt(m.n)} modelos</a></div>
        <dl class="mb-d">${x.linhas.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        ${FTV.some(f => f.marca === m.marca) ? `<h3>Famílias da ${esc(m.marca)}</h3><div class="fam-g">${FTV.filter(f => f.marca === m.marca).map(f => `<a class="fam" href="${kUrl(c.id, ['marca.' + m.marca + '.i', 'familia.' + f.fam + '.i'])}"><span class="fam-n">${esc(f.nivel)}</span><b>${esc(f.nome)}</b>${f.nome !== f.nome_tec ? `<small>${esc(f.nome_tec)}</small>` : ''}<span>${esc(f.tec)}</span><span><b>Para:</b> ${esc(f.para)}</span><em>${f.n} modelos${f.hz120 ? ` · ${f.hz120} com 120 Hz` : ''} ${ico('seta')}</em></a>`).join('')}</div><p class="fine">Famílias pelos nomes de mercado do fabricante e pela tecnologia da tela. O nível indica posicionamento tecnológico, não preço nem qualidade medida.</p>` : ''}
        ${LCAT.some(y => y.marca === m.marca) ? `<h3>Linhas da ${esc(m.marca)}</h3><div class="lin-l">${LCAT.filter(y => y.marca === m.marca).map(y => `<details class="lin"><summary><b>${esc(y.linha)}</b><span>${y.n} modelos · ${y.caps.map(b => fmt(b / 1000)).join(', ')} mil BTU/h</span><small>${y.qf ? `${y.qf} quente e frio` : 'só frio'} · classe A: ${y.classeA} de ${y.n}</small></summary>
  <div class="lin-b"><p><b>Eficiência medida (IDRS do Inmetro):</b> ${y.idrs ? (y.idrs[0] === y.idrs[1] ? fmt(y.idrs[0], 2) : `${fmt(y.idrs[0], 2)} a ${fmt(y.idrs[1], 2)}`) : 'sem dado'}${y.eficiencia ? `, ${({ acima: 'acima da mediana', na: 'perto da mediana', abaixo: 'abaixo da mediana' })[y.eficiencia]} do catálogo nas mesmas capacidades` : ''}.</p>${y.equivalentes.length ? `<p><b>Linhas comparáveis de outras marcas</b> (mesma faixa de eficiência medida e capacidades em comum): ${esc(y.equivalentes.join(' · '))}.</p>` : '<p>Nenhuma linha de outra marca identificada com a mesma faixa de eficiência e capacidades em comum.</p>'}<p class="fine">Linha identificada pelo código do modelo. <a href="${esc(y.ev)}" rel="nofollow noopener" target="_blank">Fonte do nome da linha</a>.</p></div></details>`).join('')}</div><p class="fine">O nome da linha é posicionamento comercial do fabricante, não medida de qualidade. Comparamos as linhas pela eficiência medida pelo Inmetro (IDRS: quanto maior, menor o consumo no uso real). Modelos cujo código não conseguimos ligar a uma linha com fonte confirmada não aparecem aqui${(() => { const sem = x.ps.length - LCAT.filter(y => y.marca === m.marca).reduce((s, y) => s + y.n, 0); return sem > 0 ? ` (${sem} da ${esc(m.marca)})` : ''; })()}.</p>` : ''}${c.id === 'televisores' && LTV.some(y => y.marca === m.marca) ? `<h3>Linhas da ${esc(m.marca)}, da entrada ao topo</h3><div class="lad">${FAIXAS_TV.map(([k, n, dsc]) => { const ls = LTV.filter(y => y.marca === m.marca && y.nivel === k); return `<div class="lad-c lad-${k}"><div class="lad-h"><b>${n}</b><small>${dsc}</small></div>${ls.length ? ls.slice(0, 8).map(y => `<details class="lin"><summary><b>${esc(y.serie)}</b><span>${esc(y.tela)}${y.hz ? ` · ${y.hz} Hz` : ''}${y.hdmi21 ? ' · HDMI 2.1' : ''}</span><small>${y.tamanhos.map(t => t + '"').join(', ')}${y.preco ? ` · R$ ${fmt(y.preco[0])} a R$ ${fmt(y.preco[1])}` : ''}</small></summary>
  <div class="lin-b">${y.para.length ? `<p><b>Faz sentido para:</b> ${esc(y.para.join('; '))}.</p>` : ''}${y.ben.length ? `<p><b>Benefícios:</b> ${esc(y.ben.join('; '))}.</p>` : ''}${y.lim.length ? `<p><b>Limitações:</b> ${esc(y.lim.join('; '))}.</p>` : ''}${y.acima ? `<p><b>O que muda em relação à ${esc(y.acima.de)}:</b> ${esc(y.acima.ganhos.join(', '))}.</p>` : ''}${y.equivalentes.length ? `<p><b>Comparáveis de outras marcas:</b> ${esc(y.equivalentes.join(' · '))}.</p>` : ''}<p>${y.preco ? '' : '<small>Preço ainda não verificado.</small> '}<a href="${kUrl(c.id, ['serie.' + y.serie + '.i'])}">Ver os ${y.n} modelos desta linha</a></p></div></details>`).join('') : '<p class="lad-v">Sem linha com ficha oficial neste nível.</p>'}</div>`; }).join('')}</div><p class="fine">Linhas como aparecem nas fichas oficiais. O nível (entrada, intermediária, topo) é uma classificação do Qual Levar pela tecnologia declarada e não indica preço nem qualidade medida. "Comparáveis" são linhas de outras marcas no mesmo nível, com a mesma família de tela e a mesma classe de taxa nativa. Benefícios e limitações descrevem a tecnologia; o desempenho de cada modelo pode variar.</p>` : ''}${(() => { const pr = x.ps.map(p => p.preco_min).filter(Boolean); return pr.length >= 3 ? `<p><b>Preços verificados da marca:</b> de R$ ${fmt(Math.min(...pr), 2)} a R$ ${fmt(Math.max(...pr), 2)}</p>` : ''; })()}</section>`; }).join('')}
      <div class="callout">${ico('info')}<p>Não avaliamos durabilidade, confiabilidade nem assistência técnica das marcas: ainda não temos dados verificáveis para isso. Garantia e rede de assistência devem ser conferidas com o fabricante antes da compra.</p></div></div></section>` });
}

// ---------------- Páginas de categoria ----------------
for (const { c, m, atr, ps, rec, grupos, glNav, todos, rankings, selecoes } of porCat.values()) {
  const pf = c.config.perfil, base = `${c.id}/`;
  const guias = GUIAS.filter(g => g.cat === c.id);
  const cars = CARACTERISTICAS[c.id] || [];
  const comps = COMPS.filter(x => x.cat === c.id);
  const amostra = (selecoes[0]?.itens || grupos[0]?.itens || []).slice(0, 4);
  page({ path: base, title: `${m.pergunta} Assistente, comparativos e modelos | Qual Levar`, desc: `${m.promessa} Seleções por perfil, características explicadas e ${fmt(rec.length)} modelos comparáveis.`,
    jsonld: [bread([['Início', ''], [c.nome, base]])],
    body: `<section class="hero cat-hero"><div class="wrap hero-g">
      <div>${migalhas([['Início', ''], [c.nome, base]])}<h1>${esc(m.pergunta)}</h1><p class="lead">${esc(m.promessa)}</p>
      <div class="acts"><a class="btn lg" href="${JORNADAS[c.id] ? `/${c.id}/escolher/` : '#assistente'}">Me ajude a escolher</a><a class="btn ghost lg" href="/${c.id}/modelos/">Ver os ${fmt(rec.length)} modelos</a></div></div>
      <div class="hero-art">${FOTO_D[c.id] ? `<img class="hero-cat" src="/assets/categorias/fotos/${FOTO_D[c.id]}.webp" alt="" loading="eager" width="520" height="520">` : ilustra(c.id, 'ilu xl')}</div></div></section>
    ${JORNADAS[c.id] ? entrada(c, rec) : ''}
    ${selecoes.length ? `<section class="sec"><div class="wrap"><div class="sec-h row"><div><h2>Destaques por perfil</h2><p>Seleções feitas com características comprováveis. Escolha a que parece com você.</p></div></div>
      <div class="sel-g">${selecoes.map(x => `<a class="sel" href="/${c.id}/selecao/${x.id}/"><span class="sel-t">${esc(x.titulo)}</span><span class="sel-d">${esc(x.resumo)}</span><span class="sel-n">${x.itens.length} modelos ${ico('seta')}</span></a>`).join('')}</div>
      <div class="sec-h row" style="margin-top:34px"><h3>${esc(selecoes[0].titulo)}: os primeiros da lista</h3><a href="/${c.id}/selecao/${selecoes[0].id}/">Ver todos →</a></div>
      <div class="grid-p">${amostra.map((p, i) => cartao(p, { id: c.id }, { pos: i + 1 })).join('')}</div></div></section>` : ''}
    <section class="sec soft" id="assistente"><div class="wrap"><div class="assist" data-assistente="${esc(c.id)}"><noscript><p>O assistente precisa de JavaScript. Veja os <a href="/${c.id}/modelos/">modelos</a> e os <a href="#guias">guias</a>.</p></noscript></div></div></section>
    <section class="sec"><div class="wrap"><div class="sec-h row"><div><h2>Entenda o que você está comprando</h2><p>Toque numa característica para ver o que é, quando importa e quando vale pagar mais.</p></div><a href="/${c.id}/caracteristicas/">Todas as explicações →</a></div>
      <div class="car-g">${cars.map(k => `<a class="car" href="/${c.id}/caracteristicas/#${k.id}"><b>${esc(k.nome)}</b><span>${esc(k.resumo)}</span></a>`).join('')}</div></div></section>
    ${comps.length ? `<section class="sec soft"><div class="wrap"><div class="sec-h"><h2>Dúvidas comuns, lado a lado</h2></div><div class="cp-g">${comps.map(compCard).join('')}</div></div></section>` : ''}
    <section class="sec" id="classificacoes"><div class="wrap"><div class="sec-h"><h2>Classificações por critério</h2><p>Cada lista usa um único critério oficial, explicado.</p></div>
      <div class="rk-g">${rankings.filter(r => r.grupos.length).map(r => `<a class="rk" href="/${c.id}/ranking/${r.id}/"><span class="rk-t">${esc(r.titulo)}</span><span class="rk-d">${esc(r.resumo)}</span><span class="rk-f">${origemTag(atr[r.campo]?.origem || 'oficial')}</span></a>`).join('')}</div>

      <div class="pills" style="margin-top:18px">${glNav.map(g => `<a class="pill" href="/${c.id}/${g.id}/">${esc(g.rotulo)} <small>${g.itens.length}</small></a>`).join('')}</div>
      ${c.id === 'ar-condicionado' ? '<p style="margin-top:16px"><a href="/ar-condicionado/quantos-btus-preciso/">Tabela: quantos BTUs eu preciso?</a></p>' : ''}</div></section>
    <section class="sec soft" id="guias"><div class="wrap"><div class="sec-h"><h2>Guias rápidos</h2></div>
      <div class="gd-g">${[...guias, ...GUIAS.filter(g => !g.cat)].slice(0, 6).map(g => guiaCard(g)).join('')}</div></div></section>
    <section class="sec"><div class="wrap"><p class="fine">Fontes: ${esc(c.config.fontes[0].nome)}, coleta de ${esc(c.config.fontes[0].coletado_em)}${FAB[c.id] ? `; fichas técnicas oficiais de ${esc(FAB[c.id].fontes.map(f => f.marca).join(' e '))}, consultadas em ${esc(FAB[c.id].coletado_em)}` : ''}. ${fmt(rec.length)} modelos com dados completos e coerentes.</p></div></section>` });

  // Catálogo com filtros (navegador) e versão estática para quem não tem JavaScript.
  page({ path: `${base}modelos/`, title: `${c.nome}: todos os ${fmt(rec.length)} modelos com filtros | Qual Levar`, desc: `Filtre ${c.nome.toLowerCase()} por ${(FILTROS[c.id] || []).map(f => f.rotulo.toLowerCase()).join(', ')} e compare com dados oficiais.`,
    jsonld: [bread([['Início', ''], [c.nome, base], ['Modelos', `${base}modelos/`]])],
    body: `<section class="sec"><div class="wrap">${migalhas([['Início', ''], [c.nome, base], ['Modelos', `${base}modelos/`]])}<h1>${esc(c.nome)}</h1>
      <div class="cat-l" data-catalogo="${esc(c.id)}"><aside class="filtros" aria-label="Filtros"></aside><div><div class="cat-top"><span class="cat-n" aria-live="polite">${fmt(rec.length)} modelos</span><label>Ordenar por <select data-ordem>${m.rankings.map(r => `<option value="${r.id}">${esc(r.titulo)}</option>`).join('')}</select></label></div>
      <div class="grid-p" data-grade>${rankings[0]?.grupos[0]?.itens.slice(0, 12).map(p => cartao(p, { id: c.id })).join('') || ''}</div><p class="mais"><button class="btn ghost" type="button" data-mais hidden>Mostrar mais</button></p></div></div></div></section>`,
    extraHead: `<script type="application/json" id="ordens">${JSON.stringify(Object.fromEntries(m.rankings.map(r => [r.id, [[r.campo, r.ordem], ...(r.desempate || [])]])))}</script><script type="application/json" id="filtros">${JSON.stringify(FILTROS[c.id] || [])}</script>` });

  if (JORNADAS[c.id]) paginasJornada(c, rec);
  if (c.id === 'lavadoras') paginaLavaSeca(c, rec);
  // Seleções por perfil
  for (const x of selecoes) page({ path: `${base}selecao/${x.id}/`, title: `${c.nome}: ${x.titulo.toLowerCase()} | Qual Levar`, desc: `${x.resumo}. ${x.explica}`,
    jsonld: [bread([['Início', ''], [c.nome, base], [x.titulo, `${base}selecao/${x.id}/`]])],
    body: `<section class="sec"><div class="wrap">${migalhas([['Início', ''], [c.nome, base], [x.titulo, `${base}selecao/${x.id}/`]])}<h1>${esc(x.titulo)}</h1><p class="lead">${esc(x.resumo)} · ${x.itens.length} modelos</p>
      <div class="callout">${ico('info')}<p><b>Como montamos esta lista:</b> ${esc(x.explica)} Não é nota de qualidade.</p></div>
      <div class="pills" style="margin:4px 0 18px">${selecoes.filter(y => y !== x).map(y => `<a class="pill" href="/${c.id}/selecao/${y.id}/">${esc(y.titulo)}</a>`).join('')}</div>
      <div class="grid-p">${x.itens.slice(0, 48).map((p, i) => cartao(p, { id: c.id }, { pos: i + 1 })).join('')}</div>
      ${x.itens.length > 48 ? `<p class="fine" style="margin-top:14px">Mostrando 48 de ${x.itens.length}. <a href="/${c.id}/modelos/">Use os filtros</a> para ver todos.</p>` : ''}</div></section>` });

  // Características explicadas
  page({ path: `${base}caracteristicas/`, title: `${c.nome}: o que significa cada característica | Qual Levar`, desc: `Explicação simples de ${cars.map(k => k.nome.toLowerCase()).slice(0, 4).join(', ')} e mais: vantagens, limitações e quando vale pagar mais.`,
    jsonld: [bread([['Início', ''], [c.nome, base], ['Características', `${base}caracteristicas/`]])],
    body: `<section class="sec"><div class="wrap art">${migalhas([['Início', ''], [c.nome, base], ['Características', `${base}caracteristicas/`]])}<h1>${esc(c.nome)}: entenda cada característica</h1>
      <p class="lead">O que é, por que importa, para quem faz diferença e quando vale pagar mais.</p>
      <div class="pills" style="margin:18px 0">${cars.map(k => `<a class="pill" href="#${k.id}">${esc(k.nome)}</a>`).join('')}</div>
      ${cars.map(k => carBloco(k)).join('')}
      <div class="cta-box"><p>Quer que a gente aplique isso ao seu caso?</p><a class="btn lg" href="/${c.id}/${JORNADAS[c.id] ? "escolher/" : "#assistente"}">Fazer o assistente</a></div></div></section>` });

  // Classificações
  for (const r of rankings) {
    if (!r.grupos.length) continue;
    page({ path: `${base}ranking/${r.id}/`, title: `${c.nome} ${r.titulo.toLowerCase()}: classificação por ${pf.grupo?.faixa ? 'tipo e tamanho' : 'tamanho'} | Qual Levar`, desc: `${r.explica}`,
      jsonld: [bread([['Início', ''], [c.nome, base], [r.titulo, `${base}ranking/${r.id}/`]])],
      body: `<section class="sec"><div class="wrap">${migalhas([['Início', ''], [c.nome, base], [r.titulo, `${base}ranking/${r.id}/`]])}
      <h1>${esc(c.nome)}: ${esc(r.titulo.toLowerCase())}</h1><p class="lead">${esc(r.resumo)}.</p>
      <div class="method"><div><b>Critério</b><p>${esc(r.explica)}</p></div><div><b>Fonte</b><p>${origemTag(atr[r.campo]?.origem || 'oficial')} ${esc(c.config.fontes[0].nome)}, coleta de ${esc(c.config.fontes[0].coletado_em)}.</p></div><div><b>O que não mede</b><p>${esc(m.bloqueados.map(b => b.titulo.toLowerCase()).join('; '))}.${r.fora ? ` ${fmt(r.fora)} modelos sem esse dado ficaram de fora.` : ''}</p></div></div>
      <div class="pills" style="margin:20px 0 8px">${r.grupos.map(({ g }) => `<a class="pill" href="#${g.id}">${esc(g.rotulo)}</a>`).join('')}</div>
      ${r.grupos.map(({ g, itens }) => `<section class="rk-sec" id="${g.id}"><div class="sec-h row"><h2>${esc(g.rotulo)}</h2><a href="/${c.id}/${g.id}/?ordem=${r.id}">Ver os ${itens.length} →</a></div>
        <div class="grid-p">${itens.slice(0, 4).map((p, i) => cartao(p, { id: c.id }, { pos: i + 1, destaque: { valor: valorRank(p, r, atr), rotulo: nomeCampo(r, atr) } })).join('')}</div></section>`).join('')}
      </div></section>` });
  }

  // Guia de compra das páginas de TV por tamanho (14/12/2026): as mais vistas no Google, com intenção de compra.
  // Medidas calculadas pela diagonal (tela 16:9), distância pela mesma regra do guia de tamanho (24 a 33 × metros).
  const guiaTam = g => {
    const N = Number((/^(\d+)-polegadas$/.exec(g.id) || [])[1]); if (c.id !== 'televisores' || !N) return null;
    const cm = N * 2.54, larg = Math.round(cm * 0.8716), alt = Math.round(cm * 0.4903);
    const dMin = (N / 33).toFixed(1).replace('.', ','), dMax = (N / 24).toFixed(1).replace('.', ',');
    const conta = f => { const o = {}; for (const p of g.itens) { const k = f(p); if (k) o[k] = (o[k] || 0) + 1; } return Object.entries(o).sort((a, b) => b[1] - a[1]); };
    const tecs = conta(p => p.tela || p.tecnologia_fab), marcas = conta(p => p.marca);
    const n120 = g.itens.filter(p => Number(p.taxa_nativa_hz) >= 100).length;
    const viz = glNav.map(x => ({ x, n: Number((/^(\d+)-polegadas$/.exec(x.id) || [])[1]) })).filter(v => v.n && v.n !== N).sort((a, b) => Math.abs(a.n - N) - Math.abs(b.n - N)).slice(0, 3).sort((a, b) => a.n - b.n);
    const pr = g.itens.map(p => p.preco_min).filter(Boolean);
    const lista = a => a.slice(0, 6).map(([k, v]) => `${esc(k)} (${v})`).join(', ');
    return {
      title: `TV ${N} polegadas: medidas, distância ideal e ${g.itens.length} modelos comparados | Qual Levar`,
      desc: `Uma TV de ${N}" mede cerca de ${larg} × ${alt} cm e combina com sofá a ${dMin}–${dMax} m. Compare ${g.itens.length} modelos por tecnologia, 120 Hz nativos e consumo, com dados oficiais.`,
      faq: [[`Qual o tamanho de uma TV de ${N} polegadas em cm?`, `A tela tem cerca de ${larg} cm de largura e ${alt} cm de altura (formato 16:9), sem contar as bordas e o pé. Confira a medida exata do modelo antes de comprar o rack ou o suporte.`],
            [`Qual a distância ideal para uma TV de ${N} polegadas?`, `De ${dMin} m (experiência de cinema) a ${dMax} m (visão confortável) do sofá.`]],
      html: `<section class="tam-guia" style="margin:18px 0 8px"><h2>Antes de escolher uma TV de ${N}"</h2>
        <div class="method"><div><b>Medidas da tela</b><p>Cerca de ${larg} × ${alt} cm (16:9). Some de 2 a 6 cm de borda e confira o pé no modelo escolhido.</p></div>
        <div><b>Distância do sofá</b><p>De ${dMin} m (cinema) a ${dMax} m (confortável). <a href="/guias/tamanho-ideal-da-tv/">Calcular pela minha sala</a></p></div>
        <div><b>Neste tamanho</b><p>${tecs.length ? `Tecnologias: ${lista(tecs)}.` : ''} ${n120 ? `${n120} de ${g.itens.length} têm 120 Hz nativos ou mais (importa para videogame e esporte).` : 'Nenhum modelo com 120 Hz nativos neste tamanho.'}</p></div></div>
        <p class="fine">Marcas com mais modelos: ${lista(marcas)}.${pr.length >= 3 ? ` Preços verificados neste tamanho: de R$ ${fmt(Math.min(...pr), 2)} a R$ ${fmt(Math.max(...pr), 2)}.` : ''}</p>
        ${viz.length ? `<p class="fine">Tamanhos próximos: ${viz.map(v => `<a href="/${c.id}/${v.x.id}/">${v.n} polegadas</a>`).join(' · ')}</p>` : ''}
        <div class="cta-box"><p>Não sabe se ${N}" é o tamanho certo, ou qual tecnologia combina com o seu uso?</p><a class="btn" href="/${c.id}/${JORNADAS[c.id] ? 'escolher/' : '#assistente'}">Fazer o assistente</a></div></section>`
    };
  };

  // Grupos: lista completa com ordenação por qualquer classificação
  for (const g of grupos) {
    const r0 = m.rankings[0];
    const med = mediana(g.itens.map(p => p[r0.campo]));
    const e = pf.consumo_kwh_ano && g.rank[r0.id].length >= 3 ? economia(g.rank[r0.id][0], { ...g.rank[r0.id][0], [pf.consumo_kwh_ano.campo]: med }, pf, TARIFA, 5) : null;
    const ordens = m.rankings.filter(r => g.rank[r.id].length >= 3);
    const gt = guiaTam(g);
    page({ path: `${base}${g.id}/`, title: gt ? gt.title : `${c.nome} ${g.rotulo}: compare ${g.itens.length} modelos | Qual Levar`, desc: gt ? gt.desc : `${g.itens.length} modelos de ${c.nome.toLowerCase()} (${g.rotulo}) comparados por ${ordens.map(r => r.titulo.toLowerCase()).join(', ')}.`,
      jsonld: [bread([['Início', ''], [c.nome, base], [g.rotulo, `${base}${g.id}/`]]), { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: g.itens.slice(0, 50).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${site.url}/${base}${p.id}/`, name: p.titulo })) },
        ...(gt ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: gt.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] : [])],
      body: `<section class="sec"><div class="wrap">${migalhas([['Início', ''], [c.nome, base], [g.rotulo, `${base}${g.id}/`]])}
      <h1>${gt ? `TV de ${esc(g.rotulo)}: medidas, distância e modelos` : `${esc(c.nome)}: ${esc(g.rotulo)}`}</h1><p class="lead">${g.itens.length} modelos com dados completos. Escolha como ordenar.</p>${gt ? gt.html : ''}
      <div class="sorter" role="group" aria-label="Ordenar por">${ordens.map((r, i) => `<button type="button" data-sort="${r.id}" aria-pressed="${i === 0}">${esc(r.titulo)}</button>`).join('')}</div>
      <p class="fine" data-sort-exp>${esc(r0.explica)}</p>${ordens.map(r => `<template data-exp="${r.id}">${esc(r.explica)}</template>`).join('')}
      ${e ? `<div class="callout ok">${ico('info')}<p><b>Vale a pena pagar mais pelo mais econômico?</b> O 1º gasta ${fmt(Math.round(e.kwh_ano))} kWh a menos por ano que a mediana do grupo: cerca de <b>R$ ${fmt(Math.round(e.rs_periodo))} em ${e.anos} anos</b> com energia a R$ ${fmt(TARIFA, 2)}/kWh. Se custar até isso a mais, a diferença se paga.</p></div>` : ''}
      <div class="grid-p" data-sortable>${g.itens.map((p, i) => cartao(p, { id: c.id }, { pos: i + 1, destaque: { valor: valorRank(p, r0, atr), rotulo: nomeCampo(r0, atr) } })
        .replace('<article class="pc"', `<article class="pc" ${ordens.map(r => { const k = g.rank[r.id].indexOf(p); return `data-r-${r.id}="${k < 0 ? 9999 : k}" data-v-${r.id}="${esc(valorRank(p, r, atr) || 'sem dado')}|${esc(nomeCampo(r, atr))}"`; }).join(' ')}`)).join('')}</div>
      <p class="fine" style="margin-top:14px">Fonte: ${esc(c.config.fontes[0].nome)}, coleta de ${esc(c.config.fontes[0].coletado_em)}. Modelos com dados incompletos ou incoerentes na fonte ficam fora.</p></div></section>` });
  }

  // Produtos
  for (const p of ps) {
    const g0 = todos.get(p.grupo), g = grupos.includes(g0) ? g0 : null; const itens = g?.itens || [];
    const resumo = m.resumo(p, { regra: c.config.regra_capacidade });
    const dl = p.recomendavel && itens.length >= 5 ? destaquesDe(p, itens, c.config) : { destaques: [], limites: [] };
    const posicoes = p.recomendavel && g ? m.rankings.map(r => ({ r, lista: g.rank[r.id], pos: g.rank[r.id].indexOf(p) + 1 })).filter(x => x.pos > 0 && x.lista.length >= 3) : [];
    const alternativas = g ? g.rank[m.rankings[0].id].filter(q => q.id !== p.id).slice(0, 3) : [];
    const ka = kwhAno(p, pf);
    const porOrigem = {};
    for (const a of c.config.atributos) if (p[a.id] != null && p[a.id] !== '' && !['marca', 'modelo_ui'].includes(a.id)) (porOrigem[a.origem || 'oficial'] ||= []).push(a);
    const fora = !p.recomendavel ? `<div class="callout warn">${ico('alerta')}<p><b>Fora das recomendações.</b> ${esc((p.problemas || []).map(x => x.msg).join('; ') || 'Dados incompletos na fonte')}.</p></div>` : '';
    page({ path: `${base}${p.id}/`, index: p.recomendavel, title: `${tituloBusca(p)} (${p.modelo_ui}): vale a pena? | Qual Levar`, desc: `${resumo.oque} ${resumo.paraQuem} Destaques, limitações, comparação com alternativas e onde encontrar.`,
      jsonld: [bread([['Início', ''], [c.nome, base], ...(g ? [[g.rotulo, `${base}${g.id}/`]] : []), [p.nome, `${base}${p.id}/`]]), { '@context': 'https://schema.org', '@type': 'Product', name: p.titulo || p.nome, brand: { '@type': 'Brand', name: p.marca }, model: p.modelo_ui, category: c.nome, ...(p.ean ? { gtin13: p.ean.padStart(13, '0').slice(-13) } : {}),
        additionalProperty: c.config.atributos.filter(a => p[a.id] != null && p[a.id] !== '' && !['marca', 'modelo_ui'].includes(a.id)).map(a => ({ '@type': 'PropertyValue', name: a.label, value: p[a.id], ...(a.unidade ? { unitText: a.unidade } : {}) })) }],
      body: `<section class="sec pd"><div class="wrap">${migalhas([['Início', ''], [c.nome, base], ...(g ? [[g.rotulo, `${base}${g.id}/`]] : []), [p.modelo_ui, `${base}${p.id}/`]])}
      <div class="pd-g">
        <div class="pd-main">
          <div class="pd-head"><div class="pd-img">${p.imagem ? `<img src="${esc(p.imagem)}" alt="${esc(p.titulo || p.nome)}" referrerpolicy="no-referrer" onerror="this.replaceWith(document.createRange().createContextualFragment(this.dataset.f))" data-f="${esc(ilustra(c.id, 'ilu'))}"><small class="fine">Foto: ${esc(p.imagem_fonte || p.ofertas?.[0]?.loja || 'loja parceira')}</small>` : `<span class="sem-foto">${ilustra(c.id, 'ilu')}<small>Sem foto oficial deste modelo</small></span>`}</div><div><h1>${esc(nomeComercial(p, c.id))}</h1><p class="pd-m">${esc(p.titulo || p.nome)} · modelo ${esc(p.modelo_ui)}${(p.variantes?.length || p.modelos_extra) ? ` · também vendido como ${esc([...(p.variantes || []).map(v => v.modelo_ui), ...String(p.modelos_extra || '').split(' ').filter(Boolean)].join(', '))}` : ''}</p>
          <div class="chips">${(p.recursos_txt ? p.recursos_txt.split(' · ') : chips(p, c.id)).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>
          <p class="acts" style="margin:4px 0 0"><a class="btn sm mob" href="#onde">Onde encontrar</a><button class="btn ghost sm" type="button" data-cmp="${c.id}:${esc(p.id)}">+ Comparar</button><button class="btn ghost sm pd-fav" type="button" data-fav="${c.id}:${esc(p.id)}" aria-pressed="false">♡ Salvar</button></p></div></div>
          ${JORNADAS[c.id] ? `<div data-pd-perfil="${c.id}:${esc(p.id)}"></div>` : ''}
          <div class="card buy mob-only">${p.ofertas?.length ? `<h2>A partir de <span class="pmin">${brl(p.preco_min)}</span></h2>` : '<h2>Onde comprar</h2>'}${lojaLinks(p, pf, c.id)}</div>
          ${(() => { const kf = fichaChave(p, c.id); return kf.length ? `<div class="kf">${kf.map(x => `<div class="kf-i"><span>${esc(x.rotulo)}${x.explica ? ` <a class="q" href="/${c.id}/caracteristicas/#${x.explica}" aria-label="O que é ${esc(x.rotulo)}?">?</a>` : ''}</span><b>${esc(x.valor)}</b><small class="o-${x.origem}">${esc(ORIGENS[x.origem].rotulo)}</small></div>`).join('')}</div>` : ''; })()}
          ${fora}
          ${(() => { const cb = combina(p, c.id); return cb.length ? `<div class="card"><h2>Combina com você?</h2><ul class="fit">${cb.map(x => `<li class="s-${x.s === '?' ? 'q' : x.s}"><span class="fit-i">${x.s === 'sim' ? ico('check') : x.s === 'nao' ? ico('x') : x.s === 'parcial' ? '~' : '?'}</span><div><b>${esc(x.uso)}</b><small>${esc(x.motivo)}</small></div></li>`).join('')}</ul></div>` : ''; })()}
          ${p.adq_motivos?.length || p.adq_alertas?.length ? `<div class="card why"><h2>Prós e contras para o uso comum</h2>${resumo.paraQuem ? `<p class="lead-s">${esc(resumo.paraQuem)}</p>` : ''}${p.adq_motivos?.length ? `<ul class="ok-l">${p.adq_motivos.map(t => `<li>${ico('check')}<span>${esc(t)}</span></li>`).join('')}</ul>` : ''}${p.adq_alertas?.length ? `<ul class="lim-l">${p.adq_alertas.map(t => `<li>${ico('alerta')}<span>${esc(t)}</span></li>`).join('')}</ul>` : ''}${p.linha ? `<p class="fine">Linha do produto: ${esc(nomeLinha(p.linha))} (pela tecnologia declarada; o preço confirma quando as lojas parceiras informarem).</p>` : ''}</div>` : ''}
          <div class="card sum"><h2>Em resumo</h2>
            <dl><div><dt>O que é</dt><dd>${esc(resumo.oque)}</dd></div>${resumo.paraQuem ? `<div><dt>Indicado para</dt><dd>${esc(resumo.paraQuem)}</dd></div>` : ''}</dl>
            ${dl.destaques.length ? `<h3>Destaques comprováveis</h3><ul class="ok-l">${dl.destaques.map(d => `<li>${ico('check')}<span>${esc(d.texto)}</span></li>`).join('')}</ul>` : ''}
            <h3>Limitações e o que não sabemos</h3><ul class="lim-l">${[...dl.limites, ...resumo.limites, ...(p.fonte_tipo === 'fabricante' && c.config.fontes[0]?.id !== 'open-icecat' ? ['Sem registro vigente no Inmetro que usamos: não temos consumo nem ensaios oficiais deste modelo.'] : [])].map(t => `<li>${ico('alerta')}<span>${esc(t)}</span></li>`).join('')}</ul></div>
          ${posicoes.length ? `<div class="card"><h2>Como se compara</h2><p class="fine">Entre ${itens.length} modelos de ${esc(g.rotulo)}.</p><div class="pos-l">${posicoes.map(({ r, lista, pos }) => `<div class="pos-i"><div class="pos-h"><b>${esc(r.titulo)}</b><span>${pos}º de ${lista.length}</span></div><div class="bar" role="img" aria-label="${pos}º de ${lista.length}"><span style="left:${lista.length > 1 ? ((lista.length - pos) / (lista.length - 1) * 100).toFixed(1) : 100}%"></span></div><div class="pos-f"><span>${esc(valorRank(p, r, atr))}</span><a href="/${c.id}/${g.id}/?ordem=${r.id}">ver lista</a></div></div>`).join('')}</div>
            ${alternativas.length ? `<h3>Alternativas em ${esc(g.rotulo)}, por ${esc(m.rankings[0].titulo.toLowerCase())}</h3><div class="grid-p sm">${alternativas.map(q => cartao(q, { id: c.id }, { comparar: false })).join('')}</div>` : ''}</div>` : ''}
          ${ka ? `<div class="card custo" data-custo="${ka}"><h2>Quanto gasta de energia</h2><p>Por ano, nas condições do ensaio do Inmetro: <b class="big" data-custo-out>R$ ${fmt(Math.round(ka * TARIFA))}</b></p><label class="fine">Sua tarifa: R$ <input type="number" step="0.01" min="0.3" max="3" value="${TARIFA.toFixed(2)}" data-tarifa aria-label="Sua tarifa em R$ por kWh"> por kWh (valor da conta ÷ kWh consumidos)</label></div>` : ''}
          <details class="card acc"><summary><h2>Critérios que usamos para ${esc(c.nome.toLowerCase())}</h2></summary><ul class="crit-l">${m.criterios.map(k => `<li><b>${esc(k.nome)}</b> <span class="peso p-${k.peso === 'média' ? 'media' : k.peso}">${PESO[k.peso]}</span> ${origemTag(k.origem)}</li>`).join('')}</ul><p><a href="/como-funciona/#${c.id}">Metodologia completa</a></p></details>
          <details class="card acc"><summary><h2>Ficha técnica completa</h2></summary>${Object.entries(porOrigem).map(([o, as]) => `<h3>${origemTag(o)}</h3><table class="specs"><tbody>${as.map(a => `<tr><th>${esc(a.label)}</th><td>${esc(valorTxt(a, p[a.id]))}</td></tr>`).join('')}</tbody></table>`).join('')}
            <table class="specs"><tbody>${p.ean ? `<tr><th>Código de barras (EAN)</th><td>${esc(p.ean)}</td></tr>` : ''}${p.registro ? `<tr><th>Registro no Inmetro</th><td>${esc(p.registro)}</td></tr>` : ''}</tbody></table>
            <p class="fine">Fonte: <a href="${esc(p.fonte.url)}" rel="nofollow noopener">${esc(p.fonte.nome)}</a>${p.fonte.versao ? `, ${esc(p.fonte.versao)}` : ''}, coleta de ${esc(p.fonte.coletado_em)}.${p.fab ? ` Ficha do fabricante: <a href="${esc(p.fab.url)}" rel="nofollow noopener">${esc(p.fab.marca)}, série ${esc(p.fab.serie)} (modelo de referência ${esc(p.fab.modelo_ref)})</a>, consultada em ${esc(p.fab.coletado_em)}; vale para todos os tamanhos da série.` : ''}${p.fonte?.id === 'open-icecat' || /Icecat/.test(p.imagem_fonte || '') ? ' Ficha e foto fornecidas pelo fabricante por meio do Open Icecat, no estado em que se encontram (“as is”).' : ''} Não testamos o produto fisicamente.</p></details>
        </div>
        <aside class="pd-side" id="onde"><div class="card buy"><h2>${p.ofertas?.length ? `A partir de <span class="pmin">${brl(p.preco_min)}</span>` : 'Onde encontrar'}</h2>${lojaLinks(p, pf, c.id)}</div>${p.historico ? `<div class="card hist"><h3>Histórico do menor preço</h3>${sparkline(p.historico)}<p class="fine">Menor preço diário entre as lojas parceiras, desde ${esc(p.historico[0][0].split('-').reverse().join('/'))}.</p></div>` : ''}</aside>
      </div></div></section>` });
  }
}

// ---------------- Guias ----------------
function guiaCard(g) {
  const c = g.cat ? pub.find(x => x.id === g.cat) : null;
  return `<a class="gd" href="/guias/${g.id}/"><span class="gd-k">${ico('livro')}${esc(c ? c.nome : 'Para qualquer compra')}</span><b>${esc(g.titulo)}</b><span>${esc(g.resumo)}</span></a>`;
}
const VISUAIS = {
  tecnologias: `<div class="tecs">${[['LED', 2, 2, 1, 'Mais barata'], ['QLED', 3, 3, 2, 'Cores vivas'], ['Mini LED', 4, 4, 3, 'Muito brilho'], ['OLED', 5, 3, 4, 'Preto perfeito']].map(([n, contraste, brilho, preco, d]) => `<div class="tec"><b>${n}</b><span class="fine">${d}</span>${[['Contraste', contraste], ['Brilho', brilho], ['Preço', preco]].map(([k, v]) => `<div class="tec-r"><span>${k}</span><span class="dots">${'●'.repeat(v)}<i>${'●'.repeat(5 - v)}</i></span></div>`).join('')}</div>`).join('')}</div><p class="fine">Comparação geral entre tecnologias, não entre modelos específicos: há LEDs muito bons e OLEDs mais simples.</p>`,
};
const calcTV = `<div class="calc" data-calc-tv><label for="dist">Distância do sofá até a TV</label><div class="calc-r"><input id="dist" type="range" min="1" max="4.5" step="0.1" value="2.5"><output>2,5 m</output></div><p class="calc-o">Tamanho indicado: <b data-o>de 60 a 82 polegadas</b></p><p class="fine">De 30° (confortável) a 40° (cinema) de ângulo de visão.</p></div>`;
page({ path: 'guias/', title: 'Guias de compra: entenda antes de escolher | Qual Levar', desc: 'Explicações simples sobre tecnologias, tamanhos e recursos de TVs, geladeiras, lavadoras, ar-condicionado e micro-ondas.',
  body: `<section class="hero slim"><div class="wrap"><h1>Guias de compra</h1><p class="lead">Explicações curtas e sem jargão para você saber o que realmente importa e o que não vale pagar a mais.</p></div></section>
  ${[...pub.map(c => [c.nome, GUIAS.filter(g => g.cat === c.id)]), ['Para qualquer compra', GUIAS.filter(g => !g.cat)]].filter(([, gs]) => gs.length).map(([n, gs]) => `<section class="sec"><div class="wrap"><div class="sec-h"><h2>${esc(n)}</h2></div><div class="gd-g">${gs.map(guiaCard).join('')}</div></div></section>`).join('')}` });
for (const g of GUIAS) {
  const c = g.cat ? pub.find(x => x.id === g.cat) : null;
  page({ path: `guias/${g.id}/`, title: `${g.titulo} | Qual Levar`, desc: g.curta,
    jsonld: [bread([['Início', ''], ['Guias', 'guias/'], [g.titulo, `guias/${g.id}/`]]), { '@context': 'https://schema.org', '@type': 'Article', headline: g.titulo, description: g.curta, inLanguage: 'pt-BR', publisher: { '@type': 'Organization', name: 'Qual Levar' } }],
    body: `<section class="sec"><div class="wrap art">${migalhas([['Início', ''], ['Guias', 'guias/'], [g.titulo, `guias/${g.id}/`]])}
    <h1>${esc(g.titulo)}</h1><div class="short"><b>Resposta curta</b><p>${esc(g.curta)}</p></div>
    ${g.calc === 'tv' ? calcTV : ''}${g.visual ? VISUAIS[g.visual] : ''}
    <div class="accs">${g.secoes.map((s, i) => `<details class="acc"${i === 0 ? ' open' : ''}><summary><h2>${esc(s.t)}</h2></summary><div>${s.h}</div></details>`).join('')}</div>
    ${GUIA_ACOES[g.id] ? `<div class="cta-box ga"><p>Transforme o que você leu em pesquisa</p><div class="ga-g">${GUIA_ACOES[g.id].map(a => `<a class="btn ${a.sec ? 'ghost ' : ''}" href="${esc(a.href)}">${esc(a.t)}</a>`).join('')}</div><p class="fine">Os critérios abrem já aplicados no catálogo e você pode ajustá-los.</p></div>` : `<div class="cta-box"><p>Pronto para escolher?</p><a class="btn lg" href="${esc(g.cta.href)}">${esc(g.cta.texto)}</a></div>`}
    <div class="sec-h" style="margin-top:36px"><h2>Outros guias</h2></div><div class="gd-g">${GUIAS.filter(x => x !== g && (x.cat === g.cat || !x.cat)).slice(0, 3).map(guiaCard).join('')}</div>
    <p class="fine" style="margin-top:20px">Conteúdo educativo do Qual Levar. Regras práticas são indicadas como tal; não testamos produtos fisicamente.</p></div></section>` });
}

// ---------------- Ar-condicionado: tabela de BTU e URLs antigas ----------------
const ac = porCat.get('ar-condicionado');
const redirects = [];
if (ac) {
  const R = ac.c.config.regra_capacidade, caps = [...new Set(ac.rec.map(p => p.btu))].sort((a, b) => a - b), areas = [6, 8, 10, 12, 15, 18, 20, 25, 30, 35, 40];
  const need = (a, sol) => a * (sol ? R.btu_por_m2_sol : R.btu_por_m2) + 3 * R.btu_por_pessoa_ou_aparelho, fit = v => caps.find(c => c >= v);
  const grupoBtu = b => ac.grupos.find(g => g.itens[0].btu === b);
  page({ path: 'ar-condicionado/quantos-btus-preciso/', title: 'Quantos BTUs preciso? Tabela por metro quadrado | Qual Levar', desc: 'Tabela de BTU por m², com e sem sol direto, e a capacidade comercial indicada para cada tamanho de cômodo.',
    jsonld: [bread([['Início', ''], ['Ar-condicionado', 'ar-condicionado/'], ['Quantos BTUs preciso', 'ar-condicionado/quantos-btus-preciso/']])],
    body: `<section class="sec"><div class="wrap art">${migalhas([['Início', ''], ['Ar-condicionado', 'ar-condicionado/'], ['Quantos BTUs preciso', 'ar-condicionado/quantos-btus-preciso/']])}<h1>Quantos BTUs preciso?</h1>
    <div class="short"><b>Resposta curta</b><p>Regra prática: ${fmt(R.btu_por_m2)} BTU/h por m² (${fmt(R.btu_por_m2_sol)} com sol direto), mais ${fmt(R.btu_por_pessoa_ou_aparelho)} BTU/h por pessoa ou aparelho que esquenta. A tabela considera 2 pessoas e 1 aparelho.</p></div>
    <div class="scroll"><table class="cmp"><thead><tr><th>Área</th><th>Sem sol direto</th><th>Com sol direto</th></tr></thead><tbody>
    ${areas.map(a => `<tr><td>${a} m²</td>${[false, true].map(s => { const v = need(a, s), f = fit(v), g = f && grupoBtu(f); return `<td>${f ? (g ? `<a href="/ar-condicionado/${g.id}/">${fmt(f)} BTU/h</a>` : `${fmt(f)} BTU/h`) : 'consulte um profissional'}</td>`; }).join('')}</tr>`).join('')}
    </tbody></table></div><p class="fine">Fonte da regra: <a href="${esc(R.fonte.url)}">${esc(R.fonte.nome)}</a>. ${esc(R.aviso)}</p>
    <div class="cta-box"><p>Quer o cálculo para o seu cômodo e os modelos que gastam menos?</p><a class="btn lg" href="/ar-condicionado/escolher/">Usar o assistente</a></div></div></section>` });
  for (const b of caps) { const g = grupoBtu(b); if (g) redirects.push(`/ar-condicionado/${b}-btu/ /ar-condicionado/${g.id}/ 301`); }
}

// ---------------- Comparativos ----------------
page({ path: 'comparativos/', title: 'Comparativos: dúvidas reais respondidas lado a lado | Qual Levar', desc: 'Samsung ou LG, OLED ou Mini LED, 120 Hz, geladeira para quatro pessoas, lavadora frontal ou superior: comparações com dados verificáveis.',
  body: `<section class="hero slim"><div class="wrap"><h1>Comparativos</h1><p class="lead">As dúvidas que mais aparecem na hora da compra, respondidas lado a lado com características comprováveis.</p></div></section>
  <section class="sec"><div class="wrap"><div class="cp-g">${COMPS.map(compCard).join('')}</div></div></section>` });
for (const x of COMPS) {
  const c = pub.find(k => k.id === x.cat);
  page({ path: `comparativos/${x.id}/`, title: `${x.titulo} | Qual Levar`, desc: x.curta,
    jsonld: [bread([['Início', ''], ['Comparativos', 'comparativos/'], [x.titulo, `comparativos/${x.id}/`]])],
    body: `<section class="sec"><div class="wrap art">${migalhas([['Início', ''], ['Comparativos', 'comparativos/'], [x.titulo, `comparativos/${x.id}/`]])}
    <h1>${esc(x.titulo)}</h1><div class="short"><b>Resposta curta</b><p>${esc(x.curta)}</p></div>
    <div class="vs"><div class="vs-h"><span>${esc(x.colunas[0])}</span><i>vs</i><span>${esc(x.colunas[1])}</span></div>
    <table class="cmp vs-t"><tbody>${x.linhas.map(([k, a, b, o]) => `<tr><th>${esc(k)}${o ? ` ${origemTag(o)}` : ''}</th><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div>
    ${x.dados ? `<div class="kf" style="margin-top:18px">${x.dados.map(([k, v, o]) => `<div class="kf-i"><span>${esc(k)}</span><b>${esc(v)}</b><small class="o-${o}">${esc(ORIGENS[o].rotulo)}</small></div>`).join('')}</div>` : ''}
    ${x.perfis ? `<div class="perfis">${x.perfis.map(([n, t]) => `<div><b>Escolha ${esc(n)} se…</b><p>${esc(t)}</p></div>`).join('')}</div>` : ''}
    ${x.lista && x.lista.itens.length ? `<h2 style="margin-top:30px">${esc(x.lista.rotulo)}</h2><div class="grid-p" style="margin-top:12px">${x.lista.itens.map((p, i) => cartao(p, { id: x.lista.cat }, { pos: i + 1 })).join('')}</div>` : ''}
    <div class="callout">${ico('info')}<p>${esc(x.ressalva)}</p></div>
    <div class="cta-box"><p>Próximo passo</p><div class="acts" style="margin:0"><a class="btn" href="${esc(x.cta[1])}">${esc(x.cta[0])}</a><a class="btn ghost" href="${esc(x.cta[3])}">${esc(x.cta[2])}</a></div></div>
    <div class="sec-h" style="margin-top:36px"><h2>Outros comparativos</h2></div><div class="cp-g">${COMPS.filter(y => y !== x).slice(0, 4).map(compCard).join('')}</div></div></section>` });
}

// Segmentos da home: categorias publicadas (com link) e as que estão em construção (sem link, sem dados).
const SV = 'stroke="#0E1726" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
const SEGMENTOS = [
  { nome: 'Casa e eletrodomésticos', itens: [{ id: 'televisores' }, { id: 'geladeiras' }, { id: 'lavadoras' }, { id: 'ar-condicionado' }, { id: 'micro-ondas' }] },
  { nome: 'Tecnologia', itens: [{ id: 'smartphones', nome: 'Celulares' }, { id: 'notebooks', nome: 'Notebooks' }, { id: 'fones-de-ouvido', nome: 'Fones de ouvido' }] },
  { nome: 'Cozinha e limpeza', itens: [{ id: 'air-fryers', nome: 'Air fryers' }, { id: 'cafeteiras', nome: 'Cafeteiras' }, { id: 'robos-aspiradores', nome: 'Robôs aspiradores' }] },
  { nome: 'Saúde e fitness', itens: [
    { id: 'tenis-de-corrida', nome: 'Tênis de corrida', svg: `<path d="M14 62c0-8 4-14 10-16l18-6 10-14c3-4 9-4 11 1l4 9c8 2 18 4 26 9 6 4 10 9 10 15v4H14z" fill="#fff" ${SV}/><path d="M14 70h90" ${SV}/><path d="M14 64h90v6a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill="#2D5BFF" ${SV}/><path d="M50 40l6 6M56 34l6 6M62 30l6 6" ${SV}/><path d="M78 48c6 1 12 3 16 6" stroke="#FFC83D" stroke-width="4" stroke-linecap="round" fill="none"/>` },
    { id: 'creatina', nome: 'Creatina', svg: `<rect x="36" y="22" width="48" height="60" rx="8" fill="#fff" ${SV}/><rect x="34" y="12" width="52" height="12" rx="4" fill="#2D5BFF" ${SV}/><rect x="42" y="38" width="36" height="26" rx="4" fill="#FFC83D"/><path d="M48 46h24M48 53h24M48 60h14" stroke="#0E1726" stroke-width="3" stroke-linecap="round"/>` },
    { id: 'whey-protein', nome: 'Whey protein', svg: `<path d="M40 24h40l-4 58H44z" fill="#fff" ${SV}/><rect x="38" y="12" width="44" height="12" rx="4" fill="#2D5BFF" ${SV}/><path d="M56 12V6h8v6" ${SV} fill="#fff"/><path d="M43 50h34l-2 26H45z" fill="#DCE6FF"/><path d="M47 38h26" ${SV}/>` },
  ] },
];
// Home (proposta D aprovada): categorias com foto de catálogo provisória (referência gerada por IA, produtos genéricos).
const FOTO_CAT_D = f => `/assets/categorias/fotos/${f}.webp`;
const HOME_CATS = [
  ['tv', 'Smart TVs', 'Encontre a tecnologia ideal', 'tec', 'televisores'], ['geladeira', 'Geladeiras', 'Escolha a capacidade certa', 'casa', 'geladeiras'],
  ['lavadora', 'Lavadoras', 'Descubra o que vale a pena', 'casa', 'lavadoras'], ['lavaseca', 'Lava e seca', 'Lave e seque sem varal', 'casa', 'lavadoras', '/lava-e-seca/'],
  ['ar', 'Ar-condicionado', 'Calcule os BTUs do cômodo', 'casa', 'ar-condicionado'], ['microondas', 'Micro-ondas', 'Tamanho e potência certos', 'casa', 'micro-ondas'],
  ['celular', 'Celulares', 'Compare os recursos que importam', 'tec', 'smartphones'], ['notebook', 'Notebooks', 'Desempenho para o seu uso', 'tec', 'notebooks'],
  ['tablet', 'Tablets', 'Estudo, trabalho ou lazer', 'tec'], ['monitor', 'Monitores', 'A tela certa para a mesa', 'tec'],
  ['fone', 'Fones de ouvido', 'Cancelamento de ruído e conforto', 'tec', 'fones-de-ouvido'], ['smartwatch', 'Smartwatches', 'Saúde, notificações e bateria', 'tec'],
  ['tenis', 'Tênis de corrida', 'Encontre o modelo para seu treino', 'esp'], ['creatina', 'Creatina', 'Compare o preço por grama', 'esp'],
  ['whey', 'Whey protein', 'Composição e custo-benefício', 'esp'], ['relogio-esportivo', 'Relógios esportivos', 'GPS, bateria e métricas de treino', 'esp'],
  ['airfryer', 'Air fryers', 'Capacidade para a família', 'casa', 'air-fryers'], ['cafeteira', 'Cafeteiras', 'Espresso, cápsula ou filtro', 'casa', 'cafeteiras'],
  ['robo', 'Robôs aspiradores', 'Mapeamento, sucção e autonomia', 'casa', 'robos-aspiradores'],
].map(([f, nome, ben, u, cat, url]) => ({ f, nome, ben, u, link: cat && (pub.some(c => c.id === cat) || DEMO_N[cat] != null) ? (url || `/${cat}/`) : null }));

const dcard = c => c.link
  ? `<a class="dcd" href="${c.link}" data-u="${c.u}"><span class="ph"><img src="${FOTO_CAT_D(c.f)}" alt="" loading="lazy" width="520" height="520"></span><b>${esc(c.nome)}</b><small>${esc(c.ben)}</small></a>`
  : `<div class="dcd soon" data-u="${c.u}" aria-label="${esc(c.nome)}: em breve"><span class="ph"><img src="${FOTO_CAT_D(c.f)}" alt="" loading="lazy" width="520" height="520"><em>Em breve</em></span><b>${esc(c.nome)}</b><small>${esc(c.ben)}</small></div>`;
// Capas próprias dos guias: composição de fotos + título curto, cores da marca alternadas.
const CAPAS = [
  { u: '/comparativos/oled-ou-mini-led/', tipo: 'Comparação', t: 'OLED ou Mini LED: qual combina com a sua sala?', capa: 'OLED × Mini LED', fotos: ['tv'], tom: 'navy' },
  { u: '/guias/tv-120-hz-vale-a-pena/', tipo: 'Guia', t: 'Quando vale a pena comprar uma TV de 120 Hz?', capa: '120 Hz vale a pena?', fotos: ['tv'], tom: 'yellow' },
  { u: '/guias/tamanho-de-geladeira/', tipo: 'Guia', t: 'Qual o tamanho de geladeira ideal para a sua família?', capa: 'Quantos litros?', fotos: ['geladeira'], tom: 'light' },
  { u: '/comparativos/lavadora-frontal-ou-abertura-superior/', tipo: 'Comparação', t: 'Lavadora frontal ou de abertura superior?', capa: 'Frontal × Superior', fotos: ['lavadora', 'lavaseca'], tom: 'navy' },
  { u: '/comparativos/ar-condicionado-9000-ou-12000-btus/', tipo: 'Comparação', t: 'Ar-condicionado de 9.000 ou 12.000 BTUs?', capa: '9.000 × 12.000 BTU', fotos: ['ar'], tom: 'light' },
  { u: '/guias/quando-vale-pagar-mais/', tipo: 'Guia', t: 'Quando vale a pena pagar mais por um produto?', capa: 'Pagar mais vale?', fotos: ['celular', 'notebook'], tom: 'yellow' },
].filter(x => x.u.startsWith('/guias/') ? GUIAS.some(g => x.u === `/guias/${g.id}/`) : COMPS.some(c => x.u === `/comparativos/${c.id}/`));

// ---------------- Início (homepage definitiva, aprovada em 10/12/2026) ----------------
// Tudo vem dos dados: categorias publicadas (CATS_NAV), contagens do catálogo, guias e comparativos existentes.
{
  const nRec = id => DEMO_N[id] ?? porCat.get(id)?.rec.length ?? 0;
  const nLS = (porCat.get('lavadoras')?.rec || []).filter(p => p.tipo === 'Lava e seca').length || DEMO_N['lava-e-seca'] || 0;
  const INFO = Object.fromEntries(HOME_CATS.map(c => [c.f, c]));
  const FOTO_ID = { televisores: 'tv', geladeiras: 'geladeira', lavadoras: 'lavadora', 'lava-e-seca': 'lavaseca', 'ar-condicionado': 'ar', 'micro-ondas': 'microondas', ...FOTO_D };
  const VERT = [['tec', 'Tecnologia'], ['casa', 'Casa e eletrodomésticos'], ['esp', 'Esporte e bem-estar']];
  const ativos = CATS_NAV.map(c => { const f = FOTO_ID[c.id]; const i = INFO[f] || {}; return { ...c, nome: i.nome || c.nome, f, u: i.u || 'casa', n: c.id === 'lava-e-seca' ? nLS : nRec(c.id), escolher: c.id === 'lava-e-seca' ? '/lavadoras/escolher/?secar=nao' : JORNADAS[c.id] || DEMO_N[c.id] != null ? `/${c.id}/escolher/` : `/${c.id}/#assistente` }; });
  const ids = new Set(ativos.map(c => c.id));
  // Total sem duplicar: lava e seca já está dentro de lavadoras.
  const total = ativos.filter(c => !c.recorte).reduce((a, c) => a + c.n, 0);
  // Grade sem linha incompleta: colunas calculadas pela quantidade publicada.
  const n = ativos.length, linhas = Math.ceil(n / 6), colD = Math.ceil(n / linhas);
  const colM = n % 2 === 0 ? 2 : n % 3 === 0 ? 3 : 2; // celular: duas colunas largas quando a conta fecha
  // Abas por vertical só quando houver volume (10+ categorias e 2+ verticais com 3+ categorias cada).
  const comVolume = VERT.filter(([u]) => ativos.filter(c => c.u === u).length >= 3);
  const abas = n >= 10 && comVolume.length >= 2;
  const NECESSIDADES = [['televisores', 'TV para futebol e jogos', '/televisores/escolher/?uso=esportes'], ['ar-condicionado', 'Ar para o quarto', '/ar-condicionado/escolher/?amb=quarto'], ['geladeiras', 'Geladeira para 4 pessoas', '/geladeiras/escolher/?pessoas=4'], ['lava-e-seca', 'Lavar e secar sem varal', '/lavadoras/escolher/?secar=nao'], ['micro-ondas', 'Micro-ondas para a família', '/micro-ondas/escolher/']].filter(([id]) => ids.has(id)).slice(0, 4);
  const GV = [
    ['televisores', '/guias/tv-120-hz-vale-a-pena/', 'guia-tv-futebol', 'tv'],
    ['ar-condicionado', '/comparativos/ar-condicionado-9000-ou-12000-btus/', 'guia-ar-quarto', 'ar'],
    ['geladeiras', '/guias/tamanho-de-geladeira/', 'guia-geladeira-familia', 'geladeira'],
    ['lavadoras', '/guias/abertura-superior-frontal-ou-lava-e-seca/', 'guia-lava-seca', 'lavaseca'],
  ].map(([cid, u, foto, f]) => { const g = u.startsWith('/guias/') ? GUIAS.find(x => u === `/guias/${x.id}/`) : COMPS.find(x => u === `/comparativos/${x.id}/`); return g && ids.has(cid) ? { u, t: g.titulo, img: fotoUrl(foto) || FOTO_CAT_D(f), ctx: !!fotoUrl(foto) } : null; }).filter(Boolean).filter((g, i, a) => a.length < 3 || a.length % 2 === 0 || i < a.length - 1); // número par: sem card isolado no celular
  const tile = c => `<a class="hc-cat" href="${c.url}" data-u="${c.u}"><span class="hc-ph"><img src="${FOTO_CAT_D(c.f)}" alt="" width="520" height="520"${ativos.indexOf(c) > 5 ? ' loading="lazy"' : ''}></span><b>${esc(c.nome)}</b>${c.n ? `<small>${fmt(c.n)} modelos</small>` : ''}</a>`;
  const body = `<section class="hc-hero"><div class="wrap">
    <h1>Comprar bem é <span>saber escolher.</span></h1>
    <p class="hc-sub">Entenda o que você precisa. Compare tecnologias, características e preços. Encontre o produto certo para você.</p>
    <form class="hc-busca" role="search" action="/buscar/" method="get">${ico('lupa')}<input name="q" type="search" placeholder="Produto, marca, modelo ou necessidade" aria-label="Buscar produto, marca, modelo ou necessidade" autocomplete="off" data-sugg><button class="btn" type="submit">Buscar</button><div class="sugg" role="listbox"></div></form>
    ${NECESSIDADES.length ? `<div class="hc-chips" aria-label="Sugestões de busca por necessidade">${NECESSIDADES.map(([, t, u]) => `<a href="${u}">${esc(t)}</a>`).join('')}</div>` : ''}
    <details class="hc-ajuda"><summary>Ainda não sabe qual escolher? <b>Nós te ajudamos ${ico('seta')}</b></summary><div><p>Responda algumas perguntas sobre o seu uso e veja o tipo de produto e os modelos que fazem sentido:</p>${ativos.map(c => `<a href="${c.escolher}">${esc(c.nome)}</a>`).join('')}</div></details>
  </div></section>
  <section class="hc-sec hc-cats" id="categorias"><div class="wrap"><div class="hc-h"><h2>O que você quer comprar?</h2>${abas ? `<div class="hc-abas" role="tablist">${[['todas', 'Todas'], ...comVolume].map(([u, nome], i) => `<button type="button" role="tab" data-a="${u}" aria-selected="${i === 0}">${nome}</button>`).join('')}</div>` : ''}</div>
    <div class="hc-grid" style="--cd:${colD};--cm:${colM}">${ativos.map(tile).join('')}</div></div></section>
  <section class="hc-passos"><div class="wrap"><ol>${[['Entenda', 'Descubra o que realmente importa para você.'], ['Compare', 'Conheça as diferenças entre os produtos.'], ['Escolha', 'Encontre a opção que faz sentido para o seu uso.']].map(([t, d], i) => `<li><i>${i + 1}</i><div><b>${t}</b><small>${d}</small></div></li>`).join('')}</ol><a class="hc-link" href="/como-funciona/#metodologia">Nossa metodologia ${ico('seta')}</a></div></section>
  ${GV.length ? `<section class="hc-sec"><div class="wrap"><div class="hc-h"><h2>Antes de comprar</h2><a class="hc-link" href="/guias/">Todos os guias ${ico('seta')}</a></div>
    <div class="hc-guias" style="--gn:${GV.length}">${GV.map(g => `<a class="hc-guia" href="${g.u}"><span class="hc-gimg${g.ctx ? '' : ' prod'}"><img src="${g.img}" alt="" loading="lazy" width="760" height="507"></span><b>${esc(g.t)}</b></a>`).join('')}</div></div></section>` : ''}
  <section class="hc-trust"><div class="wrap"><ul>${[[`${fmt(total)} modelos`, 'comparados com dados verificáveis'], ['Independente', 'comissão não muda a ordem'], ['Fontes oficiais', 'Inmetro e fichas dos fabricantes'], ['Preço só confirmado', 'com loja e horário']].map(([b, t]) => `<li>${ico('check')}<span><b>${b}</b> ${t}</span></li>`).join('')}</ul>
    <p>O Qual Levar cresce categoria por categoria, sempre com a mesma metodologia. <a href="/como-funciona/">Como avaliamos ${ico('seta')}</a></p></div></section>
  <script>(function(){var b=document.body,h=document.querySelector('.hc-busca');if(h&&innerWidth<420)h.querySelector('input').placeholder='Produto ou necessidade';if('IntersectionObserver'in window&&h)new IntersectionObserver(function(e){b.classList.toggle('hc-rolou',!e[0].isIntersecting)},{rootMargin:'-64px 0px 0px 0px'}).observe(h);document.querySelectorAll('.hc-abas button').forEach(function(x){x.onclick=function(){var a=x.dataset.a;document.querySelectorAll('.hc-abas button').forEach(function(y){y.setAttribute('aria-selected',y===x)});document.querySelectorAll('.hc-cat').forEach(function(c){c.hidden=!(a==='todas'||c.dataset.u===a)})}})})();</script>`;
  page({ path: '', title: 'Qual Levar: comprar bem é saber escolher', desc: `Entenda o que você precisa, compare tecnologias, características e preços e encontre o produto certo. ${ativos.filter(c => !c.recorte).map(c => c.nome).join(', ')} comparados com dados oficiais.`,
    jsonld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Qual Levar', url: site.url + '/', potentialAction: { '@type': 'SearchAction', target: `${site.url}/buscar/?q={q}`, 'query-input': 'required name=q' } }],
    extraHead: `<script>(function(){var h=location.hash;if(!h)return;var m={'#ar-condicionado':'/ar-condicionado/','#ranking':'/ar-condicionado/','#comparar':'/comparar/','#metodologia':'/como-funciona/','#ofertas':'/ofertas/'};if(h.indexOf('#p-')===0)location.replace('/ar-condicionado/'+h.slice(3)+'/');else if(m[h])location.replace(m[h]);})();</script><link rel="preload" as="image" href="${FOTO_CAT_D(ativos[0]?.f || 'tv')}">`,
    cls: 'home hc', body });
}

page({ path: 'buscar/', index: false, title: 'Buscar | Qual Levar', desc: 'Busque produtos, marcas e modelos.', body: `<section class="sec"><div class="wrap"><h1>Buscar</h1><form class="searchbig" role="search" action="/buscar/" method="get">${ico('lupa')}<input name="q" type="search" placeholder="Produto, marca ou modelo" aria-label="Buscar" autocomplete="off"><button class="btn" type="submit">Buscar</button></form><div id="resultados" aria-live="polite" style="margin-top:20px"></div></div></section>` });
page({ path: 'comparar/', index: false, title: 'Comparar produtos | Qual Levar', desc: 'Compare modelos lado a lado.', body: `<section class="sec"><div class="wrap"><h1>Comparar</h1><div id="comparacao" aria-live="polite" style="margin-top:16px"><div class="empty"><p><b>Nenhum produto na comparação ainda.</b></p><p>Use o botão “+ Comparar” nas listas ou nas páginas de produto (até 4, da mesma categoria) e volte aqui.</p><p>${pub.map(c => `<a class="pill" href="/${c.id}/">${esc(c.nome)}</a>`).join(' ')}</p></div></div></div></section>` });
page({ path: 'ofertas/', title: 'Ofertas | Qual Levar', desc: 'Ofertas verificadas de produtos que valem a pena.', body: `<section class="sec"><div class="wrap art"><h1>Ofertas</h1><p class="lead">Aqui aparecerão quedas reais de preço dos modelos mais bem colocados, sempre com loja, data e link para o produto exato.</p><div class="callout">${ico('info')}<p>Ainda não exibimos preços: eles dependem das integrações oficiais com as lojas parceiras. Não mostramos preço estimado nem desconto que não possamos comprovar.</p></div></div></section>` });
page({ path: 'como-funciona/', title: 'Como o Qual Levar avalia produtos | Qual Levar', desc: 'Critérios por categoria, origem de cada dado, classificações, verificações de qualidade e transparência sobre afiliados.', body: `<section class="hero slim"><div class="wrap"><h1>Como avaliamos</h1><p class="lead">Começamos pelo que decide a compra, não pelos dados que temos. Para cada critério, dizemos de onde vem a informação (Inmetro, ficha do fabricante, cálculo nosso) ou que ela ainda falta.</p></div></section>
  <section class="sec"><div class="wrap art"><h2>Princípios</h2><ul class="ok-l">${['Não atribuímos notas de qualidade, desempenho ou durabilidade sem evidência.', 'Cada classificação usa um critério só, explicado, e diz o que não mede.', 'Separamos dado oficial, informação declarada pelo fabricante e cálculo nosso.', 'Produtos com dados incompletos ou incoerentes não entram nas recomendações.', 'A comissão das lojas nunca altera a ordem.', 'Não testamos produtos fisicamente e não apresentamos avaliação como se tivéssemos testado.'].map(t => `<li>${ico('check')}<span>${t}</span></li>`).join('')}</ul>
  <h2 id="metodologia" style="margin-top:32px">De onde vem cada informação</h2><div class="orig">${Object.entries(ORIGENS).map(([k, o]) => `<div>${origemTag(k)}<p>${esc(o.texto)}</p></div>`).join('')}</div></div></section>
  ${[...porCat.values()].map(({ c, m, atr }) => `<section class="sec soft" id="${c.id}"><div class="wrap art"><h2>${esc(c.nome)}</h2>
    <div class="scroll"><table class="cmp"><thead><tr><th>Critério</th><th>Peso na decisão</th><th>Origem do dado</th></tr></thead><tbody>${m.criterios.map(k => `<tr><td><b>${esc(k.nome)}</b><br><span class="fine">${esc(k.porque)}</span></td><td>${PESO[k.peso]}</td><td>${origemTag(k.origem)}</td></tr>`).join('')}</tbody></table></div>
    <h3 style="margin-top:20px">Classificações publicadas</h3><ul>${m.rankings.map(r => `<li><b>${esc(r.titulo)}:</b> ${esc(r.explica)}</li>`).join('')}</ul>
    <h3>Ainda não publicadas</h3><ul>${m.bloqueados.map(b => `<li><b>${esc(b.titulo)}:</b> ${esc(b.motivo)}</li>`).join('')}</ul>
    <p class="fine">Fonte: ${esc(c.config.fontes[0].nome)}, coleta de ${esc(c.config.fontes[0].coletado_em)}.</p>
    ${FAB[c.id] ? `<h3>Fichas dos fabricantes</h3><p>${esc(FAB[c.id].metodo)}</p><ul>${FAB[c.id].fontes.map(f => `<li><a href="${esc(f.site)}" rel="nofollow noopener">${esc(f.nome)}</a>: ${FAB[c.id].series.filter(x => x.marca === f.marca).length} séries, consulta em ${esc(FAB[c.id].coletado_em)}</li>`).join('')}</ul><p class="fine">Quando o texto do registro do Inmetro e a ficha do fabricante divergem, mostramos a ficha e registramos a divergência no relatório de qualidade.</p>` : ''}</div></section>`).join('')}
  <section class="sec"><div class="wrap art"><h2>Verificações automáticas</h2><ul><li>Só entram registros ativos e dentro da validade no Inmetro, lidos do arquivo oficial sem interpretação.</li><li>Campos obrigatórios, faixas válidas e coerência entre números.</li><li>O mesmo modelo registrado mais de uma vez vira um só, valendo o registro mais recente.</li><li>Uma categoria só vai ao ar com pelo menos 40 modelos recomendáveis de 8 marcas, fonte com menos de 120 dias e poucas incoerências.</li><li>Os dados são atualizados automaticamente toda semana.</li></ul>
  <h2 style="margin-top:28px" id="lojas">Lojas e afiliados</h2><p>Os botões de loja abrem a busca da loja e podem ser links de afiliado: se você comprar, a loja pode nos pagar uma comissão, sem custo extra. Preços só aparecerão quando vierem da integração oficial da loja, com data.</p></div></section>` });
page({ path: 'favoritos/', index: false, title: 'Seus favoritos | Qual Levar', desc: 'Produtos que você salvou neste navegador.', body: `<section class="sec"><div class="wrap">${migalhas([['Início', ''], ['Favoritos', 'favoritos/']])}<h1>Seus favoritos</h1><p class="lead">Ficam guardados neste navegador, sem cadastro. Use para voltar aos modelos que você está considerando e comparar.</p><div data-favoritos><p class="fine">Carregando…</p></div></div></section>` });
// Páginas institucionais (rodapé)
const inst = (path, title, desc, h1, html) => page({ path, title: `${title} | Qual Levar`, desc, body: `<section class="sec"><div class="wrap art">${migalhas([['Início', ''], [h1, path]])}<h1>${h1}</h1>${html}</div></section>` });
inst('sobre/', 'Sobre', 'O que é o Qual Levar e como ajudamos você a decidir uma compra.', 'Sobre o Qual Levar', `<p class="lead"><b>Na dúvida, compare.</b> O Qual Levar ajuda você a decidir o que comprar antes de olhar o preço.</p>
<p>Explicamos as diferenças entre tecnologias e tipos de produto, mostramos o que vale a pena para o seu uso e o que é só marketing, e comparamos modelos com dados verificáveis: registros oficiais (Inmetro, Procel) e fichas técnicas dos fabricantes.</p>
<p>Depois da escolha, indicamos onde comprar o modelo exato. Não somos uma loja e não vendemos produtos.</p>
<h2>Nossos princípios</h2><ul><li>Recomendação por critério técnico e pelo seu uso, nunca por comissão.</li><li>Preço só quando confirmado pela loja, com a data da verificação.</li><li>Nada de especificação, nota ou avaliação inventada.</li><li>Fotos de produto apenas do modelo exato, de fontes autorizadas.</li></ul>
<p><a href="/como-funciona/">Veja como avaliamos →</a></p>`);
inst('transparencia/', 'Links de afiliados', 'Como o Qual Levar se remunera e por que a comissão não muda as recomendações.', 'Links de afiliados e transparência', `<p class="lead">O Qual Levar é gratuito para você. Parte dos links leva a lojas parceiras, e podemos receber uma comissão quando você compra por eles, sem custo extra.</p>
<h2>A comissão não muda a ordem</h2><p>A classificação dos produtos é calculada só com critérios técnicos e com as respostas que você dá. O valor da comissão não entra no cálculo. Um teste automático do sistema compara a ordem com e sem comissão e impede a publicação se houver qualquer diferença.</p>
<h2>Como identificamos as lojas</h2><p>Só chamamos uma loja de parceira quando há um programa de afiliados ativo. Quando ainda não há oferta confirmada do modelo exato, mostramos um link de busca na loja e avisamos que é uma busca.</p>
<h2>Preços</h2><p>Mostramos preço apenas quando ele vem da loja (catálogo oficial do programa de afiliados), sempre com a data da verificação. Preço e disponibilidade podem mudar: confira na loja antes de comprar.</p>`);
inst('termos/', 'Termos de uso', 'Condições de uso do Qual Levar.', 'Termos de uso', `<p class="lead">Ao usar o Qual Levar, você concorda com estas condições.</p>
<h2>O que oferecemos</h2><p>Informação para apoiar a sua decisão de compra: explicações, comparações e indicação de lojas. A decisão e a compra são suas, feitas diretamente na loja escolhida, que é responsável pela venda, entrega, garantia e atendimento.</p>
<h2>Dados e precisão</h2><p>Usamos fontes oficiais e fichas dos fabricantes e indicamos a origem de cada dado. Erros podem acontecer e informações podem mudar; confira as especificações e o preço na loja antes de comprar. Se encontrar um erro, avise pelo contato.</p>
<h2>Conteúdo</h2><p>Textos, metodologia e marca são do Qual Levar. Nomes, marcas e fotos de produtos pertencem aos respectivos fabricantes e são usados para identificação.</p>
<h2>Saúde e bem-estar</h2><p>Conteúdos sobre suplementos e esporte comparam produtos e informações declaradas. Não são recomendação médica ou nutricional; procure um profissional de saúde.</p>
<p>Veja também a <a href="/privacidade/">política de privacidade</a> e a <a href="/transparencia/">política de links de afiliados</a>.</p>`);
inst('contato/', 'Contato', 'Fale com o Qual Levar.', 'Contato', `<p class="lead">Encontrou um erro, tem uma sugestão de categoria ou quer falar com a gente?</p>
<p>Fale pelo Instagram <a href="https://www.instagram.com/qualevar/" rel="me noopener" target="_blank">@qualevar</a>, por mensagem direta. Respondemos por lá.</p>
<p>Correções de dados de produto são analisadas e, quando confirmadas na fonte oficial, aplicadas na próxima atualização do site.</p>`);
page({ path: 'privacidade/', title: 'Privacidade | Qual Levar', desc: 'Como o Qual Levar trata dados de visitantes.', body: `<section class="sec"><div class="wrap art"><h1>Privacidade</h1>
  <p>O Qual Levar não pede cadastro e não usa cookies de publicidade. A contagem básica de visitas é feita pelo Cloudflare Web Analytics, sem cookies e sem identificar ninguém.</p>
  <p><b>Google Analytics, só com o seu aceite.</b> Se você aceitar no aviso de cookies, usamos o Google Analytics 4 para entender quais páginas, buscas e comparações ajudam, sem sinais de publicidade e sem personalização de anúncios. Recusando, nada do Google é carregado. Para mudar a escolha, <button type="button" class="lnk" onclick="try{localStorage.removeItem('ql_consent_v1')}catch(e){};location.reload()">clique aqui</button>.</p>
  <p>Ao clicar em um botão de loja, registramos de forma agregada a loja, o produto, a página e a origem da visita (por exemplo, "instagram"), sem identificar você, para medir quais conteúdos levam a compras.</p>
  <p>Respostas do assistente, a lista de comparação e a tarifa de energia ficam só no seu navegador. Ao clicar em uma loja, você sai do Qual Levar e passa a seguir a política de privacidade da loja.</p>
  <p>Dúvidas sobre dados pessoais: use o contato indicado nesta página assim que o canal de atendimento for publicado.</p></div></section>` });
fs.writeFileSync('site/404.html', fs.readFileSync('site/ofertas/index.html', 'utf8').replace(/<main id="conteudo">[\s\S]*<\/main>/, `<main id="conteudo"><section class="sec"><div class="wrap art"><h1>Página não encontrada</h1><p class="lead">O endereço pode ter mudado. Busque o produto ou escolha uma categoria.</p><form class="searchbig" role="search" action="/buscar/" method="get">${ico('lupa')}<input name="q" type="search" placeholder="Produto, marca ou modelo" aria-label="Buscar"><button class="btn" type="submit">Buscar</button></form><p style="margin-top:16px">${pub.map(c => `<a class="pill" href="/${c.id}/">${esc(c.nome)}</a>`).join(' ')}</p></div></section></main>`).replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="x-canonical"').replace(/<title>[^<]*<\/title>/, '<title>Página não encontrada | Qual Levar</title>'));

fs.writeFileSync('site/_redirects', redirects.join('\n') + '\n');
fs.writeFileSync('site/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync('site/robots.txt', `User-agent: *\nAllow: /\nDisallow: /buscar/\nDisallow: /comparar/\nDisallow: /ir\nSitemap: ${site.url}/sitemap.xml\n`);
// Artes das redes sociais: servidas em /social/ para que as APIs oficiais (Instagram, Facebook, Pinterest) busquem as mídias por URL pública.
if (fs.existsSync('content/social')) { const LIM_PAGES = 24 * 1024 * 1024; const foraDoSite = [];
  // Material interno (referências do CMO, originais, pacotes .zip) não vai para o site; nenhum arquivo acima do limite do Cloudflare Pages (25 MiB) é copiado.
  fs.cpSync('content/social', 'site/social', { recursive: true, filter: (src) => {
    const rel = src.replace(/\\/g, '/').replace(/^content\/social\/?/, '');
    if (/^referencias-site(\/|$)/.test(rel) || /(^|\/)originais_cmo(\/|$)/.test(rel) || /\.zip$/i.test(rel)) { if (rel) foraDoSite.push(rel); return false; }
    const st = fs.statSync(src); if (st.isFile() && st.size > LIM_PAGES) { foraDoSite.push(rel + ' (' + st.size + ' bytes)'); return false; }
    return true; } });
  if (foraDoSite.length) console.log('social: mantidos fora do site: ' + foraDoSite.join(', ')); fs.appendFileSync('site/_headers', '/social/*\n  X-Robots-Tag: noindex\n  Access-Control-Allow-Origin: *\n'); }
{ const LIM = 25 * 1024 * 1024; let qtd = 0; const grandes = [];
  const andar = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) andar(p); else { qtd++; const s = fs.statSync(p).size; if (s >= LIM) grandes.push(p + ' (' + s + ' bytes)'); } } };
  andar('site');
  if (grandes.length) { console.error('ERRO: arquivos acima do limite de 25 MiB do Cloudflare Pages: ' + grandes.join(', ')); process.exit(1); }
  if (qtd > 19000) { console.error('ERRO: ' + qtd + ' arquivos em site/ (limite do plano gratuito: 20.000)'); process.exit(1); }
  fs.writeFileSync('site/versao.json', JSON.stringify({ commit: process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || null, gerado_em: new Date().toISOString(), arquivos: qtd }) + '\n');
  console.log('site: ' + qtd + ' arquivos; maior limite respeitado'); }
console.log(`estáticas: ${urls.length} URLs indexáveis no sitemap; ${pub.length} categorias publicadas; ${GUIAS.length} guias`);
await import('./cobertura.mjs'); // indicador interno de cobertura (fotos, preços, links)
await import('./propostas.mjs'); // propostas de homepage para aprovação (noindex, fora do sitemap)
await import('./proposta-d.mjs');
