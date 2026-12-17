// Wellness & Performance: monta os catálogos (build/wellness/*.json), o relatório de qualidade (ops/wellness.md)
// e as páginas de pré-lançamento em /bem-estar/ (noindex, fora do sitemap e do menu até a aprovação).
// Roda depois do build do site. Se faltar uma fonte, a categoria segue "em preparação"; nunca derruba o build.
import fs from 'node:fs';
import { norm, CATEGORIAS_WELLNESS, NOMES, PERGUNTAS, VERIFICACAO, creatinaDe, wheyDe, relogioDe, deduplicar, portao, slug, gramas, saborDe, familiaDe, normalizarFicha, custoEfetivo, precoRecente, marcaDe, validarRotulo, definitivo, tecnicoValidado, comercializacaoComprovada, MARCAS_PRINCIPAIS, VENDA } from '../src/wellness.mjs';

const ler = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function montar(base = '.') {
  const cats = {};
  const off = (n) => ler(`${base}/data/catalogos/off-${n}.json`);
  const c = off('creatina'), w = off('whey'), a = ler(`${base}/data/catalogos/anatel-relogios.json`);
  cats.creatina = deduplicar((c?.registros || []).map((r) => creatinaDe(r, c.coletado_em)));
  cats['whey-protein'] = deduplicar((w?.registros || []).map((r) => wheyDe(r, w.coletado_em)));
  cats['relogios-esportivos'] = deduplicar((a?.registros || []).map((r) => relogioDe(r, a.coletado_em)).filter(Boolean));
  cats['tenis-corrida'] = [];
  // Catálogos das lojas parceiras (Awin) e fichas de fabricante (Open Icecat, data/fabricantes) complementam as fontes abertas.
  const ofertas = ler(`${base}/data/ofertas/ofertas.json`)?.ofertas || [];
  const descartes = {}; cats._descartes = descartes;
  for (const cat of CATEGORIAS_WELLNESS) {
    const porGtin = new Map(cats[cat].filter((p) => p.gtin).map((p) => [String(p.gtin).replace(/^0+/, ''), p]));
    // 1) ofertas casadas pelo EAN com um rótulo já conhecido: preço com data e loja; o produto passa a ter venda confirmada no Brasil
    const soltas = [];
    const KIT = /\b(kit|combo|pack|leve \d|\d+ ?unidades)\b|\s\+\s/i;
    // Correspondência sem EAN: mesma marca, mesma embalagem, mesmo sabor e nome praticamente igual (≥ 80% das palavras).
    const palavras = (t) => new Set(norm(t).replace(/\b\d+([.,]\d+)?\s*(kg|g|gr)\b/g, ' ').split(/[^a-z0-9]+/).filter((w) => w.length > 2));
    const parecido = (a, b, fora = []) => { const tira = (S) => new Set([...S].filter((w) => !fora.includes(w))); const A = tira(palavras(a)), B = tira(palavras(b)); if (!A.size || !B.size) return 0; let i = 0; for (const w of A) if (B.has(w)) i++; return i / Math.max(A.size, B.size); };
    const porNome = (o) => {
      const marca = marcaDe(o.marca, o.nome); if (!marca) return null;
      const g = gramas(o.nome), sb = saborDe(o.nome);
      const cand = cats[cat].filter((p) => p.marca && norm(p.marca) === norm(marca) && p.embalagem_g && g && Math.abs(p.embalagem_g - g) < 1 && (p.sabor_nome || null) === (sb || null) && parecido(p.nome, o.nome, [...palavras(`${o.marca || ''} ${marca} nutrition suplementos sabor`)]) >= 0.8);
      return cand.length === 1 ? cand[0] : null; // ambíguo não casa
    };
    for (const o of ofertas.filter((x) => x.categoria === cat)) {
      if ((cat === 'creatina' || cat === 'whey-protein') && KIT.test(o.nome || '')) { (descartes[cat] ||= {}).kit = ((descartes[cat] || {}).kit || 0) + 1; continue; }
      const of = { loja: o.loja, preco: o.preco || null, url: o.url, coletado_em: o.coletado_em || null };
      let alvo = o.ean && porGtin.get(String(o.ean).replace(/^0+/, ''));
      let casamento = alvo ? 'ean' : null;
      if (!alvo && (cat === 'creatina' || cat === 'whey-protein')) { alvo = porNome(o); if (alvo) casamento = 'nome'; }
      if (alvo) { of.casamento = casamento; alvo.ofertas = [...(alvo.ofertas || []), of]; alvo.lojas = [...new Set([...(alvo.lojas || []), o.loja])]; if (!alvo.embalagem_g) alvo.embalagem_g = gramas(o.nome); continue; }
      soltas.push({ o, of });
    }
    // 2) ofertas sem rótulo conhecido e fichas de fabricante: entram como produto próprio
    const fichas = [...(ler(`${base}/data/produtos/${cat}.json`)?.produtos || []), ...(ler(`${base}/data/fabricantes/${cat}.json`)?.produtos || [])];
    for (const f of fichas) {
      const nome = f.modelo_ui || f.nome; if (!f.marca || !nome) continue;
      const id = slug(`${f.marca}-${nome}`);
      const ex = cats[cat].find((p) => p.id === id || (f.ean && p.gtin === f.ean) || (p.categoria === 'relogios-esportivos' && slug(`${p.marca}-${p.nome}`) === id));
      const verificacao = /icecat|fabricante/i.test(f.fonte?.id || f.fonte?.nome || '') ? 'fabricante' : 'loja';
      const attrs = Object.fromEntries(Object.entries(f).filter(([k]) => !['marca', 'modelo_ui', 'nome', 'nome_loja', 'ean', 'imagem', 'lojas', 'links', 'fonte'].includes(k)));
      if (ex) {
        if (verificacao === 'fabricante' && (cat === 'creatina' || cat === 'whey-protein')) validarRotulo(ex, f);
        else if (verificacao === 'fabricante') { Object.assign(ex, attrs); ex.verificacao = 'fabricante'; ex.fonte_ficha = f.fonte; }
        if (!ex.imagem && f.imagem) ex.imagem = f.imagem; continue;
      }
      // Ficha de fabricante não comprova venda no Brasil: o produto entra sem evidência de venda até aparecer em loja.
      cats[cat].push({ categoria: cat, id, marca: f.marca, nome, gtin: f.ean || null, imagem: f.imagem || null, lojas: f.lojas || [], ...attrs, fonte: f.fonte, fonte_ficha: verificacao === 'fabricante' ? f.fonte : undefined, verificacao, venda: null, inconsistencias: [] });
    }
    for (const { o, of } of soltas) {
      const marca = marcaDe(o.marca, o.nome); if (!marca) continue;
      const nome = o.modelo || o.nome, id = slug(`${marca}-${nome}`);
      const ex = cats[cat].find((p) => p.id === id);
      if (ex) { ex.ofertas = [...(ex.ofertas || []), of]; continue; }
      cats[cat].push({ categoria: cat, id, marca, nome, gtin: o.ean || null, imagem: o.imagem || null, embalagem_g: cat === 'creatina' || cat === 'whey-protein' ? gramas(o.nome) : null,
        nome_loja: o.nome, sabor_nome: saborDe(o.nome), familia: familiaDe(marca, nome), ofertas: [of], lojas: [o.loja], verificacao: 'loja', venda: null, inconsistencias: [],
        fonte: { id: 'ofertas-awin', nome: 'Catálogos das lojas parceiras (Awin)', url: 'https://www.awin.com/br', coletado_em: o.coletado_em || '', metodo: 'catálogo da loja, sem verificação técnica' } });
    }
    // Anúncios sem preço (Lomadee com cadastro parado): só servem como indício de venda, casados pelo EAN.
    const catalogo = (ler(`${base}/data/ofertas/lomadee-catalogo.json`)?.itens || []).filter((x) => x.categoria === cat && x.ean);
    const porGtin2 = new Map(cats[cat].filter((p) => p.gtin).map((p) => [String(p.gtin).replace(/^0+/, ''), p]));
    for (const a of catalogo) { const alvo = porGtin2.get(String(a.ean).replace(/^0+/, '')); if (alvo) alvo.anuncios = [...(alvo.anuncios || []), { loja: a.loja, url: a.url, atualizado_loja: a.atualizado_loja }].slice(0, 4); }
    for (const p of cats[cat]) {
      if (precoRecente(p)) p.venda = 'confirmada';
      else if ((p.ofertas || []).length || (p.anuncios || []).length) p.venda = 'catalogo';
      else if (p.venda !== 'indicio' && p.venda !== 'fabricante') p.venda = p.venda || null;
    }
    // 3) o que cada categoria exige para recomendar
    const exige = { 'tenis-corrida': ['amortecimento', 'estabilidade', 'superficie'], 'relogios-esportivos': ['gps', 'autonomia_dias'] }[cat];
    for (const p of cats[cat]) {
      normalizarFicha(p);
      if (exige) { p.faltando = exige.filter((k) => p[k] == null).map((k) => k.replace('_', ' ')); p.recomendavel = p.verificacao === 'fabricante' && p.faltando.length === 0; if (p.verificacao !== 'fabricante') p.faltando.unshift('ficha técnica do fabricante'); }
      else if (p.verificacao === 'loja') { p.recomendavel = false; p.faltando = ['rótulo nutricional confirmado']; }
    }
  }
  return cats;
}

function pagina(cat, produtos, gate) {
  const { nome, singular } = NOMES[cat];
  const suplemento = cat === 'creatina' || cat === 'whey-protein';
  const dados = produtos.map(({ fonte, ...p }) => ({ ...p, fonte: fonte?.id }));
  const perguntas = PERGUNTAS[cat].map((q) => `<fieldset><legend>${esc(q.texto)}</legend>${q.opcoes.map(([v, t], i) => `<label><input type="radio" name="${q.id}" value="${v}"${i === 0 ? ' checked' : ''}> ${esc(t)}</label>`).join('')}</fieldset>`).join('');
  const fontes = [...new Map(produtos.map((p) => [p.fonte?.id, p.fonte])).values()].filter(Boolean)
    .map((f) => `<li><a href="${esc(f.url)}" rel="noopener">${esc(f.nome)}</a>${f.coletado_em ? `, coletado em ${esc(f.coletado_em)}` : ''}. ${esc(f.metodo || '')}</li>`).join('');
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${esc(nome)}: como escolher | Qual Levar</title>
<style>body{font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;margin:0;color:#14243B;background:#F5F1E9}main{max-width:880px;margin:0 auto;padding:24px 16px 64px}
.aviso{background:#FFC83D;padding:8px 12px;border-radius:8px;font-size:14px}fieldset{border:1px solid #d8d2c4;border-radius:10px;margin:12px 0;padding:10px 14px;background:#fff}legend{font-weight:600}
label{display:block;margin:4px 0;cursor:pointer}button{background:#14243B;color:#fff;border:0;border-radius:10px;padding:12px 20px;font-size:16px;cursor:pointer}
.item{background:#fff;border-radius:12px;padding:14px;margin:10px 0;display:flex;gap:14px}.item img{width:72px;height:72px;object-fit:contain}.nota{font-weight:700;font-size:20px;min-width:48px}
.selo{font-size:12px;border-radius:6px;padding:1px 6px;background:#e8e3d8}.s-fabricante,.s-oficial{background:#d9ecd9}.s-prov{background:#fbe3c8}.a{color:#2f6b3a}.b{color:#9a4a12}small{color:#5a6474}ul{padding-left:20px}</style></head><body><main>
<p class="aviso">Pré-lançamento em validação. Página fora do índice dos buscadores.</p>
<h1>${esc(nome)}: qual levar</h1>
<p>Responda e veja os modelos que mais se encaixam no seu uso. A ordem segue só critérios técnicos verificáveis; comissão de loja não entra na conta. Não exibimos preço sem confirmação.</p>
${suplemento ? '<p><small>Informação de rótulo para comparar produtos. Não substitui a orientação de nutricionista ou médico.</small></p>' : ''}
${gate.recomendaveis ? `<form id="f">${perguntas}<button type="submit">Ver recomendações</button></form><div id="r" aria-live="polite"></div>`
    : `<p><strong>Catálogo em preparação.</strong> Já identificamos ${produtos.length} ${produtos.length === 1 ? 'modelo' : 'modelos'}, mas a ficha técnica ainda não foi confirmada para recomendar com segurança.</p>`}
<h2>Como comparamos</h2><ul>${criterios(cat).map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
<h2>Fontes</h2><ul>${fontes || '<li>Em coleta.</li>'}</ul>
<p><small>${gate.recomendaveis} de ${produtos.length} registros com dados técnicos suficientes; ${gate.definitivos} com recomendação definitiva (dado conferido com o fabricante e venda confirmada no Brasil).${suplemento ? ' Rótulos colaborativos do Open Food Facts sob licença ODbL.' : ''}</small></p>
</main>
<script type="application/json" id="dados">${JSON.stringify(dados).replace(/</g, '\\u003c')}</script>
<script type="module">
import { recomendar, custoEfetivo, definitivo } from './../wellness.mjs';
const VER = { fabricante: 'ficha do fabricante', oficial: 'registro Anatel', loja: 'dados da loja', colaborativo: 'rótulo colaborativo' };
const dados = JSON.parse(document.getElementById('dados').textContent);
const f = document.getElementById('f'), out = document.getElementById('r');
const h = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
f && f.addEventListener('submit', (e) => { e.preventDefault(); const resp = Object.fromEntries(new FormData(f));
  const lista = recomendar(dados, resp, 10);
  out.innerHTML = lista.length ? '<h2>Para o seu uso</h2>' + lista.map(({ p, a }) => '<div class="item">' + (p.imagem ? '<img src="' + h(p.imagem) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '') +
    '<div class="nota">' + a.v + '</div><div><strong>' + h(p.marca) + ' ' + h(p.nome) + '</strong>' + (p.embalagem_g ? ' <small>' + p.embalagem_g + ' g</small>' : '') + ' <span class="selo s-' + h(p.verificacao) + '">' + h(VER[p.verificacao] || '') + '</span>' + (definitivo(p) ? '' : ' <span class="selo s-prov">recomendação provisória</span>') +
    (() => { const c = custoEfetivo(p, Date.now(), resp.dose && resp.dose !== 'nao_sei' ? resp.dose : null); if (!c) return ''; const f = (n) => 'R$ ' + n.toFixed(2).replace('.', ',');
      const t = p.categoria === 'whey-protein' ? f(c.por_25g) + ' por 25 g de proteína (' + f(c.valor) + ' por 100 g)' : f(c.valor) + ' por grama de creatina' + (c.por_dose ? ', ' + f(c.por_dose) + ' por dose de ' + c.dose_g + ' g' : '');
      return '<div><small>' + t + '. Preço informado por ' + h(c.loja) + ' em ' + new Date(c.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) + '. Confira na loja.</small></div>'; })() +
    '<div class="a">' + a.motivos.map(h).join(' · ') + '</div>' + (a.alertas.length ? '<div class="b">' + a.alertas.map(h).join(' · ') + '</div>' : '') +
    ((p.links || []).length ? '<div><small>Ver nas lojas: ' + p.links.map((l) => '<a href="' + h(l.url) + '" rel="sponsored noopener" target="_blank">' + h(l.loja) + '</a>').join(', ') + ' (o preço é conferido na loja)</small></div>' : '') + '</div></div>').join('')
    : '<p>Nenhum ${esc(singular)} com dados suficientes para esse perfil ainda.</p>'; });
</script></body></html>
`;
}

export function criterios(cat) {
  return {
    creatina: ['Forma: monoidratada é a mais estudada; outras formas aparecem como alerta.', 'Composição: a lista de ingredientes só com creatina conta a favor.', 'Selo Creapure, quando declarado no rótulo.', 'Porção do rótulo frente à sua dose e doses por embalagem.', 'Sem porção, marca ou composição confirmadas, o produto não é recomendado.'],
    'whey-protein': ['Concentração de proteína no pó (g por 100 g): 80% ou mais é alta; abaixo de 60% vira alerta.', 'Proteína por dose, conferida contra a de 100 g; divergência acima de 15% bloqueia a recomendação.', 'Tipo (concentrado, isolado, hidrolisado ou blend) e declaração de zero lactose para quem tem desconforto.', 'Doses por embalagem.'],
    'tenis-corrida': ['Estabilidade (neutro ou estabilidade) frente à pisada.', 'Amortecimento frente à distância e ao peso corporal.', 'Superfície indicada pelo fabricante (asfalto, trilha ou misto).', 'Peso e drop conforme a ficha do fabricante. Sem ficha, o modelo não é recomendado.'],
    'relogios-esportivos': ['Homologação na Anatel (venda legal no Brasil).', 'GPS integrado, modo natação e frequência cardíaca no pulso conforme a ficha do fabricante.', 'Autonomia de bateria declarada pelo fabricante frente ao que você espera.', 'Compatibilidade com o seu celular. Sem ficha confirmada, o modelo não é recomendado.'],
  }[cat];
}

export function relatorio(cats) {
  const linhas = ['# Wellness & Performance: qualidade dos catálogos', '', `Gerado em ${new Date().toISOString().slice(0, 10)} por scripts/wellness.mjs. Páginas em /bem-estar/ (noindex) até a aprovação.`, '', '| Categoria | Registros | Recomendáveis | Marcas | Portão | Pendências |', '|---|---|---|---|---|---|'];
  for (const cat of CATEGORIAS_WELLNESS) {
    const g = portao(cat, cats[cat]);
    const falta = {}; cats[cat].forEach((p) => (p.faltando || []).forEach((f) => { falta[f] = (falta[f] || 0) + 1; }));
    linhas.push(`| ${NOMES[cat].nome} | ${g.total} | ${g.recomendaveis} | ${g.marcas} | ${g.aprovado ? 'aprovado' : 'em preparação'} | ${[...g.motivos, ...Object.entries(falta).map(([k, v]) => `${v} sem ${k}`)].join('; ') || '—'} |`);
  }
  linhas.push('', '## Indicadores principais', '', 'Quantidade de cadastros não é meta. Acompanhamos qualidade técnica e disponibilidade comercial separadamente.', '',
    '| Categoria | Dados oficiais validados | Ofertas confirmadas (preço recente) | Comercialização comprovada | Aptos à recomendação definitiva | Ofertas em 2+ lojas | Marcas principais cobertas |', '|---|---|---|---|---|---|---|');
  for (const cat of CATEGORIAS_WELLNESS) {
    const l = cats[cat]; const princ = MARCAS_PRINCIPAIS[cat];
    const cob = princ ? princ.filter((m) => l.some((p) => norm(p.marca) === norm(m) && definitivo(p))).length + '/' + princ.length + ' (com definitivo); ' + princ.filter((m) => l.some((p) => norm(p.marca) === norm(m))).length + '/' + princ.length + ' (no catálogo)' : '—';
    linhas.push(`| ${NOMES[cat].nome} | ${l.filter(tecnicoValidado).length} | ${l.filter((p) => p.venda === 'confirmada').length} | ${l.filter(comercializacaoComprovada).length} | ${l.filter(definitivo).length} | ${l.filter((p) => new Set((p.ofertas || []).map((o) => o.loja)).size > 1).length} | ${cob} |`);
  }
  linhas.push('', '## Origem dos dados', '', '| Categoria | ' + Object.values(VERIFICACAO).join(' | ') + ' | Venda confirmada | Só anúncio sem preço | Só indício (GS1 789/790 ou Anatel) | Rótulo validado | Divergente do fabricante | Definitivos | Custo efetivo calculado |', '|---|' + '---|'.repeat(Object.keys(VERIFICACAO).length + 7));
  for (const cat of CATEGORIAS_WELLNESS) {
    const l = cats[cat];
    linhas.push(`| ${NOMES[cat].nome} | ${Object.keys(VERIFICACAO).map((v) => l.filter((p) => p.verificacao === v).length).join(' | ')} | ${['confirmada', 'catalogo', 'indicio'].map((v) => l.filter((p) => p.venda === v).length).join(' | ')} | ${l.filter((p) => p.validacao === 'validado').length} | ${l.filter((p) => p.validacao === 'divergente').length} | ${l.filter(definitivo).length} | ${l.filter((p) => custoEfetivo(p)).length} |`);
  }
  for (const cat of ['creatina', 'whey-protein']) {
    const fam = {}; for (const p of cats[cat]) (fam[p.familia] ||= []).push(p);
    const multi = Object.entries(fam).filter(([, v]) => v.length > 1).sort((a, b) => b[1].length - a[1].length);
    linhas.push('', `## ${NOMES[cat].nome}: variações (mesma linha, sabores e tamanhos diferentes)`, '', `${multi.length} linhas com mais de uma variação.`, '');
    for (const [f, v] of multi.slice(0, 15)) linhas.push(`- ${v[0].marca} — ${v.length} variações; sabores: ${[...new Set(v.map((p) => p.sabor_nome).filter(Boolean))].join(', ') || 'não informado'}; embalagens: ${[...new Set(v.map((p) => p.embalagem_g).filter(Boolean))].sort((a, b) => a - b).map((g) => g + ' g').join(', ') || 'não informado'}`);
    const inc = cats[cat].filter((p) => p.inconsistencias?.length);
    linhas.push('', `Inconsistências de rótulo: ${inc.length}`, ...inc.slice(0, 15).map((p) => `- ${p.marca || 'sem marca'} ${p.nome} (GTIN ${p.gtin || '—'}): ${p.inconsistencias.join('; ')}`));
    linhas.push('', `Sem nenhuma evidência de venda no Brasil: ${cats[cat].filter((p) => !p.venda).length}`);
  }
  return linhas.join('\n') + '\n';
}

if (import.meta.url === `file://${process.argv[1]}`) try {
  const cats = montar('.');
  fs.mkdirSync('build/wellness', { recursive: true }); fs.mkdirSync('ops', { recursive: true });
  const temSite = fs.existsSync('site');
  if (temSite) { fs.mkdirSync('site/bem-estar', { recursive: true }); fs.copyFileSync('src/wellness.mjs', 'site/bem-estar/wellness.mjs'); }
  for (const cat of CATEGORIAS_WELLNESS) {
    const g = portao(cat, cats[cat]);
    fs.writeFileSync(`build/wellness/${cat}.json`, JSON.stringify({ categoria: cat, portao: g, produtos: cats[cat] }, null, 1));
    if (temSite) { fs.mkdirSync(`site/bem-estar/${cat}`, { recursive: true }); fs.writeFileSync(`site/bem-estar/${cat}/index.html`, pagina(cat, cats[cat], g)); }
    console.log(`wellness: ${cat} ${g.recomendaveis}/${g.total} recomendáveis, ${g.marcas} marcas, ${g.aprovado ? 'portão aprovado' : 'em preparação'}`);
  }
  if (temSite) fs.appendFileSync('site/_headers', '/bem-estar/*\n  X-Robots-Tag: noindex\n');
  fs.writeFileSync('ops/wellness.md', relatorio(cats));
  // Fila de validação de rótulos: produtos com venda no Brasil (confirmada ou anunciada) ainda não conferidos com o fabricante.
  const prio = (c, p) => (p.venda === 'confirmada' ? 0 : 2) + ((MARCAS_PRINCIPAIS[c] || []).some((m) => norm(m) === norm(p.marca)) ? 0 : 1);
  const fila = ['creatina', 'whey-protein'].flatMap((c) => cats[c].filter((p) => p.recomendavel && !p.validacao && (p.venda === 'confirmada' || p.venda === 'catalogo' || (MARCAS_PRINCIPAIS[c] || []).some((m) => norm(m) === norm(p.marca)))).sort((a, b) => prio(c, a) - prio(c, b))
    .map((p) => [c, p.gtin, p.marca, p.nome, p.porcao_g, c === 'whey-protein' ? p.proteina_porcao_g : '', p.embalagem_g, p.venda, '', '']));
  fs.writeFileSync('ops/validacao-rotulos.csv', [['categoria', 'gtin', 'marca', 'nome', 'porcao_g', 'proteina_porcao_g', 'embalagem_g', 'venda', 'url_fabricante', 'conferido_em'], ...fila].map((l) => l.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n') + '\n');
  // Coleta estruturada de tênis: modelos vistos nas lojas com as colunas da ficha a preencher a partir do site do fabricante.
  const cols = ['marca', 'modelo', 'genero', 'lojas', 'amortecimento', 'estabilidade', 'superficie', 'drop_mm', 'peso_g', 'fonte_url', 'conferido_em'];
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const tenis = cats['tenis-corrida'].map((p) => [p.marca, p.nome, /feminin/i.test(p.nome_loja || p.nome) ? 'feminino' : /masculin/i.test(p.nome_loja || p.nome) ? 'masculino' : '', (p.lojas || []).join('/'), p.amortecimento, p.estabilidade, p.superficie, p.drop_mm, p.peso_g, p.fonte_ficha?.url || '', '']);
  fs.writeFileSync('ops/tenis-coleta.csv', [cols, ...tenis].map((l) => l.map(q).join(',')).join('\n') + '\n');
} catch (e) { console.error('wellness: falhou sem afetar o site:', e.message); }
