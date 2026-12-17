// Relatório comercial automático (roda no workflow de ofertas, depois do build).
// Indicadores de cobertura, motivos de descarte e de não vínculo, links quebrados, variações de preço e alertas.
// Saídas: ops/comercial.md, data/ofertas/comercial-historico.csv, data/ofertas/comercial-precos.json e
// ops/alerta-comercial.txt (vazio quando está tudo normal).
import fs from 'node:fs';

const ler = (f, d = null) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const fmt = n => Number(n).toLocaleString('pt-BR');
const pct = (a, b) => (b ? Math.round(a / b * 1000) / 10 : 0).toLocaleString('pt-BR') + '%';
const hoje = new Date().toISOString().slice(0, 16) + 'Z';

const cat = ler('build/catalog.json');
const cas = ler('build/casamento.json', { decisoes: [], total: 0, frescas: 0 });
const desc = ler('data/ofertas/lomadee-descartes.json', { brutos: 0, validas: 0, motivos: {} });
const pub = (cat?.categorias || []).filter(c => c.status === 'publicado' && c.config);
const prods = (cat?.produtos || []).filter(p => pub.some(c => c.id === p.categoria));
const alertas = [];

// 1. Coleta e vínculo
const dec = cas.decisoes;
const vinc = dec.filter(d => d.produto), naoVinc = dec.filter(d => !d.produto);
const porFonte = {}; for (const d of dec) { const f = porFonte[d.fonte] ||= { ofertas: 0, vinc: 0 }; f.ofertas++; if (d.produto) f.vinc++; }
const motivosNV = {}; for (const d of naoVinc) motivosNV[d.motivo] = (motivosNV[d.motivo] || 0) + 1;

// 2. Cobertura por categoria (produtos recomendáveis com pelo menos uma oferta)
const cobertura = pub.map(c => {
  const ps = prods.filter(p => p.categoria === c.id), rec = ps.filter(p => p.recomendavel);
  const com = ps.filter(p => p.ofertas?.length), recCom = rec.filter(p => p.ofertas?.length);
  return { id: c.id, nome: c.nome, produtos: ps.length, rec: rec.length, com: com.length, recCom: recCom.length, multi: com.filter(p => p.ofertas.length > 1).length, exibidas: com.reduce((a, p) => a + p.ofertas.length, 0) };
});
const tot = cobertura.reduce((a, c) => ({ produtos: a.produtos + c.produtos, rec: a.rec + c.rec, com: a.com + c.com, recCom: a.recCom + c.recCom, multi: a.multi + c.multi, exibidas: a.exibidas + c.exibidas }), { produtos: 0, rec: 0, com: 0, recCom: 0, multi: 0, exibidas: 0 });

// 3. Histórico e queda anormal de cobertura
const H = 'data/ofertas/comercial-historico.csv';
const hist = fs.existsSync(H) ? fs.readFileSync(H, 'utf8').trim().split('\n').slice(1).map(l => l.split(',')) : [];
const ult = hist.slice(-5).map(r => Number(r[3])).filter(Number.isFinite);
const ref = ult.length ? ult.sort((a, b) => a - b)[ult.length >> 1] : 0;
if (ref >= 20 && tot.com < ref * 0.6) alertas.push(`Queda anormal de cobertura: ${tot.com} produtos com oferta contra mediana de ${ref} nas últimas coletas.`);
if (desc.alerta) alertas.push(`Lomadee: ${desc.alerta}.`);
if (!cas.frescas) alertas.push('Nenhuma oferta recente (menos de 3 dias) chegou ao build.');
fs.writeFileSync(H, (hist.length ? '' : 'data,ofertas_coletadas,ofertas_vinculadas,produtos_com_oferta,produtos_multiloja,ofertas_exibidas\n') +
  (fs.existsSync(H) ? fs.readFileSync(H, 'utf8') : '') + [hoje, cas.frescas, vinc.length, tot.com, tot.multi, tot.exibidas].join(',') + '\n');

// 4. Variações relevantes de preço (por produto e loja, contra a coleta anterior)
const P = 'data/ofertas/comercial-precos.json', antes = ler(P, {}), agora = {};
const variacoes = [];
for (const p of prods) for (const o of p.ofertas || []) {
  const k = `${p.id}|${o.loja}`; agora[k] = o.preco;
  if (antes[k] && Math.abs(o.preco - antes[k]) / antes[k] >= 0.15) variacoes.push({ p, o, de: antes[k] });
}
fs.writeFileSync(P, JSON.stringify(agora));

// 5. Links: amostra de destinos finais nas lojas (sem passar pelo redirecionador para não gerar clique falso)
const destino = u => { try { const x = new URL(u); return x.hostname.endsWith('lmdee.link') ? x.searchParams.get('url') : u; } catch { return null; } };
const amostra = prods.flatMap(p => (p.ofertas || []).map(o => ({ p, o, url: destino(o.url) }))).filter(x => x.url).sort(() => Math.random() - 0.5).slice(0, 25);
const quebrados = [];
for (const x of amostra) {
  try {
    const r = await fetch(x.url, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; QualLevarBot/1.0; +https://qualevar.com.br/sobre/)' } });
    if (r.status === 404 || r.status === 410) quebrados.push({ ...x, status: r.status });
    else if (r.ok) { const h = await r.text(); if (/produto indispon[ií]vel|esgotado|avise-me quando chegar/i.test(h) && !/"availability"\s*:\s*"[^"]*InStock/i.test(h)) quebrados.push({ ...x, status: 'indisponível' }); }
  } catch { /* falha de rede não conta como link quebrado */ }
  await new Promise(r => setTimeout(r, 800));
}
if (amostra.length >= 10 && quebrados.length / amostra.length > 0.3) alertas.push(`${quebrados.length} de ${amostra.length} links da amostra quebrados ou indisponíveis.`);

// 6. Relatório
const L = [];
L.push(`# Relatório comercial\n\nGerado em ${hoje} pelo workflow de ofertas. Nada aqui é manual: a coleta roda 3 vezes ao dia.\n`);
if (alertas.length) L.push('## ⚠ Alertas\n\n' + alertas.map(a => `- ${a}`).join('\n') + '\n');
L.push('## Indicadores\n');
L.push('| Indicador | Valor |\n| --- | --- |');
L.push(`| Ofertas coletadas na Lomadee (brutas, antes dos filtros) | ${fmt(desc.brutos || 0)} |`);
L.push(`| Ofertas válidas da Lomadee (aparelho completo, loja do programa, preço coerente) | ${fmt(desc.validas || 0)} |`);
L.push(`| Ofertas recentes de todas as fontes no build | ${fmt(cas.frescas)} |`);
L.push(`| Ofertas vinculadas a um produto do catálogo | ${fmt(vinc.length)} (${pct(vinc.length, dec.length)}) |`);
L.push(`| Produtos únicos com pelo menos uma oferta | ${fmt(tot.com)} de ${fmt(tot.produtos)} (${pct(tot.com, tot.produtos)}) |`);
L.push(`| Produtos recomendáveis com oferta | ${fmt(tot.recCom)} de ${fmt(tot.rec)} (${pct(tot.recCom, tot.rec)}) |`);
L.push(`| Produtos com ofertas de mais de uma loja | ${fmt(tot.multi)} |`);
L.push(`| Ofertas exibidas no site (uma por loja e produto) | ${fmt(tot.exibidas)} |`);
L.push('\n## Cobertura por categoria\n\n| Categoria | Produtos | Com oferta | Cobertura | Recomendáveis com oferta | Mais de uma loja |\n| --- | --- | --- | --- | --- | --- |');
for (const c of cobertura) L.push(`| ${c.nome} | ${fmt(c.produtos)} | ${fmt(c.com)} | ${pct(c.com, c.produtos)} | ${fmt(c.recCom)} de ${fmt(c.rec)} | ${fmt(c.multi)} |`);
L.push('\n## Por fonte\n\n| Fonte | Ofertas no build | Vinculadas |\n| --- | --- | --- |');
for (const [f, v] of Object.entries(porFonte)) L.push(`| ${f} | ${fmt(v.ofertas)} | ${fmt(v.vinc)} (${pct(v.vinc, v.ofertas)}) |`);
L.push('\n## Descartes na coleta da Lomadee\n\n| Motivo | Ofertas |\n| --- | --- |');
for (const [m, n] of Object.entries(desc.motivos || {})) L.push(`| ${m} | ${fmt(n)} |`);
L.push('\n## Ofertas válidas que não foram vinculadas, por motivo\n\n| Motivo | Ofertas |\n| --- | --- |');
for (const [m, n] of Object.entries(motivosNV).sort((a, b) => b[1] - a[1])) L.push(`| ${m} | ${fmt(n)} |`);
L.push('\n### Exemplos de não vínculo (para revisar regras)\n');
for (const [m] of Object.entries(motivosNV).sort((a, b) => b[1] - a[1]).slice(0, 6)) {
  L.push(`**${m}**\n`); for (const d of naoVinc.filter(d => d.motivo === m).slice(0, 5)) L.push(`- ${d.categoria || '?'} · ${d.loja} · ${d.nome.slice(0, 110)} · R$ ${fmt(d.preco)}`); L.push('');
}
L.push('### Amostra de vínculos (conferência manual)\n');
for (const d of vinc.sort(() => Math.random() - 0.5).slice(0, 15)) { const p = prods.find(x => x.id === d.produto); L.push(`- ${d.metodo} · ${d.nome.slice(0, 90)} → ${p ? `${p.marca} ${p.modelo_ui}` : d.produto}`); }
L.push(`\n## Links\n\nAmostra de ${amostra.length} destinos verificados; ${quebrados.length} quebrados ou indisponíveis.`);
for (const q of quebrados) L.push(`- ${q.status} · ${q.o.loja} · ${q.p.marca} ${q.p.modelo_ui} · ${q.url.split('?')[0]}`);
L.push(`\n## Variações de preço de 15% ou mais desde a coleta anterior: ${variacoes.length}\n`);
for (const v of variacoes.slice(0, 20)) L.push(`- ${v.p.marca} ${v.p.modelo_ui} · ${v.o.loja}: R$ ${fmt(v.de)} → R$ ${fmt(v.o.preco)}`);
L.push('\n## Cliques e comissões\n\nCliques de saída ficam na tabela `cliques` do D1 (função /ir), com loja, produto, categoria, página e origem. Comissões e conversões aparecem nos painéis de cada rede (Lomadee: subid `mdasc` = origem|produto; Awin: `clickref`; Amazon: tag `qualevar-20`).');
fs.mkdirSync('ops', { recursive: true });
fs.writeFileSync('ops/comercial.md', L.join('\n') + '\n');
fs.writeFileSync('ops/alerta-comercial.txt', alertas.join('\n'));
console.log(L.slice(0, 30).join('\n'));
if (alertas.length) console.log('\nALERTAS:\n' + alertas.join('\n'));
