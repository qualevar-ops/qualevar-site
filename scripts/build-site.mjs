// Dados para o navegador: um arquivo por categoria publicada (ferramentas e comparação)
// e um índice de busca enxuto com todas as categorias publicadas.
import fs from 'node:fs';
import { indice, casar } from '../src/casamento.mjs';
import { metricaTxt } from '../src/motor.mjs';
import { pontos, RECURSOS } from '../src/metodologia.mjs';
import { ADEQUACAO, PERFIS } from '../src/adequacao.mjs';
const cat = JSON.parse(fs.readFileSync('build/catalog.json', 'utf8'));
// Recursos por categoria (ordenação "Mais completas") e fotos autorizadas por produto exato.
{
  const N = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const imgs = {};
  for (const c of cat.categorias) { const f = `data/imagens/${c.id}.json`; if (fs.existsSync(f)) for (const i of JSON.parse(fs.readFileSync(f, 'utf8')).itens || []) { if (i.ean) imgs['E' + String(i.ean).padStart(13, '0')] = i; if (i.modelo) imgs['M' + N(i.marca) + ':' + N(i.modelo)] = i; } }
  for (const p of cat.produtos) {
    const r = RECURSOS[p.categoria]?.(p); if (r) { p.recursos = r.v; p.recursos_txt = r.t; }
    // Foto só do produto exato: EAN/GTIN ou marca + código de modelo idênticos; a fonte vai junto para a página.
    const i = (p.ean && imgs['E' + String(p.ean).padStart(13, '0')]) || imgs['M' + N(p.marca) + ':' + N(p.modelo_ui)];
    if (i && !p.imagem) { p.imagem = i.url; p.imagem_fonte = i.fonte; }
    if (i?.gtin?.length && !p.gtin) p.gtin = i.gtin; // códigos de barras oficiais: casam preços de lojas e feeds pelo produto exato
  }
  fs.writeFileSync('build/catalog.json', JSON.stringify(cat));
}
// Ofertas das lojas parceiras (feeds oficiais): casamento por EAN ou código do modelo; só ofertas recentes.
{
  const arq = 'data/ofertas/ofertas.json', hoje = Date.parse(process.env.QL_HOJE || new Date().toISOString());
  const N = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (fs.existsSync(arq)) {
    const { ofertas } = JSON.parse(fs.readFileSync(arq, 'utf8'));
    const frescas = ofertas.filter(o => hoje - Date.parse(o.coletado_em.replace('Z', ':00Z')) < 3 * 864e5);
    const porEan = new Map(); for (const o of frescas) if (o.ean) (porEan.get(o.ean.padStart(13, '0')) || porEan.set(o.ean.padStart(13, '0'), []).get(o.ean.padStart(13, '0'))).push(o);
    const hist = fs.existsSync('data/ofertas/historico.csv') ? fs.readFileSync('data/ofertas/historico.csv', 'utf8').trim().split('\n').slice(1).map(l => l.split(',')) : [];
    // Casamento oferta → produto (src/casamento.mjs): EAN ou código do fabricante + marca, sem contradição de
    // capacidade/tensão, sem peças, componentes avulsos ou usados. Cada decisão fica em build/casamento.json.
    const idx = indice(cat.produtos.filter(p => p.categoria));
    const porProd = new Map(), decisoes = [];
    const vistos = new Set();
    for (const o of frescas) {
      const dup = `${o.loja}|${o.url}`; if (vistos.has(dup)) { decisoes.push({ loja: o.loja, fonte: o.fonte || 'awin', categoria: o.categoria, nome: o.nome, preco: o.preco, motivo: 'duplicada' }); continue; } vistos.add(dup);
      const r = casar(o, idx);
      decisoes.push({ loja: o.loja, fonte: o.fonte || 'awin', categoria: o.categoria, nome: o.nome, preco: o.preco, ean: o.ean || '', produto: r.produto?.id || null, metodo: r.metodo || null, motivo: r.motivo || null });
      if (r.produto) (porProd.get(r.produto) || porProd.set(r.produto, []).get(r.produto)).push(o);
    }
    let n = 0;
    for (const [p, os] of porProd) {
      const porLoja = new Map(); for (const o of os) if (!porLoja.has(o.loja) || o.preco < porLoja.get(o.loja).preco) porLoja.set(o.loja, o);
      p.ofertas = [...porLoja.values()].sort((a, b) => a.preco - b.preco).map(o => ({ loja: o.loja, preco: o.preco, preco_antigo: o.preco_antigo, frete: o.frete, url: o.url, coletado_em: o.coletado_em }));
      p.preco_min = p.ofertas[0].preco;
      // Foto: só do anúncio do próprio modelo (vínculo por EAN ou código do fabricante); feeds e API de afiliados autorizam o uso na divulgação.
      { const oi = os.find(o => o.imagem && /^https:/.test(o.imagem)); if (!p.imagem && oi) { p.imagem = oi.imagem; p.imagem_fonte = `Anúncio oficial ${oi.loja}`; } }
      const chaves = new Set([p.ean, ...os.map(o => o.ean), ...os.map(o => N(o.marca) + ':' + o.modelo)].filter(Boolean));
      const h = new Map(); for (const [d, k, , v] of hist) if (chaves.has(k)) h.set(d, Math.min(h.get(d) ?? Infinity, Number(v)));
      if (h.size >= 5) p.historico = [...h.entries()].sort().slice(-180);
      n++;
    }
    fs.writeFileSync('build/casamento.json', JSON.stringify({ gerado_em: new Date().toISOString(), total: ofertas.length, frescas: frescas.length, decisoes }));
    fs.writeFileSync('build/catalog.json', JSON.stringify(cat));
    console.log(`ofertas: ${frescas.length} recentes de ${ofertas.length}; ${n} produtos com preço`);
  }
}
// Adequação por perfil de uso (ordem padrão "Mais indicadas"), dentro do grupo comparável; roda depois das ofertas
// para usar o preço verificado quando existir.
{
  const grupos = new Map();
  for (const p of cat.produtos) if (p.recomendavel && ADEQUACAO[p.categoria]) { const k = p.categoria + '|' + p.grupo; (grupos.get(k) || grupos.set(k, []).get(k)).push(p); }
  for (const g of grupos.values()) for (const p of g) {
    const fn = ADEQUACAO[p.categoria], perfis = PERFIS[p.categoria];
    const base = fn(p, perfis.geral, { grupo: g });
    p.adequacao = base.v; p.adq_motivos = base.motivos; p.adq_alertas = base.alertas; if (base.linha) p.linha = base.linha;
    for (const [id, pf] of Object.entries(perfis)) if (id !== 'geral') p['adq_' + id] = fn(p, pf, { grupo: g }).v;
  }
  fs.writeFileSync('build/catalog.json', JSON.stringify(cat));
}
fs.mkdirSync('site/assets/dados', { recursive: true });
// Versão do build nos imports: o navegador não reaproveita módulos antigos depois de uma publicação.
const VERSAO = (process.env.CF_PAGES_COMMIT_SHA || Date.now().toString(36)).slice(0, 8);
fs.writeFileSync('build/versao.txt', VERSAO);
// Módulos compartilhados com o navegador: mesmos arquivos do build, com imports .js.
for (const f of ['lib', 'motor', 'metodologia', 'assistente', 'vitrine', 'nomes', 'caracteristicas', 'fabricantes', 'adequacao', 'novas', 'jornadacasa', 'jornada', 'escolha']) fs.writeFileSync(`site/assets/${f}.js`, fs.readFileSync(`src/${f}.mjs`, 'utf8').replace(/from '\.\/(\w+)\.mjs'/g, `from './$1.js?v=${VERSAO}'`));
if (!fs.existsSync('site/assets/config.js')) fs.writeFileSync('site/assets/config.js', `// Identificadores públicos de afiliado, preenchidos quando as contas existirem. Nunca coloque senhas aqui.
export default { amazonTag: null, magaluLoja: null, lojas: ['amazon', 'mercadolivre', 'magalu'] };
`);
const pub = cat.categorias.filter(c => c.status === 'publicado');
const busca = [];
let total = 0;
for (const c of pub) {
  const campos = c.config.atributos.map(a => a.id);
  const grupos = {}; for (const p of cat.produtos) if (p.categoria === c.id && p.recomendavel) (grupos[p.grupo] ||= []).push(p);
  const ps = cat.produtos.filter(p => p.categoria === c.id).map(p => {
    const o = { id: p.id, nome: p.nome, titulo: p.titulo, grupo: p.grupo, grupo_rotulo: p.grupo_rotulo, rec: p.recomendavel ? 1 : 0 };
    for (const k of campos) if (p[k] != null && p[k] !== '') o[k] = p[k];
    if (p.variantes?.length) o.variantes = p.variantes.map(v => v.modelo_ui);
    if (p.fab) o.fab = p.fab;
    for (const k of ['ofertas', 'preco_min', 'links', 'gtin', 'imagem', 'imagem_fonte', 'fonte_tipo', 'recursos', 'recursos_txt', 'adequacao', 'adq_motivos', 'adq_alertas', 'linha', ...Object.keys(p).filter(x => x.startsWith('adq_') && typeof p[x] === 'number')]) if (p[k] != null) o[k] = p[k];
    if (p.recomendavel) { const pt = p.adq_motivos?.length || p.adq_alertas?.length ? { f: p.adq_motivos.slice(0, 2), a: (p.adq_alertas || []).slice(0, 1) } : pontos(p, grupos[p.grupo], c.config); if (pt.f.length || pt.a.length) o.pt = pt; p.pt = o.pt; }
    for (const k of ['tela', 'resolucao_tela']) if (p[k]) o[k] = p[k];
    return o;
  });
  const dados = { id: c.id, nome: c.nome, perfil: c.config.perfil, atributos: c.config.atributos, regra_capacidade: c.config.regra_capacidade || null, fonte: c.config.fontes[0], produtos: ps };
  const txt = JSON.stringify(dados);
  fs.writeFileSync(`site/assets/dados/${c.id}.json`, txt);
  total += txt.length;
  for (const p of cat.produtos.filter(p => p.categoria === c.id)) busca.push([p.id, p.nome, c.id, p.titulo || '', metricaTxt(p, c.config.perfil), p.recomendavel ? 1 : 0, [...(p.variantes || []).map(v => v.modelo_ui), p.modelos_extra || ''].join(' ').trim()]);
}
fs.writeFileSync('site/assets/busca.json', JSON.stringify({ categorias: pub.map(c => ({ id: c.id, nome: c.nome })), itens: busca }));
for (const f of ['catalog.js', 'lib.js.map']) if (fs.existsSync('site/assets/' + f)) fs.unlinkSync('site/assets/' + f);
console.log(`site ok: ${pub.length} categorias publicadas, ${(total / 1024).toFixed(0)} KB de dados, busca com ${busca.length} itens (${(fs.statSync('site/assets/busca.json').size / 1024).toFixed(0)} KB)`);
