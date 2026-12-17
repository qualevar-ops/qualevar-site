// Casamento entre ofertas das lojas e produtos do catálogo.
// Regra de ouro: na dúvida, não vincula. Uma oferta só entra num produto quando o EAN bate ou quando o código do
// fabricante aparece no anúncio, a marca confere e nenhuma característica explícita do anúncio contradiz o produto
// (capacidade, BTU, litros, polegadas, tensão). Peças, componentes avulsos e produtos usados nunca entram.

export const N = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const ean13 = e => (e ? String(e).replace(/\D/g, '').padStart(13, '0') : '');

const USADO = /\b(usad[oa]s?|seminov[oa]s?|recondicionad[oa]s?|reembalad[oa]s?|vitrine|mostru[aá]rio|open ?box|com defeito|avariad[oa])\b/i;
const PECA = /\b(pe[cç]as?|reposi[cç][aã]o|placa|sensor|termostato|compressor|capacitor|motor|controle remoto|suporte|kit (de )?instala[cç][aã]o|tubula[cç][aã]o|filtro|borracha|gaxeta|puxador|prateleira|gaveta|mangueira|v[aá]lvula|resist[eê]ncia|bomba|h[eé]lice|cabo|capa)\b/i;
// Ar-condicionado: evaporadora ou condensadora vendidas sozinhas não são o aparelho completo.
const COMPONENTE_AC = /\b(s[oó] (a )?(evaporadora|condensadora)|unidade (interna|externa)|(evaporadora|condensadora) (avulsa|separada)|^\s*(evaporadora|condensadora)\b)/i;
const CONJUNTO_AC = /\b(split|conjunto|ar[- ]?condicionado|condicionador de ar|janela|port[aá]til|piso[- ]teto|cassete)\b/i;

// Códigos com letras e números, de 5+ caracteres (“AS-09TW2RLCHB00E” → AS09TW2RLCHB00E).
export function codigosDoTexto(t) {
  const out = new Set(), s = String(t || '');
  for (const tok of s.split(/[\s,;()\[\]{}|/+]+/)) { const n = N(tok).replace(/GXZD$/, ''); if (n.length >= 5 && /\d/.test(n) && /[A-Z]/.test(n)) out.add(n); }
  // Códigos quebrados por espaço ("GN B392PXG", "TAC 18CFG"): junta pares vizinhos curtos.
  const toks = s.split(/\s+/).map(N).filter(Boolean);
  for (let i = 0; i + 1 < toks.length; i++) { const j = toks[i] + toks[i + 1]; if (toks[i].length <= 4 && /[A-Z]/.test(toks[i]) && /\d/.test(toks[i + 1]) && j.length >= 6 && /\d/.test(j) && /[A-Z]/.test(j)) out.add(j); }
  return [...out];
}

export function codigosDoProduto(p) {
  const fontes = [p.modelo_ui, p.modelo_ue, ...(p.variantes || []).map(v => typeof v === 'string' ? v : v?.modelo_ui), p.modelos_extra];
  const out = new Set();
  for (const f of fontes) for (const c of codigosDoTexto(String(f || '').replace(/DESCRI[CÇ][AÃ]O\s*:/gi, ' '))) out.add(c.replace(/GXZD$/, ''));
  return [...out];
}

// Código do anúncio x código do produto: igual, ou diferindo só por sufixo curto de cor/tensão (até 3 caracteres).
function bateCodigo(t, k) {
  if (k.length < 5) return 0;
  if (t === k) return 3;
  if (t.startsWith(k) && t.length - k.length <= 3) return 2;
  if (k.startsWith(t) && t.length >= 7 && k.length - t.length <= 3) return 1;
  return 0;
}

const num = s => Number(String(s).replace(/\./g, '').replace(',', '.'));
export function atributosDoAnuncio(nome) {
  const s = String(nome || ''), a = {};
  let m = s.match(/(\d{1,2})[.\s]?000\s*btu/i) || s.match(/\b(\d{1,2})\s*k\s*btu/i) || s.match(/\b(\d{1,2})k\b/i); if (m) a.btu = Number(m[1]) * 1000;
  m = s.match(/(\d{2,3}(?:[.,]\d)?)\s*(l\b|litros?)/i); if (m) a.litros = num(m[1]);
  m = s.match(/(\d{1,2}(?:[.,]\d)?)\s*kg\b/i); if (m) a.kg = num(m[1]);
  m = s.match(/\b(\d{2,3})\s*(?:"|''|”|pol\b|polegadas)/i); if (m) a.pol = Number(m[1]);
  const v = [...s.matchAll(/\b(110|127|220)\s*v(olts?)?\b/gi)].map(x => x[1] === '110' ? '127' : x[1]);
  if (/bivolt/i.test(s)) a.tensao = 'bivolt'; else if (new Set(v).size === 1) a.tensao = v[0];
  return a;
}

// Contradições explícitas entre o anúncio e o produto (só quando os dois lados informam o dado).
export function contradicao(p, a) {
  if (a.btu && p.btu && Math.abs(a.btu - p.btu) > 600) return 'capacidade em BTU diferente';
  const vol = p.volume_l;
  if (a.litros && vol && Math.abs(a.litros - vol) / vol > 0.08) return 'volume em litros diferente';
  if (a.kg && p.capacidade_kg && Math.abs(a.kg - p.capacidade_kg) > 0.6) return 'capacidade em kg diferente';
  if (a.pol && p.polegadas && a.pol !== Number(p.polegadas)) return 'tamanho da tela diferente';
  const tp = String(p.tensao || '').toLowerCase();
  if (a.tensao && tp && !/bivolt/.test(tp) && a.tensao !== 'bivolt' && !tp.includes(a.tensao)) return 'tensão diferente';
  return null;
}

const GENERICAS = new Set(['DO', 'DA', 'DE', 'SA', 'LTDA', 'BRASIL', 'INDUSTRIA', 'COMERCIO', 'ELETRODOMESTICOS', 'ELETRONICOS', 'DAAMAZONIA', 'AMAZONIA', 'THE']);
const marcaBate = (p, nomeN) => String(p.marca || '').split(/[\s/&.-]+/).map(N).filter(x => x.length >= 2 && !GENERICAS.has(x)).slice(0, 2).some(m => nomeN.includes(m));

// Índice do catálogo para casar muitas ofertas de uma vez.
export function indice(produtos) {
  const porEan = new Map(), porCodigo = new Map();
  for (const p of produtos) {
    if (p.ean) for (const e of [].concat(p.ean)) { const k = ean13(e); (porEan.get(k) || porEan.set(k, []).get(k)).push(p); }
    for (const c of codigosDoProduto(p)) { const k = c.slice(0, 5); (porCodigo.get(k) || porCodigo.set(k, []).get(k)).push([c, p]); }
  }
  return { porEan, porCodigo };
}

// Retorna { produto, metodo } ou { motivo } explicando por que não vinculou.
export function casar(o, idx) {
  const nome = o.nome || '';
  if (USADO.test(nome)) return { motivo: 'produto usado ou recondicionado' };
  if (o.categoria === 'ar-condicionado' && COMPONENTE_AC.test(nome)) return { motivo: 'componente avulso (evaporadora ou condensadora)' };
  if (PECA.test(nome) && !CONJUNTO_AC.test(nome)) return { motivo: 'peça ou acessório' };
  const a = atributosDoAnuncio(nome), nomeN = N(nome);
  const cands = new Map(); // id -> { p, score, metodo }
  const add = (p, score, metodo) => { if (o.categoria && p.categoria && p.categoria !== o.categoria) return; const x = cands.get(p.id); if (!x || x.score < score) cands.set(p.id, { p, score, metodo }); };
  const e = ean13(o.ean);
  if (e && idx.porEan.has(e)) for (const p of idx.porEan.get(e)) add(p, 10, 'ean');
  const toks = codigosDoTexto(nome).concat(o.modelo ? [N(o.modelo)] : []);
  for (const t of toks) for (const [c, p] of idx.porCodigo.get(t.slice(0, 5)) || []) { const s = bateCodigo(t, c); if (s) add(p, s, 'codigo'); }
  if (!cands.size) return { motivo: e ? 'EAN e código do modelo sem correspondência no catálogo' : 'sem EAN e sem código de modelo reconhecível no anúncio' };
  let lista = [...cands.values()];
  // Pelo código, a marca precisa aparecer no anúncio (pelo EAN não precisa).
  // Pelo EAN, a marca também não pode contradizer: se o anúncio declara outra marca (campo marca da loja)
  // e o nome não cita a marca do produto, o vínculo é recusado (14/12/2026: Vix vinculado a um EOS pelo EAN).
  const marcaOferta = N(o.marca || '');
  lista = lista.filter(x => marcaBate(x.p, nomeN) || (x.metodo === 'ean' && (!marcaOferta || marcaBate(x.p, marcaOferta))));
  if (!lista.length) return { motivo: 'marca do anúncio diferente da do produto' };
  const contra = lista.map(x => [x, contradicao(x.p, a)]);
  lista = contra.filter(([, c]) => !c).map(([x]) => x);
  if (!lista.length) return { motivo: contra[0][1] };
  // Ar-condicionado com evaporadora e condensadora distintas: o anúncio do conjunto precisa trazer os dois códigos
  // ou se apresentar como aparelho completo (split, conjunto...).
  lista = lista.filter(x => x.metodo === 'ean' || o.categoria !== 'ar-condicionado' || !x.p.modelo_ue || N(x.p.modelo_ue) === N(x.p.modelo_ui) ||
    (toks.some(t => bateCodigo(t, N(x.p.modelo_ui))) && toks.some(t => bateCodigo(t, N(x.p.modelo_ue)))) || CONJUNTO_AC.test(nome));
  if (!lista.length) return { motivo: 'anúncio de ar-condicionado sem indicação de conjunto completo' };
  lista.sort((x, y) => y.score - x.score);
  const top = lista.filter(x => x.score === lista[0].score);
  // Empate entre produtos diferentes: só aceita se forem o mesmo aparelho em versões que não mudam o que comparamos.
  if (top.length > 1) {
    const chave = x => [x.p.btu, x.p.volume_l, x.p.capacidade_kg, x.p.polegadas, N(x.p.modelo_ui).slice(0, 8)].join('|');
    if (new Set(top.map(chave)).size > 1) return { motivo: 'ambíguo: o anúncio serve para mais de um produto do catálogo' };
  }
  return { produto: top[0].p, metodo: top[0].metodo, empate: top.length };
}
