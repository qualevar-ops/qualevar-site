// Indicador interno de cobertura do catálogo: fotos reais (por categoria, marca e fonte), preços confirmados
// e links diretos de loja. Gera /painel/cobertura/ (fora do Google) e /assets/dados/cobertura.json.
//   node scripts/cobertura.mjs   (depois do build-site e do build-static)
import fs from 'node:fs';
const cat = JSON.parse(fs.readFileSync('build/catalog.json', 'utf8'));
const pub = new Set((cat.categorias || []).filter(c => c.status === 'publicado').map(c => c.id));
const ps = cat.produtos.filter(p => !p.bloqueado);
const pct = (a, b) => b ? Math.round(1000 * a / b) / 10 : 0;
const fonteDe = p => !p.imagem ? 'sem foto' : /icecat/i.test(p.imagem_fonte || '') ? 'Open Icecat' : (p.imagem_fonte || 'anúncio de loja parceira').replace(/^Anúncio oficial /, 'Loja: ');
const grupo = (chave) => { const m = new Map(); for (const p of ps) { const k = chave(p); const g = m.get(k) || { n: 0, foto: 0, preco: 0, link: 0 }; g.n++; if (p.imagem) g.foto++; if (p.preco_min) g.preco++; if (p.ofertas?.length) g.link++; m.set(k, g); } return [...m.entries()].sort((a, b) => b[1].n - a[1].n); };
const porCat = grupo(p => p.categoria), porMarca = grupo(p => `${p.categoria} · ${p.marca}`), porFonte = grupo(fonteDe);
const tot = { produtos: ps.length, foto: ps.filter(p => p.imagem).length, preco: ps.filter(p => p.preco_min).length, link_direto: ps.filter(p => p.ofertas?.length).length };
const out = { gerado_em: new Date().toISOString(), total: { ...tot, pct_foto: pct(tot.foto, tot.produtos), pct_preco: pct(tot.preco, tot.produtos), pct_link_direto: pct(tot.link_direto, tot.produtos) },
  por_categoria: Object.fromEntries(porCat.map(([k, g]) => [k, { ...g, publicada: pub.has(k), pct_foto: pct(g.foto, g.n), pct_preco: pct(g.preco, g.n) }])),
  por_fonte: Object.fromEntries(porFonte.map(([k, g]) => [k, g.n])),
  por_marca: Object.fromEntries(porMarca.map(([k, g]) => [k, { n: g.n, foto: g.foto, pct_foto: pct(g.foto, g.n) }])) };
fs.mkdirSync('site/assets/dados', { recursive: true }); fs.writeFileSync('site/assets/dados/cobertura.json', JSON.stringify(out, null, 1));
const tr = (cols) => `<tr>${cols.map(c => `<td>${c}</td>`).join('')}</tr>`;
const barra = v => `<div style="background:#E3E7EF;border-radius:6px;height:10px;width:140px"><div style="background:${v >= 70 ? '#0B8A5C' : v >= 30 ? '#FFC83D' : '#C0392B'};height:10px;border-radius:6px;width:${Math.min(100, v)}%"></div></div>`;
fs.mkdirSync('site/painel/cobertura', { recursive: true });
fs.writeFileSync('site/painel/cobertura/index.html', `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cobertura do catálogo | Qual Levar</title><link rel="icon" href="/assets/marca/favicon.svg"><style>body{font-family:system-ui;margin:24px;color:#14243B;background:#F5F7FB}h1{margin:0 0 4px}table{border-collapse:collapse;background:#fff;margin:12px 0 28px;border-radius:12px;overflow:hidden}td,th{padding:8px 12px;border-bottom:1px solid #E3E7EF;text-align:left;font-size:14px}th{background:#14243B;color:#fff}.k{display:flex;gap:16px;flex-wrap:wrap}.k div{background:#fff;padding:14px 18px;border-radius:12px}.k b{display:block;font-size:26px}</style></head><body>
<h1>Cobertura do catálogo</h1><p>Gerado em ${out.gerado_em.slice(0, 16).replace('T', ' ')} UTC. Foto real = imagem oficial do produto exato (Open Icecat ou anúncio de loja parceira, casada por EAN/código do modelo).</p>
<div class="k"><div><b>${tot.produtos}</b>produtos</div><div><b>${out.total.pct_foto}%</b>com foto real</div><div><b>${out.total.pct_preco}%</b>com preço confirmado</div><div><b>${out.total.pct_link_direto}%</b>com link direto de loja</div></div>
<h2>Por categoria</h2><table><tr><th>Categoria</th><th>Publicada</th><th>Produtos</th><th>Com foto</th><th></th><th>Com preço</th></tr>${porCat.map(([k, g]) => tr([k, pub.has(k) ? 'sim' : 'não', g.n, `${g.foto} (${pct(g.foto, g.n)}%)`, barra(pct(g.foto, g.n)), `${g.preco} (${pct(g.preco, g.n)}%)`])).join('')}</table>
<h2>Por fonte da foto</h2><table><tr><th>Fonte</th><th>Produtos</th></tr>${porFonte.map(([k, g]) => tr([k, g.n])).join('')}</table>
<h2>Por marca</h2><table><tr><th>Categoria · marca</th><th>Produtos</th><th>Com foto</th><th></th></tr>${porMarca.map(([k, g]) => tr([k, g.n, `${g.foto} (${pct(g.foto, g.n)}%)`, barra(pct(g.foto, g.n))])).join('')}</table></body></html>`);
console.log(`cobertura: ${tot.produtos} produtos, ${out.total.pct_foto}% com foto, ${out.total.pct_preco}% com preço`);
