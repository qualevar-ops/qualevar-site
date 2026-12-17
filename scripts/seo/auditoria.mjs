// Rotina de SEO independente (workflow "seo"): audita o site publicado, avisa o IndexNow (Bing, Yandex, Seznam…)
// sobre URLs novas ou alteradas e registra a evolução. Não depende de Instagram, ofertas ou Wellness.
// Só leitura do site público; nenhuma credencial (a chave do IndexNow é pública por definição do protocolo).
import fs from 'node:fs';

const SITE = process.env.SITE_URL || 'https://qualevar.com.br';
const CHAVE = process.env.INDEXNOW_KEY || '';
const LIMITE = Number(process.env.SEO_LIMITE || 250);
const ESTADO = 'ops/seo-estado.json';
const agora = new Date();
const anterior = (() => { try { return JSON.parse(fs.readFileSync(ESTADO, 'utf8')); } catch { return { lastmod: {}, historico: [] }; } })();

const get = async (u, init) => { try { const r = await fetch(u, { redirect: 'manual', ...init, headers: { 'user-agent': 'QualLevarSEO/1.0 (+https://qualevar.com.br)', ...(init?.headers || {}) } }); return { status: r.status, loc: r.headers.get('location'), txt: init?.method === 'HEAD' ? '' : await r.text() }; } catch (e) { return { status: 0, erro: e.message, txt: '' }; } };
const tag = (html, re) => (html.match(re) || [])[1]?.trim() || null;

const alertas = [], linhas = [];
const sm = await get(`${SITE}/sitemap.xml`);
if (sm.status !== 200) { alertas.push(`sitemap.xml indisponível (HTTP ${sm.status})`); }
const urls = [...sm.txt.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({ loc: tag(m[1], /<loc>([^<]+)<\/loc>/), lastmod: tag(m[1], /<lastmod>([^<]+)<\/lastmod>/) })).filter((u) => u.loc);
linhas.push(`- URLs no sitemap: ${urls.length}`);

// Amostra rotativa: a cada dia uma fatia diferente, para cobrir o site inteiro ao longo da semana.
const dia = Math.floor(agora / 86400000), ini = urls.length ? (dia * LIMITE) % urls.length : 0;
const amostra = [...urls.slice(ini), ...urls.slice(0, ini)].slice(0, LIMITE);
const problemas = {}; const marca = (k, u) => { (problemas[k] ||= []).push(u); };
const internos = new Set();
for (const { loc } of amostra) {
  const r = await get(loc);
  if (r.status !== 200) { marca(`HTTP ${r.status}${r.loc ? ' (redireciona)' : ''}`, loc); continue; }
  const h = r.txt;
  const titulo = tag(h, /<title[^>]*>([^<]*)<\/title>/i), desc = tag(h, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i);
  const canon = tag(h, /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i), robots = tag(h, /<meta[^>]+name=["']robots["'][^>]+content=["']([^"']*)/i);
  const h1 = (h.match(/<h1[\s>]/gi) || []).length;
  if (!titulo) marca('sem <title>', loc); else if (titulo.length < 25 || titulo.length > 65) marca('título fora de 25–65 caracteres', loc);
  if (!desc) marca('sem meta description', loc); else if (desc.length < 70 || desc.length > 160) marca('description fora de 70–160 caracteres', loc);
  if (!canon) marca('sem canonical', loc); else if (canon.replace(/\/$/, '') !== loc.replace(/\/$/, '')) marca('canonical aponta para outra URL', loc);
  if (robots && /noindex/i.test(robots)) marca('noindex numa URL do sitemap', loc);
  if (h1 !== 1) marca(h1 ? 'mais de um <h1>' : 'sem <h1>', loc);
  if (!/application\/ld\+json/i.test(h)) marca('sem dados estruturados (JSON-LD)', loc);
  if (!/<html[^>]+lang=["']pt/i.test(h)) marca('sem lang="pt-BR"', loc);
  for (const m of h.matchAll(/href=["'](\/[^"'#?]*)["']/g)) if (internos.size < 400) internos.add(SITE + m[1]);
}
let quebrados = 0;
for (const u of internos) { const r = await get(u, { method: 'HEAD' }); if (r.status >= 400 || r.status === 0) { quebrados++; marca('link interno quebrado', u); } }
linhas.push(`- Páginas auditadas hoje: ${amostra.length}; links internos verificados: ${internos.size} (${quebrados} quebrados)`);

const erros = amostra.length ? (Object.entries(problemas).filter(([k]) => /^HTTP/.test(k)).reduce((s, [, v]) => s + v.length, 0) / amostra.length) : 0;
if (erros > 0.05) alertas.push(`${Math.round(erros * 100)}% das páginas do sitemap não respondem 200`);
if ((problemas['noindex numa URL do sitemap'] || []).length) alertas.push(`${problemas['noindex numa URL do sitemap'].length} URL(s) do sitemap com noindex`);

// IndexNow: só URLs novas ou com lastmod alterado desde a última rodada (no máximo 10.000 por envio).
const novos = urls.filter((u) => anterior.lastmod[u.loc] !== (u.lastmod || 'sem'));
let indexnow = 'sem chave configurada', enviado = false;
if (CHAVE && novos.length) {
  const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(SITE).host, key: CHAVE, keyLocation: `${SITE}/${CHAVE}.txt`, urlList: novos.slice(0, 10000).map((u) => u.loc) }) }).catch((e) => ({ status: 0, statusText: e.message }));
  const motivo = r.text ? (await r.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200) : (r.statusText || '');
  enviado = [200, 202].includes(r.status);
  // Diagnóstico do 403/422: a chave publicada precisa ser lida pelo IndexNow no mesmo host.
  const arq = await get(`${SITE}/${CHAVE}.txt`);
  const conteudo = arq.status === 200 ? String(arq.txt || '').trim() : '';
  indexnow = `${novos.length} URL(s) enviadas, HTTP ${r.status}${motivo ? ` (${motivo})` : ''}; arquivo da chave: HTTP ${arq.status}${conteudo === CHAVE ? ', conteúdo confere' : ', conteúdo NÃO confere'}`;
  if (!enviado) alertas.push(`IndexNow recusou o envio (HTTP ${r.status}); as URLs ficam pendentes e serão reenviadas na próxima rodada`);
} else if (CHAVE) indexnow = 'nenhuma URL nova ou alterada';
linhas.push(`- IndexNow: ${indexnow}`);

const resumo = Object.fromEntries(Object.entries(problemas).map(([k, v]) => [k, v.length]));
const hist = [...(anterior.historico || []), { data: agora.toISOString().slice(0, 10), urls: urls.length, auditadas: amostra.length, ...resumo }].slice(-60);
fs.mkdirSync('ops', { recursive: true });
// Só marca como enviadas as URLs que o IndexNow aceitou; recusa = reenvio na próxima rodada.
const lm = enviado || !CHAVE ? Object.fromEntries(urls.map((u) => [u.loc, u.lastmod || 'sem'])) : anterior.lastmod || {};
fs.writeFileSync(ESTADO, JSON.stringify({ lastmod: lm, historico: hist }, null, 1));
const rel = [`# SEO: auditoria diária`, '', `Rodada de ${agora.toISOString()} (rotina independente; não depende das demais frentes).`, '', ...linhas, '', '## Problemas encontrados (amostra do dia)', '',
  ...(Object.keys(problemas).length ? Object.entries(problemas).sort((a, b) => b[1].length - a[1].length).map(([k, v]) => `- **${k}**: ${v.length} — ex.: ${v.slice(0, 3).join(', ')}`) : ['- nenhum']),
  '', '## Evolução (últimas rodadas)', '', '| Data | URLs | Auditadas | Problemas |', '|---|---|---|---|',
  ...hist.slice(-10).map((x) => `| ${x.data} | ${x.urls} | ${x.auditadas} | ${Object.entries(x).filter(([k]) => !['data', 'urls', 'auditadas'].includes(k)).reduce((s, [, v]) => s + v, 0)} |`),
  '', '## Alertas', '', ...(alertas.length ? alertas.map((a) => `- ${a}`) : ['- nenhum'])].join('\n') + '\n';
fs.writeFileSync('ops/seo.md', rel);
fs.writeFileSync('/tmp/alertas-seo.txt', alertas.join('\n'));
console.log(rel);
